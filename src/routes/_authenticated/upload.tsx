import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Upload, FileCheck, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/upload")({
  ssr: false,
  component: UploadPage,
});

const REQUIRED = ["customer_code", "name", "churned"];

const OPTIONAL = [
  "age",
  "gender",
  "city",
  "subscription_plan",
  "monthly_charges",
  "contract_type",
  "tenure_months",
  "login_frequency",
  "purchase_frequency",
  "support_tickets",
  "last_activity_date",
];

function UploadPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [training, setTraining] = useState(false);

  const [result, setResult] = useState<{
    inserted: number;
    failed: number;
  } | null>(null);

  const [trainResult, setTrainResult] = useState<any>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    const text = await file.text();

    const { headers: h, rows: r, errors: errs } = parseCSV(text);

    setHeaders(h);
    setRows(r);
    setErrors(errs);
    setResult(null);

    if (errs.length === 0) {
      toast.success(`Parsed ${r.length} rows`);
    } else {
      toast.error(`${errs.length} validation issue(s)`);
    }
  }

  async function trainModel() {
    if (!rows.length) return;

    try {
      setTraining(true);

      const csvContent = [
        headers.join(","),
        ...rows.map((r) => headers.map((h) => r[h] ?? "").join(",")),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv" });

      const file = new File([blob], "training.csv", { type: "text/csv" });

      const formData = new FormData();

      formData.append("file", file);

      const baseUrl = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
      const token = import.meta.env.VITE_API_TOKEN || "";
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`${baseUrl}/train-model`, {
        method: "POST",
        headers,
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Training failed");
      }

      setTrainResult(data);

      toast.success("Model trained successfully");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Training failed");
    } finally {
      setTraining(false);
    }
  }

  async function ingest() {
    if (!rows.length) return;

    setBusy(true);

    const payload = rows.map((r) => ({
      customer_code: String(r.customer_code),
      name: String(r.name),
      age: num(r.age),
      gender: str(r.gender),
      city: str(r.city),
      subscription_plan: str(r.subscription_plan),
      monthly_charges: num(r.monthly_charges) ?? 0,
      contract_type: str(r.contract_type),
      tenure_months: num(r.tenure_months) ?? 0,
      login_frequency: num(r.login_frequency) ?? 0,
      purchase_frequency: num(r.purchase_frequency) ?? 0,
      support_tickets: num(r.support_tickets) ?? 0,
      last_activity_date: str(r.last_activity_date),
    }));

    const { error, count } = await supabase.from("customers").upsert(payload, {
      onConflict: "customer_code",
      count: "exact",
    });

    setBusy(false);

    if (error) {
      setResult({
        inserted: 0,
        failed: payload.length,
      });

      toast.error(error.message);
      return;
    }

    setResult({
      inserted: count ?? payload.length,
      failed: 0,
    });

    toast.success(`Ingested ${count ?? payload.length} customers`);
  }

  return (
    <div className="space-y-6 p-8">
      <header>
        <h1 className="text-2xl font-bold">CSV Upload</h1>

        <p className="text-sm text-muted-foreground">Upload customer datasets.</p>
      </header>

      <div className="glass-card rounded-xl p-8 text-center">
        <Upload className="mx-auto h-10 w-10 text-primary" />

        <p className="mt-4 text-sm text-muted-foreground">Select a CSV file</p>

        <input type="file" accept=".csv" onChange={onFile} className="mt-4 block w-full text-sm" />
      </div>

      {(rows.length > 0 || errors.length > 0) && (
        <div className="grid gap-4 md:grid-cols-3">
          <Stat label="Rows Parsed" value={rows.length} icon={FileCheck} />

          <Stat label="Columns" value={headers.length} icon={FileCheck} />

          <Stat label="Validation Issues" value={errors.length} icon={AlertCircle} />
        </div>
      )}

      {errors.length > 0 && (
        <div className="glass-card rounded-xl p-5">
          <h3 className="mb-2 font-semibold">Issues</h3>

          <ul className="text-sm">
            {errors.map((e, i) => (
              <li key={i}>• {e}</li>
            ))}
          </ul>
        </div>
      )}

      {rows.length > 0 && (
        <>
          <div className="glass-card overflow-x-auto rounded-xl">
            <table className="w-full text-xs">
              <thead>
                <tr>
                  {headers.map((h) => (
                    <th key={h} className="px-3 py-2">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {rows.slice(0, 5).map((r, i) => (
                  <tr key={i}>
                    {headers.map((h) => (
                      <td key={h} className="px-3 py-2">
                        {String(r[h] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={trainModel} disabled={training || errors.length > 0}>
              {training ? "Training..." : "Train ML Model"}
            </Button>

            <Button onClick={ingest} disabled={busy || errors.length > 0}>
              {busy ? "Ingesting..." : `Ingest ${rows.length} Rows`}
            </Button>
          </div>
        </>
      )}

      {trainResult && (
        <div className="glass-card rounded-xl p-5">
          <h3 className="mb-4 font-semibold">Training Results</h3>

          <p>
            Best Model:
            <strong> {trainResult.best_model}</strong>
          </p>

          <pre className="mt-4 overflow-auto text-xs">
            {JSON.stringify(trainResult.metrics, null, 2)}
          </pre>
        </div>
      )}

      {result && (
        <div className="glass-card rounded-xl p-5 text-sm">
          <strong>Result:</strong> {result.inserted} inserted/updated, {result.failed} failed.
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, icon: Icon }: { label: string; value: number; icon: any }) {
  return (
    <div className="glass-card rounded-xl p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase">{label}</span>

        <Icon className="h-4 w-4" />
      </div>

      <div className="mt-2 text-2xl font-bold">{value}</div>
    </div>
  );
}

function parseCSV(text: string) {
  const lines = text.trim().split(/\r?\n/);

  if (lines.length < 2) {
    return {
      headers: [],
      rows: [],
      errors: ["Empty file"],
    };
  }

  const headers = lines[0].split(",").map((h) => h.trim());

  const rows: any[] = [];
  const errors: string[] = [];

  for (const req of REQUIRED) {
    if (!headers.includes(req)) {
      errors.push(`Missing required column: ${req}`);
    }
  }

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",");

    const obj: any = {};

    headers.forEach((h, idx) => {
      obj[h] = values[idx] ?? "";
    });

    rows.push(obj);
  }

  return {
    headers,
    rows,
    errors,
  };
}

function num(v: any) {
  if (v == null || v === "") return undefined;

  const n = Number(v);

  return Number.isFinite(n) ? n : undefined;
}

function str(v: any) {
  return v == null || v === "" ? null : String(v);
}
