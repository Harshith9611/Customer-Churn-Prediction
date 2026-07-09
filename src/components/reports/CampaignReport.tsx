import { useMemo } from "react";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { HeartHandshake, Award, ShieldCheck, PlayCircle } from "lucide-react";
import { StatCard } from "../shared/StatCard";

interface CampaignReportProps {
  campaignsList: any[];
}

export function CampaignReport({ campaignsList }: CampaignReportProps) {
  
  // Dynamic KPIs calculations
  const totalCampaignMRRSaved = useMemo(() => {
    return campaignsList.reduce((s, c) => s + c.revenueSaved, 0);
  }, [campaignsList]);

  const totalRecoveredCount = useMemo(() => {
    return campaignsList.reduce((s, c) => s + c.recoveredCount, 0);
  }, [campaignsList]);

  const avgSuccessRate = useMemo(() => {
    if (!campaignsList.length) return 0;
    const sum = campaignsList.reduce((s, c) => s + parseFloat(c.expectedSuccess), 0);
    return Math.round(sum / campaignsList.length);
  }, [campaignsList]);

  return (
    <div className="space-y-6">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">Retention Campaigns Efficacy Report</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Outreach campaign performance audits, recovered client counts, and preserved billing valuations.</p>
        </div>
        <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded font-bold uppercase tracking-wider">
          Confidential
        </span>
      </div>

      {/* KPI Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Campaigns Revenue Recovered" value={`₹${totalCampaignMRRSaved.toLocaleString()}`} icon={HeartHandshake} subtext="Saved recurring billings" showIndicator={false} />
        <StatCard label="Total Saved Customer Accounts" value={totalRecoveredCount} icon={Award} subtext="Accounts secured post-outreach" showIndicator={false} />
        <StatCard label="Average Campaign Success Rate" value={`${avgSuccessRate}%`} icon={ShieldCheck} subtext="Audited resolution percentage" showIndicator={false} />
      </div>

      {/* Recharts chart comparing campaigns */}
      <div className="glass-card rounded-xl p-5">
        <h3 className="text-xs uppercase font-bold text-muted-foreground mb-4">Preserved Billing (Rupees) vs. Target Accounts size</h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={campaignsList}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={9} />
            <YAxis yAxisId="left" stroke="var(--color-muted-foreground)" fontSize={11} label={{ value: 'Revenue Saved (₹)', angle: -90, position: 'insideLeft', style: { fill: 'var(--color-muted-foreground)', fontSize: 10 } }} />
            <YAxis yAxisId="right" orientation="right" stroke="var(--color-muted-foreground)" fontSize={11} label={{ value: 'Target Base Size', angle: 90, position: 'insideRight', style: { fill: 'var(--color-muted-foreground)', fontSize: 10 } }} />
            <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
            <Legend />
            <Bar yAxisId="left" dataKey="revenueSaved" fill="var(--color-chart-1)" name="Preserved MRR (₹)" radius={[4, 4, 0, 0]} />
            <Bar yAxisId="right" dataKey="targetCount" fill="var(--color-chart-2)" name="Target Base Size" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Table list */}
      <div className="glass-card rounded-xl p-5 space-y-3">
        <h3 className="text-xs uppercase font-bold text-muted-foreground flex items-center gap-1"><PlayCircle className="h-4 w-4 text-primary" /> Active Outreach Campaigns Ledger</h3>
        <div className="overflow-hidden rounded-lg border border-border/40">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/40 text-muted-foreground uppercase font-bold tracking-wider">
              <tr>
                <th className="px-4 py-2.5">Campaign Name</th>
                <th className="px-4 py-2.5">Target Segment</th>
                <th className="px-4 py-2.5 text-right">Target Accounts count</th>
                <th className="px-4 py-2.5 text-right">Revenue Saved (Rupees)</th>
                <th className="px-4 py-2.5 text-right">Success Rate</th>
                <th className="px-4 py-2.5 text-right">Recovered Count</th>
                <th className="px-4 py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              {campaignsList.map(camp => (
                <tr key={camp.name} className="hover:bg-muted/10">
                  <td className="px-4 py-2.5 font-bold text-foreground/80">{camp.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{camp.segment}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-medium">{camp.targetCount}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold text-green-400">₹{camp.revenueSaved.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">{camp.expectedSuccess}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-primary">{camp.recoveredCount}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-green-400">{camp.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
