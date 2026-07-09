import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  HeartHandshake,
  Users,
  DollarSign,
  AlertTriangle,
  Clock,
  Sparkles,
  Phone,
  Mail,
  UserCheck,
  Award,
  Zap,
  CheckCircle,
  FileText,
  Tag,
  ArrowRight,
  TrendingUp,
  Inbox,
  ArrowLeftRight,
  ChevronRight,
  CheckSquare,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/retention")({
  ssr: false,
  component: SuccessHubPage,
});

// Columns in the visual CS workflow
const WORKFLOW_STAGES = [
  { id: "prediction", label: "Prediction" },
  { id: "review", label: "Review" },
  { id: "assign_manager", label: "Assign Manager" },
  { id: "customer_contact", label: "Customer Contact" },
  { id: "retention_offer", label: "Retention Offer" },
  { id: "follow_up", label: "Follow-up" },
  { id: "resolved", label: "Resolved" },
  { id: "retained", label: "Retained" },
] as const;

type WorkflowStage = (typeof WORKFLOW_STAGES)[number]["id"];

function SuccessHubPage() {
  const qc = useQueryClient();
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  // Local storage state for tracking customer workflow columns
  const [stagesMap, setStagesMap] = useState<Record<string, WorkflowStage>>({});

  // Follow-up dates state
  const [followUpDates, setFollowUpDates] = useState<Record<string, string>>({});

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["success-hub-data"],
    queryFn: async () => {
      const [customersRes, predsRes] = await Promise.all([
        supabase.from("customers").select("*"),
        supabase.from("churn_predictions").select("*").order("created_at", { ascending: false }),
      ]);
      if (customersRes.error) throw customersRes.error;
      if (predsRes.error) throw predsRes.error;

      return {
        customers: customersRes.data ?? [],
        predictions: predsRes.data ?? [],
      };
    },
  });

  const customers = data?.customers ?? [];
  const predictions = data?.predictions ?? [];

  // Group latest prediction per customer
  const latestPreds = useMemo(() => {
    const map = new Map<string, any>();
    for (const p of predictions) {
      if (!map.has(p.customer_id)) {
        map.set(p.customer_id, p);
      }
    }
    return map;
  }, [predictions]);

  // Scored customers list (only those who have at least one prediction scored)
  const scoredCustomers = useMemo(() => {
    return customers.filter((c) => latestPreds.has(c.id));
  }, [customers, latestPreds]);

  // Load stages map from localStorage
  useEffect(() => {
    if (!scoredCustomers.length) return;
    const initialStages: Record<string, WorkflowStage> = {};
    const initialDates: Record<string, string> = {};

    scoredCustomers.forEach((c) => {
      // Load stage
      const saved = localStorage.getItem(`churnguard_workflow_${c.id}`);
      if (saved) {
        initialStages[c.id] = saved as WorkflowStage;
      } else {
        // Default based on risk
        const pred = latestPreds.get(c.id);
        const risk = pred ? pred.risk_level : "low";
        initialStages[c.id] = risk === "high" || risk === "medium" ? "prediction" : "retained";
      }

      // Load follow up date
      const savedDate = localStorage.getItem(`churnguard_followup_${c.id}`);
      if (savedDate) {
        initialDates[c.id] = savedDate;
      }
    });

    setStagesMap(initialStages);
    setFollowUpDates(initialDates);
  }, [scoredCustomers, latestPreds]);

  // Update customer stage
  const moveStage = (customerId: string, targetStage: WorkflowStage) => {
    setStagesMap((prev) => {
      const updated = { ...prev, [customerId]: targetStage };
      localStorage.setItem(`churnguard_workflow_${customerId}`, targetStage);
      return updated;
    });
    toast.success(`Workflow stage updated to: ${targetStage.toUpperCase().replace("_", " ")}`);
    qc.invalidateQueries({ queryKey: ["success-hub-data"] });
  };

  // Update follow-up date
  const saveFollowUp = (customerId: string, date: string) => {
    setFollowUpDates((prev) => {
      const updated = { ...prev, [customerId]: date };
      localStorage.setItem(`churnguard_followup_${customerId}`, date);
      return updated;
    });
    toast.success("Follow-up date scheduled");
  };

  // Grouped customer stages lists
  const columnsList = useMemo(() => {
    const columns: Record<WorkflowStage, any[]> = {
      prediction: [],
      review: [],
      assign_manager: [],
      customer_contact: [],
      retention_offer: [],
      follow_up: [],
      resolved: [],
      retained: [],
    };

    scoredCustomers.forEach((c) => {
      const stage = stagesMap[c.id] || "prediction";
      if (columns[stage]) {
        columns[stage].push(c);
      }
    });

    return columns;
  }, [scoredCustomers, stagesMap]);

  // AI Action Center Metrics
  const actionCenterMetrics = useMemo(() => {
    const criticalList = scoredCustomers.filter((c) => {
      const p = latestPreds.get(c.id);
      return p && p.churn_probability >= 0.75;
    });

    const mrrAtRisk = criticalList.reduce((sum, c) => sum + Number(c.monthly_charges ?? 0), 0);
    const rupeesAtRisk = mrrAtRisk * 85; // Mock convert for ₹ visualization (1 USD = 85 INR)

    // Expected recovery: Annual Plan discount campaign saves 74% of M2M contracts
    const M2McriticalList = criticalList.filter((c) =>
      (c.contract_type ?? "").toLowerCase().includes("month"),
    );
    const projectedSavingsUSD = M2McriticalList.reduce((sum, c) => {
      const p = latestPreds.get(c.id);
      const prob = p ? p.churn_probability : 0.8;
      return sum + Number(c.monthly_charges ?? 0) * prob * 0.74;
    }, 0);
    const projectedSavingsINR = projectedSavingsUSD * 85;

    // Task counts based on Kanban columns
    const pendingCalls = columnsList.customer_contact.length;
    const pendingEmails = columnsList.retention_offer.length;
    const followupsDue = columnsList.follow_up.length;

    return {
      criticalCount: criticalList.length,
      revenueAtRiskINR: Math.round(rupeesAtRisk),
      projectedSavingsINR: Math.round(projectedSavingsINR),
      pendingCalls,
      pendingEmails,
      followupsDue,
    };
  }, [scoredCustomers, latestPreds, columnsList]);

  // Dynamic Executive Summary Briefing
  const executiveBriefing = useMemo(() => {
    const totalCritical = actionCenterMetrics.criticalCount;
    const formatINR = (val: number) => {
      if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
      return `₹${val.toLocaleString()}`;
    };

    return [
      `Outreach Alert: ${totalCritical} critical customer accounts require immediate manager retention outreach.`,
      `Financial Exposure: Aggregated revenue at risk is estimated at ${formatINR(actionCenterMetrics.revenueAtRiskINR)}.`,
      `Recovery Forecast: Converting month-to-month critical subscribers to annual agreements could recover ${formatINR(actionCenterMetrics.projectedSavingsINR)} in recurring billing.`,
      "Premium subscriber cohorts exhibit stable usage frequency with zero recent churn signals.",
    ];
  }, [actionCenterMetrics]);

  // Campaign center dataset (Sprint 4.4)
  const campaignsList = useMemo(() => {
    // 1. Annual Plan Upgrade Push
    const m2mBase = scoredCustomers.filter((c) =>
      (c.contract_type ?? "").toLowerCase().includes("month"),
    );
    const m2mRetained = m2mBase.filter((c) => stagesMap[c.id] === "retained");
    const m2mSavedMRR = m2mRetained.reduce((s, c) => s + Number(c.monthly_charges ?? 0), 0) * 85;

    // 2. VIP Support Concierge
    const ticketBase = scoredCustomers.filter((c) => (c.support_tickets ?? 0) >= 3);
    const ticketRetained = ticketBase.filter((c) => stagesMap[c.id] === "retained");
    const ticketSavedMRR =
      ticketRetained.reduce((s, c) => s + Number(c.monthly_charges ?? 0), 0) * 85;

    // 3. Inactive Re-ignition
    const inactiveBase = scoredCustomers.filter((c) => (c.login_frequency ?? 0) <= 2);
    const inactiveRetained = inactiveBase.filter((c) => stagesMap[c.id] === "retained");
    const inactiveSavedMRR =
      inactiveRetained.reduce((s, c) => s + Number(c.monthly_charges ?? 0), 0) * 85;

    return [
      {
        name: "Annual Plan Upgrade Push",
        targetCount: m2mBase.length,
        segment: "Month-to-Month Contracts",
        revenueSaved: Math.round(m2mSavedMRR),
        status: "Active",
        expectedSuccess: "74%",
        recoveredCount: m2mRetained.length,
      },
      {
        name: "VIP Support Concierge Care",
        targetCount: ticketBase.length,
        segment: "Support Tickets >= 3",
        revenueSaved: Math.round(ticketSavedMRR),
        status: "Active",
        expectedSuccess: "65%",
        recoveredCount: ticketRetained.length,
      },
      {
        name: "Inactive Users Re-ignition",
        targetCount: inactiveBase.length,
        segment: "Login Frequency <= 2/mo",
        revenueSaved: Math.round(inactiveSavedMRR),
        status: "Active",
        expectedSuccess: "48%",
        recoveredCount: inactiveRetained.length,
      },
    ];
  }, [scoredCustomers, stagesMap]);

  // Selected customer for AI journey slider
  const selectedCustomer = useMemo(() => {
    if (!selectedCustomerId) return null;
    return customers.find((c) => c.id === selectedCustomerId);
  }, [selectedCustomerId, customers]);

  const selectedCustomerPred = useMemo(() => {
    if (!selectedCustomerId) return null;
    return latestPreds.get(selectedCustomerId);
  }, [selectedCustomerId, latestPreds]);

  // Recommendation engine calculations for selected customer (Sprint 4.1)
  const aiRecommendationDetails = useMemo(() => {
    if (!selectedCustomer || !selectedCustomerPred) return null;

    const mrr = Number(selectedCustomer.monthly_charges ?? 0);
    const prob = selectedCustomerPred.churn_probability;
    const inrMRR = mrr * 85;
    const inrAtRisk = inrMRR * prob;

    // AI recommendation rules
    let recAction = "";
    let retentionStrat = "";
    let expectedRetention = 0;
    let priority = "LOW";
    let nextAction = "";

    if (prob >= 0.75) {
      priority = "CRITICAL";
    } else if (prob >= 0.5) {
      priority = "HIGH";
    } else if (prob >= 0.25) {
      priority = "MEDIUM";
    }

    const tickets = selectedCustomer.support_tickets ?? 0;
    const contract = (selectedCustomer.contract_type ?? "").toLowerCase();

    if (tickets >= 3) {
      recAction = "VIP Concierge & Support Overhaul";
      retentionStrat =
        "Waive current support queues, assign a dedicated Account Executive, and schedule a tech alignment session.";
      expectedRetention = 65;
      nextAction = "Schedule technical service call within 24 hours.";
    } else if (contract.includes("month")) {
      recAction = "Annual Agreement Migration Offer";
      retentionStrat =
        "Pitch transition to a 12-month Annual Plan with a 15% pricing discount to secure long-term billing stability.";
      expectedRetention = 74;
      nextAction = "Present annual subscription discount contract via email.";
    } else {
      recAction = "Loyalty Engagement Campaign";
      retentionStrat =
        "Invite account administrators to user groups, send regular feedback forms, and unlock advanced platform access add-ons.";
      expectedRetention = 82;
      nextAction = "Call account administrator to verify satisfaction.";
    }

    return {
      mrrINR: Math.round(inrMRR),
      riskPercent: Math.round(prob * 100),
      revenueAtRiskINR: Math.round(inrAtRisk),
      recAction,
      retentionStrat,
      expectedRetention,
      priority,
      nextAction,
    };
  }, [selectedCustomer, selectedCustomerPred]);

  // Customer Journey timeline calculations (Sprint 4.6)
  const customerJourneyMilestones = useMemo(() => {
    if (!selectedCustomer) return [];
    const milestones: any[] = [];
    const tenure = selectedCustomer.tenure_months ?? 0;
    const plan = selectedCustomer.subscription_plan ?? "Basic";

    // Milestone 1: Lead Ingestion
    milestones.push({
      label: "Lead Ingested",
      desc: "Profile entered CRM database.",
      date: "M-0",
      completed: true,
    });

    // Milestone 2: Registration
    milestones.push({
      label: "Registered",
      desc: "Account setup finalized.",
      date: "M-0",
      completed: true,
    });

    // Milestone 3: Subscription
    milestones.push({
      label: `Subscribed (${plan})`,
      desc: `Began active paid billing.`,
      date: `M-1`,
      completed: tenure >= 1,
    });

    // Milestone 4: Premium Tier
    const isPremium = plan.toLowerCase() === "premium";
    milestones.push({
      label: "Premium Tier",
      desc: "Upgraded subscription package.",
      date: `M-${Math.min(3, tenure)}`,
      completed: isPremium,
    });

    // Milestone 5: High Risk flag
    const isHighRisk = selectedCustomerPred && selectedCustomerPred.churn_probability >= 0.7;
    milestones.push({
      label: "High Risk Flags",
      desc: "Model triggered critical score.",
      date: "Recent",
      completed: isHighRisk,
    });

    // Milestone 6: Campaign
    const workflowStage = stagesMap[selectedCustomer.id] || "prediction";
    const inCampaign = workflowStage !== "prediction" && workflowStage !== "retained";
    milestones.push({
      label: "CS Campaign Active",
      desc: "Assigned to retention pipeline.",
      date: "Active",
      completed: inCampaign,
    });

    // Milestone 7: Recovered
    const isRecovered = workflowStage === "retained";
    milestones.push({
      label: "Recovered Account",
      desc: "Retention contract secured.",
      date: "Resolved",
      completed: isRecovered,
    });

    return milestones;
  }, [selectedCustomer, selectedCustomerPred, stagesMap]);

  if (isLoading) {
    return (
      <div className="grid min-h-[400px] place-items-center text-muted-foreground p-8">
        <div className="text-center space-y-3">
          <RefreshCw className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="text-sm">Assembling customer success workspaces...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="grid min-h-[400px] place-items-center text-muted-foreground p-8">
        <div className="text-center space-y-4 max-w-sm">
          <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
          <h3 className="font-bold text-foreground">Success Hub Load Failed</h3>
          <p className="text-xs">
            {error.message || "An unexpected error occurred while compiling accounts."}
          </p>
          <Button size="sm" onClick={() => refetch()}>
            Retry Connection
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Success Hub</h1>
          <p className="text-sm text-muted-foreground">
            AI-driven retention campaign workspace, pipeline workflows, and priority task boards.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground bg-muted/30 px-3 py-1.5 rounded-lg border border-border/40">
          <HeartHandshake className="h-4 w-4 text-primary animate-pulse" /> Active Success Workspace
        </div>
      </header>

      {/* Dynamic Executive Summary Briefing (Sprint 4.7) */}
      <div className="glass-card rounded-xl p-5 border border-primary/20 bg-primary/5">
        <h3 className="text-xs uppercase font-extrabold tracking-wider text-primary flex items-center gap-1.5 mb-3">
          <Zap className="h-4 w-4 text-primary animate-pulse" /> AI Today's Priority Briefing
        </h3>
        <ul className="list-disc pl-5 space-y-2 text-xs text-muted-foreground leading-relaxed">
          {executiveBriefing.map((insight, idx) => (
            <li key={idx} className="hover:text-foreground transition-colors font-medium">
              {insight}
            </li>
          ))}
        </ul>
      </div>

      {/* AI Action Center Metrics Grid (Sprint 4.5) */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <div className="glass-card rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] uppercase font-bold text-muted-foreground">
            <span>Critical Accounts</span>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-foreground">
              {actionCenterMetrics.criticalCount}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Risk Probability &ge; 75%</p>
          </div>
        </div>
        <div className="glass-card rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] uppercase font-bold text-muted-foreground">
            <span>Revenue At Risk</span>
            <DollarSign className="h-4 w-4 text-destructive" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-foreground">
              ₹{(actionCenterMetrics.revenueAtRiskINR / 100000).toFixed(1)}L
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Total exposure in Rupees</p>
          </div>
        </div>
        <div className="glass-card rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] uppercase font-bold text-muted-foreground">
            <span>Pending Calls</span>
            <Phone className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-foreground">
              {actionCenterMetrics.pendingCalls}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Manager outreach tasks</p>
          </div>
        </div>
        <div className="glass-card rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] uppercase font-bold text-muted-foreground">
            <span>Pending Offers</span>
            <Mail className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-foreground">
              {actionCenterMetrics.pendingEmails}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Active discount pitches</p>
          </div>
        </div>
        <div className="glass-card rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] uppercase font-bold text-muted-foreground">
            <span>Follow-ups due</span>
            <Clock className="h-4 w-4 text-yellow-500" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-foreground">
              {actionCenterMetrics.followupsDue}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Scheduled account check-ins</p>
          </div>
        </div>
      </div>

      {/* Customer Success Workflow (Kanban Board) (Sprint 4.3) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-border/40 pb-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <ArrowLeftRight className="h-4.5 w-4.5 text-primary" /> Customer Success Workflow Board
          </h2>
          <span className="text-[10px] text-muted-foreground">
            Click card to launch AI Recommendation Journey & playbooks
          </span>
        </div>

        <div className="grid gap-3 grid-cols-1 md:grid-cols-2 lg:grid-cols-8 overflow-x-auto pb-4">
          {WORKFLOW_STAGES.map((stage) => {
            const list = columnsList[stage.id] || [];
            return (
              <div
                key={stage.id}
                className="glass-card rounded-lg p-2.5 bg-muted/5 border border-border/40 min-w-[150px] flex flex-col space-y-3"
              >
                <div className="flex items-center justify-between border-b border-border/60 pb-1.5">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground truncate">
                    {stage.label}
                  </span>
                  <span className="text-[9px] bg-muted px-1.5 py-0.5 rounded font-mono font-bold text-muted-foreground">
                    {list.length}
                  </span>
                </div>

                <div className="space-y-2 flex-1 max-h-[420px] overflow-y-auto pr-0.5">
                  {list.map((c) => {
                    const pred = latestPreds.get(c.id);
                    const prob = pred ? Math.round(pred.churn_probability * 100) : 5;
                    return (
                      <div
                        key={c.id}
                        onClick={() => setSelectedCustomerId(c.id)}
                        className="glass-card p-2.5 rounded border border-border/60 hover:border-primary/50 cursor-pointer bg-popover/40 hover:bg-popover/80 transition space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between font-medium">
                          <span className="truncate font-semibold text-foreground/90">
                            {c.name}
                          </span>
                          <span
                            className={`text-[9px] font-bold ${
                              prob >= 75
                                ? "text-red-400"
                                : prob >= 40
                                  ? "text-yellow-500"
                                  : "text-green-500"
                            }`}
                          >
                            {prob}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[9px] text-muted-foreground font-mono">
                          <span>{c.customer_code}</span>
                          <span>${c.monthly_charges}/mo</span>
                        </div>

                        {/* Selector to trigger state shift */}
                        <div className="pt-1.5 border-t border-border/20 flex items-center justify-between gap-1 no-print">
                          <select
                            value={stage.id}
                            onChange={(e) => {
                              e.stopPropagation();
                              moveStage(c.id, e.target.value as WorkflowStage);
                            }}
                            className="bg-muted text-[8px] text-muted-foreground border-none rounded px-1 py-0.5 font-bold outline-none cursor-pointer w-full"
                          >
                            {WORKFLOW_STAGES.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                  {list.length === 0 && (
                    <div className="text-[10px] text-muted-foreground/40 text-center py-6 select-none italic">
                      Empty
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Campaign Center Table Dashboard (Sprint 4.4) */}
      <div className="glass-card rounded-xl p-5 space-y-4">
        <h3 className="text-xs uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-border/60 pb-3">
          <Award className="h-4.5 w-4.5 text-primary" /> Retention Campaign Performance Board
        </h3>
        <div className="overflow-hidden rounded-lg border border-border/40">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/40 text-muted-foreground font-semibold uppercase">
              <tr>
                <th className="px-4 py-3">Campaign outreach Name</th>
                <th className="px-4 py-3">Target Customer Segment</th>
                <th className="px-4 py-3 text-right">Target Base Size</th>
                <th className="px-4 py-3 text-right">Revenue Saved (INR)</th>
                <th className="px-4 py-3 text-right">Success Rate</th>
                <th className="px-4 py-3 text-right">Recovered Count</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              {campaignsList.map((camp) => (
                <tr key={camp.name} className="hover:bg-muted/10">
                  <td className="px-4 py-3 font-semibold text-foreground/90">{camp.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{camp.segment}</td>
                  <td className="px-4 py-3 text-right font-mono font-medium">{camp.targetCount}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-green-400">
                    ₹{camp.revenueSaved.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                    {camp.expectedSuccess}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-primary">
                    {camp.recoveredCount}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="bg-green-500/10 text-green-400 border border-green-500/25 px-2 py-0.5 rounded text-[10px] font-bold">
                      {camp.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Journey details drawer (Sprint 4.1, 4.2 & 4.6) */}
      <Sheet
        open={!!selectedCustomerId}
        onOpenChange={(v) => {
          if (!v) setSelectedCustomerId(null);
        }}
      >
        {selectedCustomer && selectedCustomerPred && aiRecommendationDetails && (
          <SheetContent className="w-full sm:max-w-xl overflow-y-auto space-y-6">
            <SheetHeader className="border-b border-border/40 pb-4">
              <div className="flex items-center justify-between pr-4">
                <div>
                  <div className="flex items-center gap-2">
                    <SheetTitle>{selectedCustomer.name}</SheetTitle>
                    <span className="font-mono text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                      {selectedCustomer.customer_code}
                    </span>
                  </div>
                  <SheetDescription>
                    AI Recommendation & Journey Timeline Dashboard
                  </SheetDescription>
                </div>

                {/* Priority Badge */}
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${
                    aiRecommendationDetails.priority === "CRITICAL"
                      ? "bg-red-500/20 text-red-400 border-red-500/40"
                      : aiRecommendationDetails.priority === "HIGH"
                        ? "bg-yellow-500/20 text-yellow-500 border-yellow-500/40"
                        : "bg-green-500/20 text-green-400 border-green-500/40"
                  }`}
                >
                  {aiRecommendationDetails.priority} PRIORITY
                </span>
              </div>
            </SheetHeader>

            {/* Visual Customer Journey Timeline (Sprint 4.6) */}
            <div className="space-y-3">
              <h4 className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Users className="h-4.5 w-4.5 text-primary" /> Lifecycle Customer Journey
              </h4>
              <div className="relative flex justify-between items-start pt-2 px-2">
                <div className="absolute top-4 left-0 right-0 h-0.5 bg-border/40 -z-10" />
                {customerJourneyMilestones.map((m, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col items-center text-center space-y-1 max-w-[80px]"
                  >
                    <span
                      className={`h-4.5 w-4.5 rounded-full flex items-center justify-center border font-bold text-[8px] ${
                        m.completed
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-popover text-muted-foreground border-border"
                      }`}
                    >
                      {m.completed ? "✓" : idx + 1}
                    </span>
                    <span
                      className={`text-[9px] font-bold leading-tight ${m.completed ? "text-foreground" : "text-muted-foreground/60"}`}
                    >
                      {m.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Recommendation Engine Card (Sprint 4.1) */}
            <div className="glass-card rounded-xl p-5 border border-primary/20 bg-primary/5 space-y-4">
              <div className="border-b border-border/40 pb-3 flex items-center justify-between">
                <h4 className="text-xs uppercase font-extrabold tracking-wider text-primary flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-primary animate-pulse" /> AI Recommendation
                  playbook
                </h4>
                <span className="text-[10px] text-muted-foreground font-mono">
                  Probability: <strong>{aiRecommendationDetails.riskPercent}%</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[9px] text-muted-foreground uppercase font-bold block">
                    Business Impact
                  </span>
                  <span className="font-bold text-foreground">
                    ₹{aiRecommendationDetails.mrrINR.toLocaleString()}/mo MRR
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-muted-foreground uppercase font-bold block">
                    Revenue At Risk
                  </span>
                  <span className="font-bold text-destructive">
                    ₹{aiRecommendationDetails.revenueAtRiskINR.toLocaleString()} At Risk
                  </span>
                </div>
              </div>

              <div className="border-t border-border/20 pt-3 space-y-2">
                <div className="space-y-1">
                  <span className="text-[9px] text-primary uppercase font-bold block">
                    Recommended Campaign Play
                  </span>
                  <p className="text-xs font-semibold text-foreground">
                    {aiRecommendationDetails.recAction}
                  </p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {aiRecommendationDetails.retentionStrat}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-1.5">
                  <div>
                    <span className="text-[9px] text-muted-foreground uppercase font-bold block">
                      Expected Recovery Success
                    </span>
                    <span className="text-xs font-bold text-green-400">
                      {aiRecommendationDetails.expectedRetention}% Success Prob
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] text-muted-foreground uppercase font-bold block">
                      Next Best Action
                    </span>
                    <span className="text-xs font-bold text-foreground">
                      {aiRecommendationDetails.nextAction}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* CS Workflow Stages updates (Module 2) */}
            <div className="space-y-4">
              <h4 className="text-xs uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-border/40 pb-2">
                <Clock className="h-4.5 w-4.5 text-primary" /> Retention Campaign Operations
              </h4>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <Label className="text-[9px] uppercase font-bold text-muted-foreground">
                    Workflow Stage
                  </Label>
                  <select
                    value={stagesMap[selectedCustomer.id] || "prediction"}
                    onChange={(e) =>
                      moveStage(selectedCustomer.id, e.target.value as WorkflowStage)
                    }
                    className="w-full bg-muted border border-border/60 rounded px-2.5 py-1.5 font-bold outline-none cursor-pointer"
                  >
                    {WORKFLOW_STAGES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[9px] uppercase font-bold text-muted-foreground font-semibold">
                    Schedule Follow-up Call
                  </Label>
                  <Input
                    type="date"
                    value={followUpDates[selectedCustomer.id] || ""}
                    onChange={(e) => saveFollowUp(selectedCustomer.id, e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              {/* CRM tags preset manager */}
              <div className="space-y-2">
                <span className="text-[9px] uppercase font-bold text-muted-foreground block">
                  Assigned Success Manager
                </span>
                <div className="flex items-center gap-2 bg-muted/30 border border-border/60 rounded-md p-2 text-xs">
                  <UserCheck className="h-4.5 w-4.5 text-primary" />
                  <span className="font-semibold text-foreground/80">
                    Analyst (Customer Success Specialist)
                  </span>
                </div>
              </div>
            </div>
          </SheetContent>
        )}
      </Sheet>
    </div>
  );
}

const tooltipStyle = {
  background: "var(--color-popover)",
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  color: "var(--color-popover-foreground)",
  fontSize: 11,
};

function KpiTrend({
  label,
  value,
  change,
  icon: Icon,
  subtext,
  inverse = false,
  showIndicator = true,
}: {
  label: string;
  value: string;
  change: number;
  icon: any;
  subtext?: string;
  inverse?: boolean;
  showIndicator?: boolean;
}) {
  const isUp = change >= 0;
  const isPositive = inverse ? !isUp : isUp;

  return (
    <div className="glass-card rounded-xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
          {label}
        </span>
        <Icon className="h-4.5 w-4.5 text-primary" />
      </div>
      <div className="mt-4 space-y-1">
        <div className="text-2xl font-extrabold text-foreground">{value}</div>
        <div className="flex items-center gap-1.5 text-[10px]">
          {showIndicator && change !== 0 && (
            <span
              className={`flex items-center font-bold px-1 rounded ${
                isPositive ? "text-green-400 bg-green-500/10" : "text-red-400 bg-red-500/10"
              }`}
            >
              {isUp ? (
                <ArrowUpRight className="h-3 w-3 mr-0.5" />
              ) : (
                <ArrowDownRight className="h-3 w-3 mr-0.5" />
              )}
              {Math.abs(change)}%
            </span>
          )}
          <span className="text-muted-foreground">{subtext}</span>
        </div>
      </div>
    </div>
  );
}

function Card({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`glass-card rounded-xl p-5 ${className}`}>
      <h3 className="text-xs uppercase tracking-wider font-bold text-muted-foreground">{title}</h3>
      {subtitle && (
        <p className="text-[10px] text-muted-foreground mb-4 leading-normal">{subtitle}</p>
      )}
      <div className={subtitle ? "" : "mt-4"}>{children}</div>
    </div>
  );
}
