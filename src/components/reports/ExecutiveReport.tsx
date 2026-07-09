import { useMemo } from "react";
import { AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { DollarSign, AlertTriangle, ShieldCheck, Users, Info } from "lucide-react";
import { StatCard } from "../shared/StatCard";

interface ExecutiveReportProps {
  filteredCustomers: any[];
  latest: Map<string, any>;
  totalMRR: number;
  revenueAtRisk: number;
  forecastedRevenue: number;
  expectedChurnsCount: number;
  customerHealthScore: number;
  forecastedTrends: any[];
  executiveBriefing: string[];
}

export function ExecutiveReport({
  filteredCustomers,
  latest,
  totalMRR,
  revenueAtRisk,
  forecastedRevenue,
  expectedChurnsCount,
  customerHealthScore,
  forecastedTrends,
  executiveBriefing,
}: ExecutiveReportProps) {
  
  // Sort critical customers for report list
  const criticalAccounts = useMemo(() => {
    return [...filteredCustomers]
      .filter(c => {
        const p = latest.get(c.id);
        return p && p.churn_probability >= 0.70;
      })
      .map(c => {
        const p = latest.get(c.id);
        return {
          code: c.customer_code,
          name: c.name,
          plan: c.subscription_plan,
          charges: c.monthly_charges,
          prob: Math.round(p.churn_probability * 100),
          drivers: p.recommendation || "Low platform engagement"
        };
      })
      .sort((a, b) => b.prob - a.prob)
      .slice(0, 5);
  }, [filteredCustomers, latest]);

  return (
    <div className="space-y-6">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">Executive Business Summary Report</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Corporate KPIs, financial risks, and core recovery playbooks.</p>
        </div>
        <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded font-bold uppercase tracking-wider">
          Confidential
        </span>
      </div>

      {/* KPI stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Monthly Recurring Revenue" value={`$${totalMRR.toLocaleString()}`} icon={DollarSign} subtext="Total billing base" showIndicator={false} />
        <StatCard label="Revenue at Risk" value={`$${Math.round(revenueAtRisk).toLocaleString()}`} icon={AlertTriangle} subtext="MRR churn risk exposure" showIndicator={false} inverse />
        <StatCard label="Forecasted Next Month MRR" value={`$${Math.round(forecastedRevenue).toLocaleString()}`} icon={ShieldCheck} subtext="Estimated billing base" showIndicator={false} />
        <StatCard label="Customer Health index" value={`${customerHealthScore}%`} icon={Users} subtext="Platform health coefficient" showIndicator={false} />
      </div>

      {/* Narrative insights */}
      <div className="glass-card rounded-xl p-4 bg-primary/5 border border-primary/20 space-y-2">
        <h4 className="text-xs uppercase font-extrabold text-primary tracking-wider">AI Executive Observations</h4>
        <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1.5 leading-relaxed font-medium">
          {executiveBriefing.map((b, i) => <li key={i}>{b}</li>)}
        </ul>
      </div>

      {/* Revenue Forecast Area Chart */}
      <div className="glass-card rounded-xl p-5">
        <h3 className="text-xs uppercase font-bold text-muted-foreground mb-4">6-Month Revenue Trend & Projections</h3>
        <div className="pr-4">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={forecastedTrends}>
              <defs>
                <linearGradient id="execMRR" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0.01}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="month" stroke="var(--color-muted-foreground)" fontSize={11} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={11} />
              <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
              <Area type="monotone" dataKey="MRR" stroke="var(--color-chart-1)" fillOpacity={1} fill="url(#execMRR)" name="MRR ($) - Projected August" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex items-start gap-2 text-[10px] text-muted-foreground leading-normal">
          <Info className="h-3.5 w-3.5 text-primary flex-shrink-0 mt-0.5" />
          <span>August 2026 figures are estimated/projected using probability weighting profiles. Historical logs represent observed truth.</span>
        </div>
      </div>

      {/* Top Riskiest Accounts Table */}
      <div className="glass-card rounded-xl p-5 space-y-3">
        <h3 className="text-xs uppercase font-bold text-muted-foreground">Highest Customer Risks Audited</h3>
        <div className="overflow-hidden rounded-lg border border-border/40">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/40 text-muted-foreground uppercase font-bold tracking-wider">
              <tr>
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Plan</th>
                <th className="px-4 py-2.5 text-right">Billing</th>
                <th className="px-4 py-2.5 text-right">Probability</th>
                <th className="px-4 py-2.5">Primary Churn Drivers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              {criticalAccounts.map(c => (
                <tr key={c.code} className="hover:bg-muted/10">
                  <td className="px-4 py-2.5 font-mono text-[10px]">{c.code}</td>
                  <td className="px-4 py-2.5 font-semibold text-foreground/80">{c.name}</td>
                  <td className="px-4 py-2.5 font-medium">{c.plan}</td>
                  <td className="px-4 py-2.5 text-right font-mono">${Number(c.charges).toFixed(2)}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-destructive font-mono">{c.prob}%</td>
                  <td className="px-4 py-2.5 text-muted-foreground truncate max-w-[200px]">{c.drivers}</td>
                </tr>
              ))}
              {criticalAccounts.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">No accounts matching critical risk threshold.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
