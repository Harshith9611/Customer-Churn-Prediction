import { useEffect, useRef } from "react";
import { Terminal, Shield } from "lucide-react";

interface LogMessage {
  time: string;
  text: string;
  type: "info" | "success" | "warning" | "error";
}

interface TrainingLogsProps {
  logs: LogMessage[];
}

export function TrainingLogs({ logs }: TrainingLogsProps) {
  const terminalRef = useRef<HTMLDivElement>(null);

  // Auto-scroll logs to bottom
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="glass-card rounded-xl p-5 space-y-4">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <h3 className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Terminal className="h-4 w-4 text-primary animate-pulse" /> Training Engine Terminal Logs
        </h3>
        <span className="text-[10px] text-muted-foreground font-mono flex items-center gap-1">
          <Shield className="h-3 w-3" /> system.stdout
        </span>
      </div>

      {/* Terminal Viewport */}
      <div
        ref={terminalRef}
        className="h-48 overflow-y-auto bg-black/80 rounded-lg p-4 font-mono text-[10px] text-green-400 space-y-2 border border-border/40 scrollbar-thin scrollbar-thumb-muted"
      >
        {logs.map((log, i) => {
          let color = "text-green-400";
          if (log.type === "success") color = "text-emerald-400 font-bold";
          if (log.type === "warning") color = "text-yellow-400 font-bold";
          if (log.type === "error") color = "text-red-400 font-bold";

          return (
            <div key={i} className="flex gap-3 leading-relaxed">
              <span className="text-muted-foreground select-none">[{log.time}]</span>
              <span className={color}>{log.text}</span>
            </div>
          );
        })}
        {logs.length === 0 && (
          <div className="text-muted-foreground/30 italic text-center py-16 select-none">
            Terminal offline. Trigger retraining to log pipeline streams.
          </div>
        )}
      </div>
    </div>
  );
}
