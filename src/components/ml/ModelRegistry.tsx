import { History, Check, Archive, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ModelVersion {
  version: string;
  date: string;
  type: string;
  accuracy: number;
  dataset: string;
  status: "active" | "staging" | "archived";
  notes: string;
}

interface ModelRegistryProps {
  registryList: ModelVersion[];
  onActivate: (version: string) => void;
  onRollback: (version: string) => void;
}

export function ModelRegistry({ registryList, onActivate, onRollback }: ModelRegistryProps) {
  return (
    <div className="glass-card rounded-xl p-5 space-y-4">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <h3 className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground flex items-center gap-1.5">
          <History className="h-4 w-4 text-primary" /> Model Registry & Version History
        </h3>
        <span className="text-[10px] text-muted-foreground font-semibold">
          Active Registry Nodes
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-border/40">
        <table className="w-full text-xs text-left">
          <thead className="bg-muted/40 text-muted-foreground uppercase font-bold tracking-wider">
            <tr>
              <th className="px-4 py-2.5">Version</th>
              <th className="px-4 py-2.5">Deployed Date</th>
              <th className="px-4 py-2.5">Model Type</th>
              <th className="px-4 py-2.5 text-right">Accuracy</th>
              <th className="px-4 py-2.5">Training Set</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Registry Notes</th>
              <th className="px-4 py-2.5 text-right no-print">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/20">
            {registryList.map((mv) => {
              const isActive = mv.status === "active";
              const isStaging = mv.status === "staging";
              return (
                <tr key={mv.version} className={`hover:bg-muted/10 ${isActive ? "bg-primary/5 font-medium" : ""}`}>
                  <td className="px-4 py-2.5 font-bold font-mono">{mv.version}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{mv.date}</td>
                  <td className="px-4 py-2.5 capitalize">{mv.type.replace("_", " ")}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold text-primary">
                    {(mv.accuracy * 100).toFixed(1)}%
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[10px] text-muted-foreground">{mv.dataset}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                        isActive
                          ? "bg-green-500/10 text-green-400 border border-green-500/20"
                          : isStaging
                          ? "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {mv.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground truncate max-w-[150px]">{mv.notes}</td>
                  <td className="px-4 py-2.5 text-right no-print">
                    <div className="flex justify-end gap-1.5">
                      {!isActive && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onActivate(mv.version)}
                            className="h-7 text-[10px] font-bold text-green-400 hover:text-green-300 hover:bg-green-500/5 px-2"
                          >
                            <Check className="mr-1 h-3.5 w-3.5" /> Activate
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onRollback(mv.version)}
                            className="h-7 text-[10px] font-bold text-yellow-500 hover:text-yellow-400 hover:bg-yellow-500/5 px-2"
                          >
                            <RefreshCw className="mr-1 h-3.5 w-3.5" /> Rollback
                          </Button>
                        </>
                      )}
                      {isActive && (
                        <span className="text-[10px] text-muted-foreground font-semibold px-2 py-1 select-none">
                          In Production
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
