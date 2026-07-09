import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ChurnResult } from "@/lib/churn";
import { generateRecommendation } from "@/lib/recommendations.functions";
import { Brain, Sparkles } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/predict")({
  ssr: false,
  component: PredictPage,
});

function PredictPage() {
  const recFn = useServerFn(generateRecommendation);
  const [form, setForm] = useState({
    name: "Acme Co.",
    age: 35,
    gender: "Male",
    city: "Bangalore",
    subscription_plan: "Premium",

    tenure_months: 4,
    monthly_charges: 79,
    contract_type: "Monthly",
    support_tickets: 4,
    login_frequency: 3,
    purchase_frequency: 1,
    last_activity_date: "",
  });
  const [result, setResult] = useState<ChurnResult | null>(null);
  const [rec, setRec] = useState<{ recommendation: string; source: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });

  async function run() {
    console.log("BUTTON CLICKED");

    setBusy(true);
    setRec(null);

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
          age: Number(form.age),
          gender: form.gender,
          city: form.city,
          subscription_plan: form.subscription_plan,

          tenure_months: Number(form.tenure_months),
          monthly_charges: Number(form.monthly_charges),
          contract_type: form.contract_type,
          support_tickets: Number(form.support_tickets),
          login_frequency: Number(form.login_frequency),
          purchase_frequency: Number(form.purchase_frequency),
          last_activity_date: form.last_activity_date || null,
        }),
      });

      console.log("STATUS:", response.status);
      console.log("RESPONSE OBJECT:", response);

      const r = await response.json();

      console.log("DATA:", r);

      setResult(r);

      const out = await recFn({
        data: {
          customer_name: form.name,
          risk_level: r.risk_level,
          churn_probability: r.churn_probability,
          drivers: r.drivers,
        },
      });

      setRec(out);
    } catch (err) {
      console.error("FETCH ERROR:", err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 p-8">
      <header>
        <h1 className="text-2xl font-bold">Churn Prediction</h1>
        <p className="text-sm text-muted-foreground">
          Enter customer attributes for an instant risk score and AI-powered retention
          recommendation.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-xl p-6">
          <h3 className="mb-4 text-sm font-semibold">Customer attributes</h3>
          <div className="grid grid-cols-2 gap-3">
            <F label="Name">
              <Input value={form.name} onChange={set("name")} />
            </F>
            <F label="Age">
              <Input type="number" value={form.age} onChange={set("age")} />
            </F>

            <F label="Gender">
              <select
                value={form.gender}
                onChange={set("gender")}
                className="h-10 w-full rounded-md border border-input bg-background px-3"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </F>

            <F label="City">
              <Input value={form.city} onChange={set("city")} />
            </F>

            <F label="Subscription Plan">
              <select
                value={form.subscription_plan}
                onChange={set("subscription_plan")}
                className="h-10 w-full rounded-md border border-input bg-background px-3"
              >
                <option value="Basic">Basic</option>
                <option value="Standard">Standard</option>
                <option value="Premium">Premium</option>
              </select>
            </F>

            <F label="Tenure (months)">
              <Input type="number" value={form.tenure_months} onChange={set("tenure_months")} />
            </F>
            <F label="Monthly charges">
              <Input
                type="number"
                step="0.01"
                value={form.monthly_charges}
                onChange={set("monthly_charges")}
              />
            </F>
            <F label="Contract">
              <Input value={form.contract_type} onChange={set("contract_type")} />
            </F>
            <F label="Support tickets">
              <Input type="number" value={form.support_tickets} onChange={set("support_tickets")} />
            </F>
            <F label="Login freq / mo">
              <Input type="number" value={form.login_frequency} onChange={set("login_frequency")} />
            </F>
            <F label="Purchase freq / mo">
              <Input
                type="number"
                value={form.purchase_frequency}
                onChange={set("purchase_frequency")}
              />
            </F>
            <F label="Last activity">
              <Input
                type="date"
                value={form.last_activity_date}
                onChange={set("last_activity_date")}
              />
            </F>
          </div>
          <Button onClick={run} disabled={busy} className="mt-6 w-full">
            <Brain className="mr-2 h-4 w-4" /> {busy ? "Scoring…" : "Predict churn"}
          </Button>
        </div>

        <div className="space-y-4">
          {result ? (
            <>
              <div className="glass-card rounded-xl p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Prediction</h3>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${result.risk_level === "high" ? "bg-destructive/15 risk-high" : result.risk_level === "medium" ? "bg-warning/15 risk-medium" : "bg-success/15 risk-low"}`}
                  >
                    {result.risk_level} risk
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <Metric
                    label="Churn probability"
                    value={`${(result.churn_probability * 100).toFixed(1)}%`}
                  />
                  <Metric label="Confidence" value={`${(result.confidence * 100).toFixed(0)}%`} />
                </div>
                <div className="mt-4">
                  <div className="text-xs uppercase text-muted-foreground">Top drivers</div>
                  <ul className="mt-2 space-y-1 text-sm">
                    {result.drivers.length ? (
                      result.drivers.map((d, i) => <li key={i}>• {d}</li>)
                    ) : (
                      <li className="text-muted-foreground">No strong signals detected.</li>
                    )}
                  </ul>
                </div>
              </div>
              <div className="glass-card rounded-xl p-6">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <Sparkles className="h-4 w-4 text-primary" /> AI retention recommendation
                </h3>
                {rec ? (
                  <>
                    <p className="mt-3 text-sm leading-relaxed">{rec.recommendation}</p>
                    <p className="mt-2 text-xs text-muted-foreground">Source: {rec.source}</p>
                  </>
                ) : busy ? (
                  <p className="mt-3 text-sm text-muted-foreground">Generating…</p>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">No recommendation yet.</p>
                )}
              </div>
            </>
          ) : (
            <div className="glass-card grid place-items-center rounded-xl p-12 text-sm text-muted-foreground">
              Run a prediction to see results.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
    </div>
  );
}
