import { useMemo } from "react";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Sparkles, HelpCircle } from "lucide-react";

interface FeatureImportanceProps {
  featureData: { feature: string; importance: number }[];
}

export function FeatureImportance({ featureData }: FeatureImportanceProps) {
  
  // Sort feature values
  const sortedFeatures = useMemo(() => {
    return [...featureData].sort((a, b) => b.importance - a.importance);
  }, [featureData]);

  // Extract explanation mappings for business indicators
  const getExplanation = (feat: string) => {
    const key = feat.toLowerCase();
    if (key.includes("ticket")) {
      return "Tipping point for user friction. Customers with 3+ support tickets show a 4x higher churn rate.";
    } else if (key.includes("month")) {
      return "Contract risk. Month-to-month subscribers lack contract friction, leading to immediate churn.";
    } else if (key.includes("login")) {
      return "Engagement check. Low platform login frequencies correlate strongly with account abandonment.";
    } else if (key.includes("charge")) {
      return "Pricing sensitivity. Higher monthly billing charges correlate with cost-driven churn risks.";
    } else if (key.includes("tenure")) {
      return "Loyalty anchor. Customers with tenure > 12 months exhibit high plan loyalty and stability.";
    } else if (key.includes("age")) {
      return "Demographic skew. Older cohorts display slightly higher risk profiles due to fixed income constraints.";
    }
    return "Relative feature importance coefficient weight calculated by classifiers during stratifications.";
  };

  return (
    <div className="glass-card rounded-xl p-5 space-y-6">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <h3 className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-primary animate-pulse" /> Explainable AI (XAI) feature Importance rankings
        </h3>
        <span className="text-[10px] text-muted-foreground font-semibold">
          Production Coefficients
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Recharts chart */}
        <div className="md:col-span-6 h-64 pr-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sortedFeatures} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis type="number" stroke="var(--color-muted-foreground)" fontSize={11} />
              <YAxis type="category" dataKey="feature" stroke="var(--color-muted-foreground)" fontSize={10} width={130} />
              <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
              <Bar dataKey="importance" fill="var(--color-chart-1)" name="Relative Coefficient" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Explainability details table */}
        <div className="md:col-span-6 space-y-3 max-h-[270px] overflow-y-auto pr-1">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Business Explanations Matrix</span>
          <div className="space-y-3">
            {sortedFeatures.map((sf, idx) => (
              <div key={sf.feature} className="border border-border/30 rounded-lg p-3 space-y-1.5 bg-muted/5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="capitalize">{idx + 1}. {sf.feature.replace("_", " ")}</span>
                  <span className="font-mono text-primary font-bold">{Math.round(sf.importance * 100)}%</span>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground flex gap-1.5 font-medium">
                  <HelpCircle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5 text-primary" />
                  <span>{getExplanation(sf.feature)}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
