import { useMemo } from "react";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { DollarSign, AlertTriangle, ShieldCheck, TrendingUp } from "lucide-react";
import { StatCard } from "../shared/StatCard";

interface RevenueReportProps {
  filteredCustomers: any[];
  latest: Map<string, any>;
  totalMRR: number;
  revenueAtRisk: number;
  forecastedRevenue: number;
  monthlyTrends: any[];
}

export function RevenueReport({
  filteredCustomers,
  latest,
  totalMRR,
  revenueAtRisk,
  forecastedRevenue,
  monthlyTrends,
}: RevenueReportProps) {
  
  // Calculate revenue splits per subscription plan
  const planSplits = useMemo(() => {
    const plansList = ["Basic", "Standard", "Premium"];
    
    return plansList.map(plan => {
      const list = filteredCustomers.filter(c => (c.subscription_plan ?? "") === plan);
      const mrr = list.reduce((s, c) => s + Number(c.monthly_charges ?? 0), 0);
      const risk = list.reduce((sum, c) => {
        const p = latest.get(c.id);
        const prob = p ? p.churn_probability : 0.05;
        return sum + (Number(c.monthly_charges ?? 0) * prob);
      }, 0);

      return {
        plan,
        "Total MRR": Math.round(mrr),
        "Revenue at Risk": Math.round(risk),
        "Healthy MRR": Math.round(mrr - risk)
      };
    });
  }, [filteredCustomers, latest]);

  return (
    <div className="space-y-6">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">Revenue Risk Exposure Report</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Subscription billing splits, plan adoption growth rates, and contract exposures.</p>
        </div>
        <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded font-bold uppercase tracking-wider">
          Confidential
        </span>
      </div>

      {/* KPI Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Total Monthly Billings" value={`$${totalMRR.toLocaleString()}`} icon={DollarSign} subtext="Active MRR base" showIndicator={false} />
        <StatCard label="MRR Exposure Risk" value={`$${Math.round(revenueAtRisk).toLocaleString()}`} icon={AlertTriangle} subtext="MRR at risk of churn" showIndicator={false} inverse />
        <StatCard label="Expected Revenue Protected" value={`$${Math.round(forecastedRevenue).toLocaleString()}`} icon={ShieldCheck} subtext="Forecasted retained MRR" showIndicator={false} />
      </div>

      {/* Recharts Splits Bar Chart */}
      <div className="glass-card rounded-xl p-5">
        <h3 className="text-xs uppercase font-bold text-muted-foreground mb-4">Financial Exposure splits by Plan Tier</h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={planSplits}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="plan" stroke="var(--color-muted-foreground)" fontSize={11} />
            <YAxis stroke="var(--color-muted-foreground)" fontSize={11} />
            <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
            <Legend />
            <Bar dataKey="Total MRR" fill="var(--color-chart-2)" name="Total Plan MRR ($)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Revenue at Risk" fill="var(--color-chart-5)" name="Revenue at Risk ($)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Historical Billings table */}
      <div className="glass-card rounded-xl p-5 space-y-3">
        <h3 className="text-xs uppercase font-bold text-muted-foreground">Historical Revenue growth & Projections Ledger</h3>
        <div className="overflow-hidden rounded-lg border border-border/40">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/40 text-muted-foreground uppercase font-bold tracking-wider">
              <tr>
                <th className="px-4 py-2.5">Month</th>
                <th className="px-4 py-2.5 text-right">Aggregated MRR ($)</th>
                <th className="px-4 py-2.5 text-right">Basic Plan MRR ($)</th>
                <th className="px-4 py-2.5 text-right">Standard Plan MRR ($)</th>
                <th className="px-4 py-2.5 text-right">Premium Plan MRR ($)</th>
                <th className="px-4 py-2.5 text-right">High Risk Accounts count</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              {monthlyTrends.map(t => (
                <tr key={t.month} className="hover:bg-muted/10">
                  <td className="px-4 py-2.5 font-bold font-mono">{t.month}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold">${t.MRR.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">${(t.Basic * 50).toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">${(t.Standard * 80).toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">${(t.Premium * 120).toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-destructive font-semibold">{t.HighRisk}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
