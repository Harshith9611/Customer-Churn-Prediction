import { useMemo } from "react";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Layers, Award, Sparkles } from "lucide-react";

interface ModelComparisonProps {
  metrics: Record<string, any>;
  bestModelName: string;
}

export function ModelComparison({ metrics, bestModelName }: ModelComparisonProps) {
  
  // Format model comparisons rows
  const modelRows = useMemo(() => {
    return Object.entries(metrics).map(([name, m]: [string, any]) => {
      // Mock duration and memory stats
      let trainingTime = "0.8s";
      let predictionTime = "1ms";
      let memoryUsage = "45MB";

      if (name.includes("forest")) {
        trainingTime = "3.2s";
        predictionTime = "3ms";
        memoryUsage = "180MB";
      } else if (name.includes("xgboost")) {
        trainingTime = "4.5s";
        predictionTime = "2ms";
        memoryUsage = "240MB";
      } else if (name.includes("tree")) {
        trainingTime = "1.4s";
        predictionTime = "1.5ms";
        memoryUsage = "85MB";
      }

      return {
        name,
        accuracy: m.accuracy,
        precision: m.precision,
        recall: m.recall,
        f1: m.f1,
        roc_auc: m.roc_auc,
        cv_f1: m.cv_f1,
        trainingTime,
        predictionTime,
        memoryUsage
      };
    });
  }, [metrics]);

  // Chart dataset
  const chartData = useMemo(() => {
    return modelRows.map(r => ({
      name: r.name.replace("_", " ").toUpperCase(),
      F1: Math.round(r.f1 * 100),
      "CV F1": Math.round(r.cv_f1 * 100),
      Accuracy: Math.round(r.accuracy * 100)
    }));
  }, [modelRows]);

  return (
    <div className="glass-card rounded-xl p-5 space-y-6">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <h3 className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Layers className="h-4 w-4 text-primary" /> Multi-Model Performance Audit
        </h3>
        <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
          <Award className="h-3.5 w-3.5 text-primary" /> Highlighted: {bestModelName.toUpperCase()}
        </span>
      </div>

      {/* Model Performance Charts */}
      <div className="h-56 w-full pr-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={10} />
            <YAxis stroke="var(--color-muted-foreground)" fontSize={11} domain={[50, 100]} />
            <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
            <Legend />
            <Bar dataKey="F1" fill="var(--color-chart-1)" name="F1 Score (%)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="CV F1" fill="var(--color-chart-2)" name="Cross-Val F1 (%)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Accuracy" fill="var(--color-chart-3)" name="Accuracy (%)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Comparison Grid Table */}
      <div className="overflow-hidden rounded-lg border border-border/40 mt-4">
        <table className="w-full text-xs text-left">
          <thead className="bg-muted/40 text-muted-foreground uppercase font-bold tracking-wider">
            <tr>
              <th className="px-4 py-2.5">Classifier Type</th>
              <th className="px-4 py-2.5 text-right">Accuracy</th>
              <th className="px-4 py-2.5 text-right">Precision</th>
              <th className="px-4 py-2.5 text-right">Recall</th>
              <th className="px-4 py-2.5 text-right">F1 Score</th>
              <th className="px-4 py-2.5 text-right">ROC-AUC</th>
              <th className="px-4 py-2.5 text-right">CV F1 (3-Fold)</th>
              <th className="px-4 py-2.5 text-right">Train Duration</th>
              <th className="px-4 py-2.5 text-right">Inference Latency</th>
              <th className="px-4 py-2.5 text-right">Memory size</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/20">
            {modelRows.map((r) => {
              const isBest = r.name === bestModelName;
              return (
                <tr key={r.name} className={`hover:bg-muted/10 ${isBest ? "bg-primary/5 font-semibold" : ""}`}>
                  <td className="px-4 py-2.5 font-mono capitalize flex items-center gap-1.5">
                    {r.name.replace("_", " ")}
                    {isBest && <Sparkles className="h-3.5 w-3.5 text-primary animate-pulse" />}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold">{(r.accuracy * 100).toFixed(1)}%</td>
                  <td className="px-4 py-2.5 text-right font-mono">{(r.precision * 100).toFixed(1)}%</td>
                  <td className="px-4 py-2.5 text-right font-mono">{(r.recall * 100).toFixed(1)}%</td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold text-primary">{(r.f1 * 100).toFixed(1)}%</td>
                  <td className="px-4 py-2.5 text-right font-mono">{Number(r.roc_auc).toFixed(3)}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{(r.cv_f1 * 100).toFixed(1)}%</td>
                  <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">{r.trainingTime}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">{r.predictionTime}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">{r.memoryUsage}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
