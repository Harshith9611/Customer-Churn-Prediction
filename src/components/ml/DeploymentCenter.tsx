import { useMemo } from "react";
import { Server, ArrowLeftRight, RotateCcw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DeploymentCenterProps {
  prodVersion: string;
  stagingVersion: string;
  onRollback: () => void;
}

export function DeploymentCenter({ prodVersion, stagingVersion, onRollback }: DeploymentCenterProps) {
  
  // Simulated deployment history list
  const historyList = useMemo(() => {
    return [
      { date: "2026-07-04", event: "Version promoted to Production", version: prodVersion, author: "CS-Admin", status: "success" },
      { date: "2026-07-04", event: "Version registered in Staging", version: stagingVersion, author: "CS-Admin", status: "success" },
      { date: "2026-06-15", event: "Previous version archived", version: "v2.0", author: "CS-Admin", status: "archived" },
      { date: "2026-05-10", event: "Initial model deployed", version: "v1.0", author: "ML-Engineer", status: "archived" }
    ];
  }, [prodVersion, stagingVersion]);

  return (
    <div className="glass-card rounded-xl p-5 space-y-6">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <h3 className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Server className="h-4 w-4 text-primary animate-pulse" /> Production Deployment Control
        </h3>
        <span className="text-[10px] text-muted-foreground font-semibold">
          Active Deployment Nodes
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Environment Specs */}
        <div className="space-y-4">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Active Environments Status</span>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="border border-border/40 rounded-xl p-4 bg-muted/15 space-y-2">
              <span className="text-[9px] text-green-400 uppercase font-extrabold flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" /> Production Node
              </span>
              <div className="text-sm font-black text-foreground font-mono">{prodVersion}</div>
              <span className="text-[9px] text-muted-foreground block">Serving Live inference calls</span>
            </div>

            <div className="border border-border/40 rounded-xl p-4 bg-muted/15 space-y-2">
              <span className="text-[9px] text-yellow-500 uppercase font-extrabold flex items-center gap-1">
                <ArrowLeftRight className="h-3.5 w-3.5 animate-pulse" /> Staging Node
              </span>
              <div className="text-sm font-black text-foreground font-mono">{stagingVersion}</div>
              <span className="text-[9px] text-muted-foreground block">Target for next release verification</span>
            </div>
          </div>

          <div className="pt-2">
            <Button size="sm" onClick={onRollback} className="w-full text-xs font-semibold bg-primary hover:bg-primary/95">
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Rollback to previous Staging model
            </Button>
          </div>
        </div>

        {/* Deployments Logs list */}
        <div className="space-y-3">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Deployment History Audit</span>
          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {historyList.map((h, i) => (
              <div key={i} className="border border-border/30 rounded p-2.5 space-y-1.5 bg-muted/5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground/95">{h.event}</span>
                  <span className="font-mono text-[9px] text-muted-foreground">{h.date}</span>
                </div>
                <div className="flex justify-between text-[9px] text-muted-foreground/60 border-t border-border/20 pt-1">
                  <span>Version: <strong>{h.version}</strong></span>
                  <span>Promoted by: {h.author}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
