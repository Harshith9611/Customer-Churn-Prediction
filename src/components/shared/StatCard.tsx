import { ArrowUpRight, ArrowDownRight } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  change?: number;
  icon: any;
  subtext?: string;
  inverse?: boolean;
  showIndicator?: boolean;
}

export function StatCard({
  label,
  value,
  change,
  icon: Icon,
  subtext,
  inverse = false,
  showIndicator = true,
}: StatCardProps) {
  const hasChange = change !== undefined && change !== null;
  const isUp = hasChange && change! >= 0;
  const isPositive = inverse ? !isUp : isUp;

  return (
    <div className="glass-card rounded-xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">{label}</span>
        <Icon className="h-4.5 w-4.5 text-primary" />
      </div>
      <div className="mt-4 space-y-1">
        <div className="text-2xl font-extrabold text-foreground">{value}</div>
        <div className="flex items-center gap-1.5 text-[10px]">
          {showIndicator && hasChange && change !== 0 && (
            <span
              className={`flex items-center font-bold px-1 rounded ${
                isPositive ? "text-green-400 bg-green-500/10" : "text-red-400 bg-red-500/10"
              }`}
            >
              {isUp ? <ArrowUpRight className="h-3 w-3 mr-0.5" /> : <ArrowDownRight className="h-3 w-3 mr-0.5" />}
              {Math.abs(change!)}%
            </span>
          )}
          {subtext && <span className="text-muted-foreground">{subtext}</span>}
        </div>
      </div>
    </div>
  );
}
