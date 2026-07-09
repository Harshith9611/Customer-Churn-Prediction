import { useMemo } from "react";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { FileSpreadsheet, ShieldAlert, CheckCircle, Info } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface DatasetManagerProps {
  fileName: string;
  rowCount: number;
  colCount: number;
  missingCells: number;
  duplicateRows: number;
  targetImbalanceRatio: number; // e.g. 0.22 for churned label percentage
}

export function DatasetManager({
  fileName,
  rowCount,
  colCount,
  missingCells,
  duplicateRows,
  targetImbalanceRatio,
}: DatasetManagerProps) {
  
  // Calculate quality score out of 100
  const qualityScore = useMemo(() => {
    let score = 100;
    const totalCells = rowCount * colCount || 1;
    const missingRatio = missingCells / totalCells;
    
    // Penalize missing values
    score -= Math.round(missingRatio * 200); 
    // Penalize duplicates
    if (rowCount > 0) {
      score -= Math.round((duplicateRows / rowCount) * 100);
    }
    // Penalize extreme class imbalances
    if (targetImbalanceRatio < 0.1 || targetImbalanceRatio > 0.9) {
      score -= 15;
    } else if (targetImbalanceRatio < 0.2 || targetImbalanceRatio > 0.8) {
      score -= 5;
    }

    return Math.max(20, Math.min(100, score));
  }, [rowCount, colCount, missingCells, duplicateRows, targetImbalanceRatio]);

  // Dynamic recommendations based on metrics
  const recommendations = useMemo(() => {
    const recs: string[] = [];
    if (missingCells > 0) {
      recs.push(`Missing values detected: Median imputation will fill numeric features; constant values for categorical columns.`);
    }
    if (duplicateRows > 0) {
      recs.push(`Duplicate records found: De-duplication pipeline will keep first occurrences before train/test split.`);
    }
    if (targetImbalanceRatio < 0.25) {
      recs.push(`Class imbalance identified (Churn rate: ${Math.round(targetImbalanceRatio * 100)}%): SMOTE up-sampling is recommended during feature engineering.`);
    }
    if (recs.length === 0 && rowCount > 0) {
      recs.push("Dataset looks healthy: High quality data distributions, optimal features density, clean target split.");
    }
    return recs;
  }, [missingCells, duplicateRows, targetImbalanceRatio, rowCount]);

  // Target Distribution Chart data
  const chartData = useMemo(() => {
    const churnCount = Math.round(rowCount * targetImbalanceRatio);
    const retainedCount = rowCount - churnCount;
    return [
      { label: "Retained (0)", count: retainedCount },
      { label: "Churned (1)", count: churnCount }
    ];
  }, [rowCount, targetImbalanceRatio]);

  return (
    <div className="glass-card rounded-xl p-5 space-y-6">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <h3 className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground flex items-center gap-1.5">
          <FileSpreadsheet className="h-4 w-4 text-primary" /> Training Dataset Manager
        </h3>
        <span className="text-[10px] text-muted-foreground font-mono truncate max-w-[200px]">
          {fileName || "None Loaded"}
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Quality Score and parameters */}
        <div className="md:col-span-4 space-y-4">
          <div className="bg-muted/10 rounded-lg p-4 border border-border/40 space-y-2">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Data Quality Score</span>
            <div className="flex items-end gap-2 font-mono">
              <span className={`text-3xl font-black ${
                qualityScore >= 85 ? "text-green-400" : qualityScore >= 65 ? "text-yellow-500" : "text-red-400"
              }`}>
                {qualityScore}
              </span>
              <span className="text-xs text-muted-foreground font-bold mb-1">/ 100</span>
            </div>
            <Progress value={qualityScore} className="h-2" />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="border border-border/30 rounded p-2.5 bg-muted/5">
              <span className="text-[9px] text-muted-foreground uppercase font-bold">Total Rows</span>
              <span className="font-bold text-foreground font-mono block mt-0.5">{rowCount.toLocaleString()}</span>
            </div>
            <div className="border border-border/30 rounded p-2.5 bg-muted/5">
              <span className="text-[9px] text-muted-foreground uppercase font-bold">Columns</span>
              <span className="font-bold text-foreground font-mono block mt-0.5">{colCount}</span>
            </div>
            <div className="border border-border/30 rounded p-2.5 bg-muted/5">
              <span className="text-[9px] text-muted-foreground uppercase font-bold">Missing Values</span>
              <span className="font-bold text-destructive font-mono block mt-0.5">{missingCells.toLocaleString()}</span>
            </div>
            <div className="border border-border/30 rounded p-2.5 bg-muted/5">
              <span className="text-[9px] text-muted-foreground uppercase font-bold">Duplicates</span>
              <span className="font-bold text-destructive font-mono block mt-0.5">{duplicateRows}</span>
            </div>
          </div>
        </div>

        {/* Target distribution chart */}
        <div className="md:col-span-4 flex flex-col justify-between">
          <span className="text-[10px] uppercase font-bold text-muted-foreground mb-3">Target Label Split</span>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="label" stroke="var(--color-muted-foreground)" fontSize={11} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={11} />
                <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
                <Bar dataKey="count" fill="var(--color-chart-2)" name="Count" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recommendations list */}
        <div className="md:col-span-4 space-y-3">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Data Pre-processing Health Checks</span>
          <div className="space-y-2">
            {recommendations.map((rec, i) => {
              const isClean = rec.includes("healthy");
              return (
                <div key={i} className={`flex items-start gap-2 border rounded-lg p-3 text-xs leading-relaxed font-semibold ${
                  isClean 
                    ? "bg-green-500/10 border-green-500/20 text-green-400" 
                    : "bg-yellow-500/10 border-yellow-500/20 text-yellow-500"
                }`}>
                  {isClean ? <CheckCircle className="h-4.5 w-4.5 flex-shrink-0 mt-0.5 text-green-400" /> : <ShieldAlert className="h-4.5 w-4.5 flex-shrink-0 mt-0.5 text-yellow-500" />}
                  <span>{rec}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
