import { Activity, ShieldCheck, Server, Database } from "lucide-react";
import { StatCard } from "../shared/StatCard";

interface ModelHealthProps {
  apiStatus: string;
  databaseStatus: string;
  responseTime: string;
  successRate: string;
  errorRate: string;
  activeUsers: number;
}

export function ModelHealth({
  apiStatus,
  databaseStatus,
  responseTime,
  successRate,
  errorRate,
  activeUsers,
}: ModelHealthProps) {
  
  const isApiOk = apiStatus.toLowerCase() === "online" || apiStatus.toLowerCase() === "nominal";
  const isDbOk = databaseStatus.toLowerCase() === "online" || databaseStatus.toLowerCase() === "nominal";

  return (
    <div className="glass-card rounded-xl p-5 space-y-6">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <h3 className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Activity className="h-4 w-4 text-primary animate-pulse" /> Platform & API Health Monitor
        </h3>
        <span className="text-[10px] text-muted-foreground font-semibold">
          Active API Workers
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {/* Core health blocks */}
        <div className="border border-border/40 rounded-xl p-4 bg-muted/15 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[9px] text-muted-foreground uppercase font-bold">FastAPI Worker</span>
            <div className={`text-base font-black ${isApiOk ? "text-green-400" : "text-red-400"}`}>
              {apiStatus.toUpperCase()}
            </div>
          </div>
          <Server className={`h-5 w-5 ${isApiOk ? "text-green-400 animate-pulse" : "text-red-400"}`} />
        </div>

        <div className="border border-border/40 rounded-xl p-4 bg-muted/15 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[9px] text-muted-foreground uppercase font-bold">Supabase PostgreSQL</span>
            <div className={`text-base font-black ${isDbOk ? "text-green-400" : "text-red-400"}`}>
              {databaseStatus.toUpperCase()}
            </div>
          </div>
          <Database className={`h-5 w-5 ${isDbOk ? "text-green-400 animate-pulse" : "text-red-400"}`} />
        </div>

        <div className="border border-border/40 rounded-xl p-4 bg-muted/15 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[9px] text-muted-foreground uppercase font-bold">Inference latency</span>
            <div className="text-base font-black text-foreground font-mono">{responseTime}</div>
          </div>
          <Activity className="h-5 w-5 text-primary" />
        </div>

        <div className="border border-border/40 rounded-xl p-4 bg-muted/15 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[9px] text-muted-foreground uppercase font-bold">Query Success Rate</span>
            <div className="text-base font-black text-green-400 font-mono">{successRate}</div>
          </div>
          <ShieldCheck className="h-5 w-5 text-green-400" />
        </div>
      </div>

      {/* Operational parameters logs */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4 text-xs pt-2 border-t border-border/20">
        <div>
          <span className="text-muted-foreground block text-[9px] uppercase font-bold">Error rate</span>
          <strong className="text-red-400 font-mono font-bold mt-1 block">{errorRate}</strong>
        </div>
        <div>
          <span className="text-muted-foreground block text-[9px] uppercase font-bold">Concurrent sessions</span>
          <strong className="text-foreground font-mono mt-1 block">{activeUsers}</strong>
        </div>
        <div>
          <span className="text-muted-foreground block text-[9px] uppercase font-bold">Drift Alerts</span>
          <strong className="text-green-400 font-mono font-bold mt-1 block">0 Active</strong>
        </div>
        <div>
          <span className="text-muted-foreground block text-[9px] uppercase font-bold">Pipeline Load</span>
          <strong className="text-foreground font-mono mt-1 block">0.05 (Nominal)</strong>
        </div>
      </div>
    </div>
  );
}
