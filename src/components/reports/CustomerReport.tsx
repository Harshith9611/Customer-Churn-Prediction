import { useMemo } from "react";
import { Users, AlertTriangle, ShieldCheck, Clock } from "lucide-react";
import { StatCard } from "../shared/StatCard";

interface CustomerReportProps {
  filteredCustomers: any[];
  latest: Map<string, any>;
  activeCount: number;
  highRiskCount: number;
}

export function CustomerReport({
  filteredCustomers,
  latest,
  activeCount,
  highRiskCount,
}: CustomerReportProps) {
  
  // Create report list of customers with risk metrics joined
  const reportList = useMemo(() => {
    return filteredCustomers.map(c => {
      const p = latest.get(c.id);
      const prob = p ? p.churn_probability : 0.05;
      const risk = p ? p.risk_level : "low";

      // Load local tags and notes count
      const savedTags = localStorage.getItem(`churnguard_tags_${c.id}`);
      const tags = savedTags ? JSON.parse(savedTags) : [];
      const savedNotes = localStorage.getItem(`churnguard_notes_${c.id}`);
      const notes = savedNotes ? JSON.parse(savedNotes) : [];

      return {
        id: c.id,
        code: c.customer_code,
        name: c.name,
        plan: c.subscription_plan,
        contract: c.contract_type,
        tickets: c.support_tickets ?? 0,
        prob: Math.round(prob * 100),
        risk,
        tagsCount: tags.length,
        notesCount: notes.length,
        tagsList: tags.join(", ")
      };
    });
  }, [filteredCustomers, latest]);

  // Count risk buckets
  const healthyCount = useMemo(() => reportList.filter(r => r.prob < 20).length, [reportList]);
  const lowRiskCount = useMemo(() => reportList.filter(r => r.prob >= 20 && r.prob < 40).length, [reportList]);
  const medRiskCount = useMemo(() => reportList.filter(r => r.prob >= 40 && r.prob < 70).length, [reportList]);

  return (
    <div className="space-y-6">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">Customer Health Audit Report</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Demographics audit, telemetry variables, and account metadata tags.</p>
        </div>
        <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded font-bold uppercase tracking-wider">
          Confidential
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Total Scored Base" value={activeCount} icon={Users} subtext="Evaluated customer base" showIndicator={false} />
        <StatCard label="High Churn Risk" value={highRiskCount} icon={AlertTriangle} subtext="Critical outreach lists" showIndicator={false} inverse />
        <StatCard label="Medium Churn Risk" value={medRiskCount} icon={Clock} subtext="Outreach candidates" showIndicator={false} />
        <StatCard label="Healthy Accounts" value={healthyCount + lowRiskCount} icon={ShieldCheck} subtext="Base with low risk profile" showIndicator={false} />
      </div>

      {/* Audit List Table */}
      <div className="glass-card rounded-xl p-5 space-y-3">
        <h3 className="text-xs uppercase font-bold text-muted-foreground">Accounts Health Index Ledger</h3>
        <div className="overflow-hidden rounded-lg border border-border/40">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/40 text-muted-foreground uppercase font-bold tracking-wider">
              <tr>
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Customer Name</th>
                <th className="px-4 py-2.5">Plan</th>
                <th className="px-4 py-2.5">Contract</th>
                <th className="px-4 py-2.5 text-right">Tickets</th>
                <th className="px-4 py-2.5 text-right">Probability</th>
                <th className="px-4 py-2.5">Metadata Tags</th>
                <th className="px-4 py-2.5 text-right">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              {reportList.map(r => (
                <tr key={r.id} className="hover:bg-muted/10">
                  <td className="px-4 py-2.5 font-mono text-[10px]">{r.code}</td>
                  <td className="px-4 py-2.5 font-semibold text-foreground/80">{r.name}</td>
                  <td className="px-4 py-2.5 font-medium">{r.plan}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.contract}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{r.tickets}</td>
                  <td className="px-4 py-2.5 text-right font-bold font-mono">
                    <span className={r.prob >= 70 ? "text-red-400" : r.prob >= 40 ? "text-yellow-500" : "text-green-500"}>
                      {r.prob}%
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground font-semibold truncate max-w-[150px]">
                    {r.tagsList || <span className="text-[10px] font-normal text-muted-foreground/45">None</span>}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-medium">{r.notesCount}</td>
                </tr>
              ))}
              {reportList.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-muted-foreground">No customer records scored.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
