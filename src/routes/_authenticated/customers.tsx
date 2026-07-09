import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Download,
  Sparkles
} from "lucide-react";
import { toast } from "sonner";
import { predictChurn } from "@/lib/churn";

// Import Refactored Component
import { Customer360Workspace } from "@/components/customer360/Customer360Workspace";

export const Route = createFileRoute("/_authenticated/customers")({
  ssr: false,
  component: CustomersPage,
});

type Customer = any;

function CustomersPage() {
  const qc = useQueryClient();
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [predictionOpen, setPredictionOpen] = useState(false);
  const [predictionResult, setPredictionResult] = useState<any>(null);

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = customers.filter((c: any) => {
    const s = search.toLowerCase();
    const matchSearch =
      !s ||
      c.name?.toLowerCase().includes(s) ||
      c.customer_code?.toLowerCase().includes(s) ||
      c.city?.toLowerCase().includes(s);
    const matchPlan = !planFilter || c.subscription_plan === planFilter;
    return matchSearch && matchPlan;
  });

  const plans = Array.from(new Set(customers.map((c: any) => c.subscription_plan).filter(Boolean)));

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("customers").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      toast.success("Customer deleted");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const scoreMut = useMutation({
    mutationFn: async (c: any) => {
      let result;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
        const token = import.meta.env.VITE_API_TOKEN || "";
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }
        const response = await fetch(`${baseUrl}/predict`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            age: c.age,
            gender: c.gender,
            city: c.city,
            subscription_plan: c.subscription_plan,
            tenure_months: c.tenure_months,
            monthly_charges: Number(c.monthly_charges),
            contract_type: c.contract_type,
            support_tickets: c.support_tickets,
            login_frequency: c.login_frequency,
            purchase_frequency: c.purchase_frequency,
            last_activity_date: c.last_activity_date,
          }),
        });

        if (!response.ok) {
          throw new Error("Prediction API error");
        }

        result = await response.json();
      } catch (err) {
        console.warn("FastAPI predict offline. Falling back to local rules scoring:", err);
        const fallbackRes = predictChurn({
          tenure_months: c.tenure_months ?? 0,
          monthly_charges: Number(c.monthly_charges ?? 0),
          contract_type: c.contract_type,
          support_tickets: c.support_tickets ?? 0,
          login_frequency: c.login_frequency ?? 0,
          purchase_frequency: c.purchase_frequency ?? 0,
          last_activity_date: c.last_activity_date,
          age: c.age,
        });

        result = {
          churn_probability: fallbackRes.churn_probability,
          risk_level: fallbackRes.risk_level,
          confidence: fallbackRes.confidence,
          drivers: fallbackRes.drivers,
          model_version: "rules-v1-fallback"
        };
      }

      const { error } = await supabase.from("churn_predictions").insert({
        customer_id: c.id,
        churn_probability: result.churn_probability,
        risk_level: result.risk_level,
        confidence: result.confidence,
        recommendation: result.drivers.join(", "),
        model_version: result.model_version || "rules-v1"
      });

      if (error) throw error;

      return result;
    },

    onSuccess: (result) => {
      setPredictionResult(result);
      setPredictionOpen(true);
      if (result.model_version === "rules-v1-fallback") {
        toast.warning("Prediction completed (Rules-Engine Fallback)");
      } else {
        toast.success("Prediction completed");
      }
      qc.invalidateQueries({ queryKey: ["customers"] });
      qc.invalidateQueries({ queryKey: ["customer-predictions"] });
    },

    onError: (err: any) => {
      toast.error(err.message);
    },
  });

  async function exportToCSV() {
    if (!filtered.length) {
      toast.error("No customers to export");
      return;
    }

    try {
      const { data: preds, error } = await supabase
        .from("churn_predictions")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const latestPredsMap = new Map<string, any>();
      for (const p of preds || []) {
        if (!latestPredsMap.has(p.customer_id)) {
          latestPredsMap.set(p.customer_id, p);
        }
      }

      const headers = [
        "Customer Code", "Name", "Age", "Gender", "City", 
        "Plan", "Contract", "Monthly Charges", "Tenure Months", 
        "Tickets", "Last Activity", "Churn Probability", "Risk Level", "Confidence"
      ];
      
      const csvRows = filtered.map(c => {
        const p = latestPredsMap.get(c.id);
        return [
          c.customer_code,
          `"${c.name.replace(/"/g, '""')}"`,
          c.age ?? "",
          c.gender ?? "",
          c.city ?? "",
          c.subscription_plan ?? "",
          c.contract_type ?? "",
          c.monthly_charges ?? 0,
          c.tenure_months ?? 0,
          c.support_tickets ?? 0,
          c.last_activity_date ?? "",
          p ? p.churn_probability : "",
          p ? p.risk_level : "unscored",
          p ? p.confidence : ""
        ];
      });

      const content = [headers.join(","), ...csvRows.map(r => r.join(","))].join("\n");
      const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `churnguard_customers_${new Date().toISOString().slice(0,10)}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Customers list with predictions exported");
    } catch (err: any) {
      toast.error(`Export failed: ${err.message}`);
    }
  }

  if (selectedCustomerId) {
    const customer = customers.find((c: any) => c.id === selectedCustomerId);
    if (customer) {
      return (
        <Customer360Workspace
          customer={customer}
          onBack={() => {
            setSelectedCustomerId(null);
            qc.invalidateQueries({ queryKey: ["customers"] });
          }}
          scoreMut={scoreMut}
        />
      );
    }
  }

  return (
    <div className="space-y-6 p-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="text-sm text-muted-foreground">
            {customers.length} total · {filtered.length} shown
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportToCSV}>
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
          <Dialog
            open={open}
            onOpenChange={(v) => {
              setOpen(v);
              if (!v) setEditing(null);
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="mr-2 h-4 w-4" /> Add customer
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editing ? "Edit customer" : "Add customer"}</DialogTitle>
              </DialogHeader>
              <CustomerForm
                initial={editing}
                onDone={() => {
                  setOpen(false);
                  setEditing(null);
                  qc.invalidateQueries({ queryKey: ["customers"] });
                }}
              />
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, code, city…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">All plans</option>
          {plans.map((p: any) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>

      <div className="glass-card overflow-hidden rounded-xl">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Risk</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Contract</th>
              <th className="px-4 py-3">Charges</th>
              <th className="px-4 py-3">Tenure</th>
              <th className="px-4 py-3">Tickets</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-center text-muted-foreground">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                  No customers yet. Add one or upload a CSV.
                </td>
              </tr>
            )}
            {filtered.map((c: any) => (
              <tr key={c.id} className="border-t border-border/60 hover:bg-muted/20">
                <td className="px-4 py-3 font-mono text-xs">
                  <button
                    onClick={() => setSelectedCustomerId(c.id)}
                    className="text-primary hover:underline font-semibold"
                  >
                    {c.customer_code}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => setSelectedCustomerId(c.id)}
                    className="hover:text-primary font-medium text-left"
                  >
                    {c.name}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      c.risk_level === "high"
                        ? "bg-red-100/10 text-red-400 border border-red-500/20"
                        : c.risk_level === "medium"
                          ? "bg-yellow-100/10 text-yellow-500 border border-yellow-500/20"
                          : c.risk_level === "low"
                            ? "bg-green-100/10 text-green-500 border border-green-500/20"
                            : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {c.risk_level ?? "Not Scored"}
                  </span>
                </td>
                <td className="px-4 py-3">{c.subscription_plan ?? "—"}</td>
                <td className="px-4 py-3">{c.contract_type ?? "—"}</td>
                <td className="px-4 py-3">${Number(c.monthly_charges ?? 0).toFixed(2)}</td>
                <td className="px-4 py-3">{c.tenure_months ?? 0}m</td>
                <td className="px-4 py-3">{c.support_tickets ?? 0}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Button size="sm" onClick={() => scoreMut.mutate(c)} disabled={scoreMut.isPending}>
                      {scoreMut.isPending && scoreMut.variables?.id === c.id ? "Scoring..." : "Predict"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditing(c);
                        setOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (confirm(`Delete ${c.name}?`)) deleteMut.mutate(c.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={predictionOpen} onOpenChange={setPredictionOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Customer Prediction</DialogTitle>
            <DialogDescription>Machine Learning Prediction Result</DialogDescription>
          </DialogHeader>
          {predictionResult && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg border border-border p-4 bg-muted/10">
                  <div className="text-xs text-muted-foreground">Risk Level</div>
                  <div
                    className={`mt-2 text-xl font-bold ${
                      predictionResult.risk_level === "high"
                        ? "text-red-400"
                        : predictionResult.risk_level === "medium"
                        ? "text-yellow-500"
                        : "text-green-500"
                    }`}
                  >
                    {predictionResult.risk_level.toUpperCase()}
                  </div>
                </div>
                <div className="rounded-lg border border-border p-4 bg-muted/10">
                  <div className="text-xs text-muted-foreground">Probability</div>
                  <div className="mt-2 text-xl font-bold">
                    {(predictionResult.churn_probability * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
              <div className="rounded-lg border border-border p-4 bg-muted/10">
                <div className="text-xs text-muted-foreground">Confidence</div>
                <div className="mt-2 text-xl font-bold">
                  {(predictionResult.confidence * 100).toFixed(0)}%
                </div>
              </div>
              <div className="rounded-lg border border-border p-4 bg-muted/10">
                <h4 className="font-semibold mb-2">Top Drivers</h4>
                <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                  {predictionResult.drivers.map((driver: string, index: number) => (
                    <li key={index}>{driver}</li>
                  ))}
                  {predictionResult.drivers.length === 0 && (
                    <li>No strong negative indicators.</li>
                  )}
                </ul>
              </div>
              <div className="rounded-lg border bg-primary/10 border-primary/20 p-4">
                <h4 className="font-semibold text-primary flex items-center gap-1.5"><Sparkles className="h-4 w-4" /> AI Recommendation</h4>
                <p className="mt-2 text-sm leading-relaxed">
                  {predictionResult.risk_level === "high"
                    ? "Offer an immediate 20% retention discount and schedule a call with an Account Manager."
                    : predictionResult.risk_level === "medium"
                    ? "Monitor engagement closely, invite to the loyalty program, and offer standard discounts."
                    : "Customer exhibits healthy usage. Target for upselling opportunities or gather regular feedback."}
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CustomerForm({ initial, onDone }: { initial: Customer | null; onDone: () => void }) {
  const [f, setF] = useState<any>(
    initial ?? {
      customer_code: "",
      name: "",
      age: 30,
      gender: "",
      city: "",
      subscription_plan: "Basic",
      monthly_charges: 0,
      contract_type: "Monthly",
      tenure_months: 0,
      login_frequency: 0,
      purchase_frequency: 0,
      support_tickets: 0,
      last_activity_date: new Date().toISOString().slice(0, 10),
    },
  );
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      ...f,
      monthly_charges: Number(f.monthly_charges),
      age: Number(f.age),
      tenure_months: Number(f.tenure_months),
      login_frequency: Number(f.login_frequency),
      purchase_frequency: Number(f.purchase_frequency),
      support_tickets: Number(f.support_tickets),
    };
    const { error } = initial
      ? await supabase.from("customers").update(payload).eq("id", initial.id)
      : await supabase.from("customers").insert(payload);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(initial ? "Updated" : "Created");
    onDone();
  }

  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });

  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-3 pt-2">
      <Field label="Customer code">
        <Input required value={f.customer_code} onChange={set("customer_code")} />
      </Field>
      <Field label="Name">
        <Input required value={f.name} onChange={set("name")} />
      </Field>
      <Field label="Age">
        <Input type="number" value={f.age} onChange={set("age")} />
      </Field>
      <Field label="Gender">
        <Input value={f.gender} onChange={set("gender")} />
      </Field>
      <Field label="City">
        <Input value={f.city} onChange={set("city")} />
      </Field>
      <Field label="Subscription plan">
        <Input value={f.subscription_plan} onChange={set("subscription_plan")} />
      </Field>
      <Field label="Contract type">
        <Input value={f.contract_type} onChange={set("contract_type")} />
      </Field>
      <Field label="Monthly charges">
        <Input
          type="number"
          step="0.01"
          value={f.monthly_charges}
          onChange={set("monthly_charges")}
        />
      </Field>
      <Field label="Tenure (months)">
        <Input type="number" value={f.tenure_months} onChange={set("tenure_months")} />
      </Field>
      <Field label="Login frequency / mo">
        <Input type="number" value={f.login_frequency} onChange={set("login_frequency")} />
      </Field>
      <Field label="Purchase frequency / mo">
        <Input type="number" value={f.purchase_frequency} onChange={set("purchase_frequency")} />
      </Field>
      <Field label="Support tickets">
        <Input type="number" value={f.support_tickets} onChange={set("support_tickets")} />
      </Field>
      <Field label="Last activity">
        <Input
          type="date"
          value={f.last_activity_date ?? ""}
          onChange={set("last_activity_date")}
        />
      </Field>
      <div className="col-span-2 flex justify-end gap-2 pt-2">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving..." : initial ? "Save changes" : "Create"}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
