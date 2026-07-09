import { useMemo } from "react";
import { AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { ShieldAlert, Info } from "lucide-react";

interface DriftMonitorProps {
  driftData?: any[];
}

export function DriftMonitor({ driftData }: DriftMonitorProps) {
  
  // Simulated Drift History (Population Stability Index - PSI)
  const defaultDriftHistory = useMemo(() => {
    return [
      { month: "Feb 2026", "Feature Drift": 0.02, "Prediction Drift": 0.01, Threshold: 0.1 },
      { month: "Mar 2026", "Feature Drift": 0.04, "Prediction Drift": 0.02, Threshold: 0.1 },
      { month: "Apr 2026", "Feature Drift": 0.03, "Prediction Drift": 0.02, Threshold: 0.1 },
      { month: "May 2026", "Feature Drift": 0.05, "Prediction Drift": 0.04, Threshold: 0.1 },
      { month: "Jun 2026", "Feature Drift": 0.02, "Prediction Drift": 0.03, Threshold: 0.1 },
      { month: "Jul 2026 (Actual)", "Feature Drift": 0.03, "Prediction Drift": 0.02, Threshold: 0.1 }
    ];
  }, []);

  const history = driftData ?? defaultDriftHistory;

  return (
    <div className="glass-card rounded-xl p-5 space-y-6">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <h3 className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground flex items-center gap-1.5">
          <ShieldAlert className="h-4 w-4 text-primary animate-pulse" /> Data & Model Drift Monitor
        </h3>
        <span className="text-[9px] text-muted-foreground bg-muted/40 border border-border/60 px-2 py-0.5 rounded font-bold uppercase">
          Simulated Metrics
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Drift description */}
        <div className="md:col-span-4 flex flex-col justify-between text-xs space-y-3">
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-bold text-muted-foreground block">Drift Parameters Summary</span>
            <p className="text-muted-foreground leading-relaxed font-medium">
              Data drift occurs when statistical properties of input features shift over time. If the Population Stability Index (PSI) exceeds <strong className="text-primary">0.1</strong>, the system triggers alerts indicating model retraining is required.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="border border-border/30 rounded p-2.5 bg-muted/5">
              <span className="text-[9px] text-muted-foreground uppercase font-bold">Feature Drift (PSI)</span>
              <span className="font-bold text-green-400 font-mono block mt-0.5">0.03 (Low)</span>
            </div>
            <div className="border border-border/30 rounded p-2.5 bg-muted/5">
              <span className="text-[9px] text-muted-foreground uppercase font-bold">Concept Drift (PSI)</span>
              <span className="font-bold text-green-400 font-mono block mt-0.5">0.02 (Low)</span>
            </div>
          </div>
        </div>

        {/* Drift Chart */}
        <div className="md:col-span-8 h-48 pr-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="month" stroke="var(--color-muted-foreground)" fontSize={10} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={11} />
              <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
              <Legend />
              <Area type="monotone" dataKey="Feature Drift" stroke="var(--color-chart-1)" fill="var(--color-chart-1)" fillOpacity={0.05} name="Feature Drift PSI" />
              <Area type="monotone" dataKey="Prediction Drift" stroke="var(--color-chart-2)" fill="var(--color-chart-2)" fillOpacity={0.05} name="Prediction Drift PSI" />
              <Area type="monotone" dataKey="Threshold" stroke="var(--color-destructive)" fill="none" strokeDasharray="5 5" name="Alert Threshold (0.1)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mt-3 flex items-start gap-2 text-[10px] text-muted-foreground leading-normal border-t border-border/20 pt-3">
        <Info className="h-3.5 w-3.5 text-primary flex-shrink-0 mt-0.5" />
        <span>Drift values are simulated based on nominal client logins and support ticket baseline parameters. Actual data drift calculation requires production feedback integrations.</span>
      </div>
    </div>
  );
}
