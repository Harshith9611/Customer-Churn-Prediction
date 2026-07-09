import { useState, useMemo, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft,
  Calendar,
  Activity,
  FileText,
  Users,
  Brain,
  Tag,
  Sparkles,
  DollarSign,
  Clock,
  Plus
} from "lucide-react";
import { toast } from "sonner";

import { RadialHealthGauge } from "./RadialHealthGauge";
import { PredictionHistoryChart } from "./PredictionHistoryChart";
import { ActivityTimeline } from "./ActivityTimeline";

interface Customer360WorkspaceProps {
  customer: any;
  onBack: () => void;
  scoreMut: any;
}

export function Customer360Workspace({ customer, onBack, scoreMut }: Customer360WorkspaceProps) {
  const [noteText, setNoteText] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [localNotes, setLocalNotes] = useState<any[]>([]);
  const [localTags, setLocalTags] = useState<string[]>([]);

  // Fetch prediction runs for this customer
  const { data: customerPreds = [], isLoading: loadingPreds } = useQuery({
    queryKey: ["customer-predictions", customer.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("churn_predictions")
        .select("*")
        .eq("customer_id", customer.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  // Load Notes and Tags from LocalStorage
  useEffect(() => {
    const savedNotes = localStorage.getItem(`churnguard_notes_${customer.id}`);
    if (savedNotes) {
      setLocalNotes(JSON.parse(savedNotes));
    } else {
      setLocalNotes([]);
    }

    const savedTags = localStorage.getItem(`churnguard_tags_${customer.id}`);
    if (savedTags) {
      setLocalTags(JSON.parse(savedTags));
    } else {
      const defaults = customer.risk_level === "high" ? ["At Risk"] : [];
      setLocalTags(defaults);
      localStorage.setItem(`churnguard_tags_${customer.id}`, JSON.stringify(defaults));
    }
  }, [customer.id]);

  const latestPred = customerPreds[0];
  const prob = latestPred ? latestPred.churn_probability : 0.05;
  const risk = latestPred ? latestPred.risk_level : "low";
  const confidence = latestPred ? latestPred.confidence : 0.85;
  const health = Math.max(0, Math.min(100, Math.round((1 - prob) * 100)));

  // Financial Projection
  const mrr = Number(customer.monthly_charges ?? 0);
  const revenueLoss = mrr * prob;
  const potentialSaved = mrr * (1 - prob);

  // Risk Drivers list
  const riskDrivers = useMemo(() => {
    if (latestPred && latestPred.recommendation) {
      return latestPred.recommendation.split(",").map((s: string) => s.trim()).filter(Boolean);
    }
    const fd: string[] = [];
    if ((customer.tenure_months ?? 0) < 6) fd.push("Low tenure (<6 months)");
    if ((customer.contract_type ?? "").toLowerCase().includes("month")) fd.push("Month-to-month contract");
    if ((customer.support_tickets ?? 0) >= 3) fd.push("High support tickets");
    if ((customer.login_frequency ?? 0) <= 3) fd.push("Low login frequency");
    return fd;
  }, [latestPred, customer]);

  // AI Recommendation Strategy
  const aiRecommendation = useMemo(() => {
    if (risk === "high") {
      return "Critical Churn Hazard. Assign a Dedicated Relationship Manager immediately, override standard pricing with a 20% discount offer, and log a critical outreach task.";
    } else if (risk === "medium") {
      return "Moderate Churn Risk. Target account with an email campaign, offer standard loyalty plan upgrades, and schedule a customer feedback session within 10 business days.";
    }
    return "Account Healthy. Identify upselling opportunities for Standard/Premium add-ons, gather product feedback, and maintain regular quarterly engagement loops.";
  }, [risk]);

  // Timeline events mapping
  const timelineEvents = useMemo(() => {
    const events: any[] = [];

    if (customer.created_at) {
      events.push({
        id: "creation",
        type: "system",
        title: "Customer Registered",
        description: `Customer account was registered with billing code ${customer.customer_code}. Plan: ${customer.subscription_plan ?? 'Basic'}.`,
        timestamp: new Date(customer.created_at),
        icon: Users,
      });
    }

    customerPreds.forEach((p: any) => {
      events.push({
        id: p.id,
        type: "prediction",
        title: `Model Evaluation: ${p.risk_level.toUpperCase()} RISK`,
        description: `Model ${p.model_version || "rules-v1"} computed churn risk at ${(p.churn_probability * 100).toFixed(1)}% (Confidence: ${(p.confidence*100).toFixed(0)}%). Drivers: ${p.recommendation || "None detected"}`,
        timestamp: new Date(p.created_at),
        icon: Brain,
      });
    });

    if (customer.last_activity_date) {
      events.push({
        id: "activity",
        type: "activity",
        title: "Platform Engagement",
        description: "Recorded baseline client telemetry and app activities.",
        timestamp: new Date(customer.last_activity_date),
        icon: Activity,
      });
    }

    localNotes.forEach((n: any) => {
      events.push({
        id: n.id,
        type: "note",
        title: `Agent Update (${n.agent})`,
        description: n.text,
        timestamp: new Date(n.timestamp),
        icon: FileText,
      });
    });

    return events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }, [customer, customerPreds, localNotes]);

  // Recharts prediction history dataset
  const chartData = useMemo(() => {
    return [...customerPreds]
      .reverse()
      .map((p: any) => ({
        date: new Date(p.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        Risk: Math.round(p.churn_probability * 100),
        Health: Math.round((1 - p.churn_probability) * 100),
      }));
  }, [customerPreds]);

  // Notes action
  function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;

    const newNote = {
      id: Math.random().toString(36).substring(7),
      text: noteText,
      agent: "Analyst",
      timestamp: new Date().toISOString(),
    };

    const updated = [newNote, ...localNotes];
    setLocalNotes(updated);
    localStorage.setItem(`churnguard_notes_${customer.id}`, JSON.stringify(updated));
    setNoteText("");
    toast.success("Agent note logged");
  }

  // Tags actions
  function addTag(e: React.FormEvent) {
    e.preventDefault();
    const cleanTag = tagInput.trim().toUpperCase();
    if (!cleanTag || localTags.includes(cleanTag)) return;

    const updated = [...localTags, cleanTag];
    setLocalTags(updated);
    localStorage.setItem(`churnguard_tags_${customer.id}`, JSON.stringify(updated));
    setTagInput("");
    toast.success(`Tag '${cleanTag}' added`);
  }

  function removeTag(tagToRemove: string) {
    const updated = localTags.filter(t => t !== tagToRemove);
    setLocalTags(updated);
    localStorage.setItem(`churnguard_tags_${customer.id}`, JSON.stringify(updated));
    toast.info(`Tag '${tagToRemove}' removed`);
  }

  function togglePresetTag(preset: string) {
    const clean = preset.toUpperCase();
    let updated;
    if (localTags.includes(clean)) {
      updated = localTags.filter(t => t !== clean);
      toast.info(`Tag '${clean}' removed`);
    } else {
      updated = [...localTags, clean];
      toast.success(`Tag '${clean}' added`);
    }
    setLocalTags(updated);
    localStorage.setItem(`churnguard_tags_${customer.id}`, JSON.stringify(updated));
  }

  const tagPresets = ["VIP", "At Risk", "Critical Care", "Contacted", "Under Review"];

  return (
    <div className="space-y-6 p-8">
      {/* Header breadcrumb */}
      <header className="flex items-center justify-between no-print">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack} className="h-8 w-8 hover:bg-muted">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{customer.name}</h1>
              <span className="font-mono text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                {customer.customer_code}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Customer Success 360° Workspace
            </p>
          </div>
        </div>
        <Button
          size="sm"
          onClick={() => {
            toast.info("Triggering custom model score...");
            scoreMut.mutate(customer);
          }}
          disabled={scoreMut.isPending}
        >
          <Brain className="mr-1.5 h-4 w-4" /> {scoreMut.isPending ? "Scoring..." : "Run ML Forecast"}
        </Button>
      </header>

      {/* Profile, Health and Recommendations Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile Card & Engagement Metrics */}
        <div className="lg:col-span-5 space-y-6">
          {/* Customer Metadata Card */}
          <div className="glass-card rounded-xl p-5 space-y-4">
            <div className="border-b border-border/60 pb-3 flex items-center justify-between">
              <h3 className="text-xs uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Users className="h-4 w-4 text-primary" /> Profile Details
              </h3>
              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" /> Updated: {new Date(customer.updated_at).toLocaleDateString()}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Age</span>
                <span className="font-semibold text-foreground/95">{customer.age ?? "N/A"}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Gender</span>
                <span className="font-semibold text-foreground/95">{customer.gender ?? "N/A"}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Location (City)</span>
                <span className="font-semibold text-foreground/95">{customer.city ?? "N/A"}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Active Tenure</span>
                <span className="font-semibold text-foreground/95">{customer.tenure_months ?? 0} Months</span>
              </div>
            </div>
          </div>

          {/* Billing & Subscription */}
          <div className="glass-card rounded-xl p-5 space-y-4">
            <h3 className="text-xs uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-border/60 pb-3">
              <DollarSign className="h-4 w-4 text-primary" /> Billing & Subscription
            </h3>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div>
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Subscription</span>
                <span className="font-bold text-primary">{customer.subscription_plan ?? "Basic"}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Contract Type</span>
                <span className="font-bold text-foreground/90">{customer.contract_type ?? "Monthly"}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Monthly Charge</span>
                <span className="font-bold text-foreground/90">${Number(customer.monthly_charges ?? 0).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Telemetry Engagement Stats */}
          <div className="glass-card rounded-xl p-5 space-y-4">
            <h3 className="text-xs uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-border/60 pb-3">
              <Activity className="h-4 w-4 text-primary" /> Usage Telemetry
            </h3>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div>
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Logins / Mo</span>
                <span className="font-semibold text-foreground/95">{customer.login_frequency ?? 0}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Purchases / Mo</span>
                <span className="font-semibold text-foreground/95">{customer.purchase_frequency ?? 0}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Support Tickets</span>
                <span className="font-bold text-destructive">{customer.support_tickets ?? 0}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Health Radial Gauge & AI Strategy */}
        <div className="lg:col-span-7 space-y-6">
          <div className="glass-card rounded-xl p-5 grid gap-5 md:grid-cols-12">
            <RadialHealthGauge health={health} risk={risk} />

            {/* Prediction and Financial Metrics */}
            <div className="md:col-span-8 flex flex-col justify-between text-sm space-y-3">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Prediction Probability Details</span>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] text-muted-foreground block uppercase font-medium">Churn Probability</span>
                    <span className="text-lg font-bold text-foreground">{(prob * 100).toFixed(1)}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block uppercase font-medium">Model Confidence</span>
                    <span className="text-lg font-bold text-foreground">{(confidence * 100).toFixed(0)}%</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-border/40 pt-3">
                <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Financial Impact projection</span>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] text-muted-foreground block uppercase font-medium">MRR At Risk</span>
                    <span className="text-base font-bold text-destructive">${revenueLoss.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block uppercase font-medium">Expected MRR Recovery</span>
                    <span className="text-base font-bold text-success">${potentialSaved.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Explainable AI Strategy Playbook */}
          <div className="glass-card rounded-xl p-5 space-y-4">
            <h3 className="text-xs uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-border/60 pb-3">
              <Sparkles className="h-4 w-4 text-primary" /> AI Strategy Playbook
            </h3>

            {/* Drivers */}
            <div>
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block mb-2">Primary Risk Drivers</span>
              <div className="flex flex-wrap gap-1.5">
                {riskDrivers.map((d, i) => (
                  <span key={i} className="text-[10px] font-semibold bg-destructive/10 border border-destructive/20 text-red-400 rounded px-2 py-0.5">
                    {d}
                  </span>
                ))}
                {riskDrivers.length === 0 && (
                  <span className="text-[10px] bg-success/10 border border-success/20 text-green-500 rounded px-2 py-0.5">
                    No negative indicators detected (Clean client profile)
                  </span>
                )}
              </div>
            </div>

            {/* Playbook Rec */}
            <div className="rounded-lg border bg-primary/10 border-primary/20 p-4 space-y-2">
              <span className="text-[10px] uppercase font-bold text-primary block">Actionable Retention Play</span>
              <p className="text-xs leading-relaxed text-foreground/90 font-medium">{aiRecommendation}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tag Metadata Workspace */}
      <div className="glass-card rounded-xl p-5 space-y-4 no-print">
        <h3 className="text-xs uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-border/60 pb-3">
          <Tag className="h-4 w-4 text-primary" /> Account Metadata Tags
        </h3>
        
        {/* Active tags list */}
        <div className="space-y-3">
          <div>
            <span className="text-[10px] uppercase font-semibold text-muted-foreground block mb-2">Active Tags</span>
            <div className="flex flex-wrap gap-2">
              {localTags.map((tag) => (
                <span
                  key={tag}
                  className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary border border-primary/25"
                >
                  {tag}
                  <button onClick={() => removeTag(tag)} className="text-primary hover:text-destructive font-bold text-xs select-none">
                    ×
                  </button>
                </span>
              ))}
              {localTags.length === 0 && (
                <span className="text-xs text-muted-foreground">No active tags. Click presets below to assign.</span>
              )}
            </div>
          </div>

          {/* Presets and Custom input */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border/40 pt-3">
            <div className="space-y-1.5">
              <span className="text-[9px] uppercase font-bold text-muted-foreground block">Tag Presets</span>
              <div className="flex flex-wrap gap-1.5">
                {tagPresets.map((preset) => {
                  const active = localTags.includes(preset.toUpperCase());
                  return (
                    <button
                      key={preset}
                      onClick={() => togglePresetTag(preset)}
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold transition border ${
                        active 
                          ? "bg-primary text-primary-foreground border-primary" 
                          : "bg-muted/30 text-muted-foreground border-border hover:bg-muted"
                      }`}
                    >
                      {active ? `✓ ${preset}` : `+ ${preset}`}
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={addTag} className="flex gap-1 items-end flex-1 max-w-xs">
              <div className="space-y-1 flex-1">
                <Label className="text-[9px] uppercase font-bold text-muted-foreground">Custom Tag</Label>
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="NEWTAG"
                  className="h-8 text-xs font-semibold placeholder:font-normal"
                />
              </div>
              <Button type="submit" size="sm" className="h-8 px-3">Add</Button>
            </form>
          </div>
        </div>
      </div>

      {/* Prediction History Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card title="Prediction Score History">
            <PredictionHistoryChart chartData={chartData} loadingPreds={loadingPreds} />
          </Card>
        </div>

        {/* Prediction Logs List */}
        <div className="lg:col-span-5">
          <Card title="Historical Prediction runs">
            {loadingPreds ? (
              <p className="text-xs text-muted-foreground">Loading runs...</p>
            ) : customerPreds.length === 0 ? (
              <p className="text-xs text-muted-foreground">No history logs.</p>
            ) : (
              <div className="space-y-3 max-h-[260px] overflow-auto pr-1">
                {customerPreds.map((p: any) => (
                  <div key={p.id} className="border border-border/40 rounded p-2.5 space-y-1 text-xs bg-muted/5">
                    <div className="flex items-center justify-between">
                      <span className={`font-bold capitalize ${p.risk_level === "high" ? "risk-high" : p.risk_level === "medium" ? "risk-medium" : "risk-low"}`}>
                        {p.risk_level} Risk
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(p.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-muted-foreground">
                      Probability: <strong>{(p.churn_probability*100).toFixed(1)}%</strong> · Confidence: {Math.round(p.confidence*100)}%
                    </p>
                    <div className="flex justify-between text-[9px] text-muted-foreground/60 border-t border-border/20 pt-1 mt-1 font-mono">
                      <span>Engine: {p.model_version || "rules-v1"}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Agent Notes Submission & Timeline */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Agent Notes form */}
        <div className="lg:col-span-4 space-y-4 no-print">
          <Card title="Log Customer Update">
            <form onSubmit={addNote} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Retention Notes / Status Comments</Label>
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Summarize interactions, loyalty offers sent, or contract renegotiations..."
                  rows={4}
                  required
                  className="w-full text-xs rounded-md border border-input bg-background p-2.5 focus:outline-none focus:ring-1 focus:ring-primary leading-normal resize-none font-medium placeholder:font-normal"
                />
              </div>
              <Button type="submit" size="sm" className="w-full">
                <Plus className="mr-1 h-4 w-4" /> Save Retention Note
              </Button>
            </form>
          </Card>
        </div>

        {/* Timeline Events Feed */}
        <div className="lg:col-span-8">
          <Card title="Activity Timeline & CS History">
            <ActivityTimeline timelineEvents={timelineEvents} />
          </Card>
        </div>
      </div>
    </div>
  );
}

function Card({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`glass-card rounded-xl p-5 ${className}`}>
      <h3 className="mb-4 text-xs uppercase tracking-wider font-bold text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}
