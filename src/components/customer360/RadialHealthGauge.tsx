interface RadialHealthGaugeProps {
  health: number;
  risk: string;
}

export function RadialHealthGauge({ health, risk }: RadialHealthGaugeProps) {
  return (
    <div className="flex flex-col justify-center text-center space-y-2 border-r border-border/40 pr-4">
      <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Health Index</span>
      <div className="relative flex items-center justify-center h-28 w-28 mx-auto">
        <svg className="w-full h-full transform -rotate-90">
          <circle cx="56" cy="56" r="46" stroke="var(--color-border)" strokeWidth="6" fill="transparent" />
          <circle
            cx="56"
            cy="56"
            r="46"
            stroke={health >= 80 ? "var(--color-success)" : health >= 60 ? "var(--color-warning)" : "var(--color-destructive)"}
            strokeWidth="6"
            fill="transparent"
            strokeDasharray={2 * Math.PI * 46}
            strokeDashoffset={2 * Math.PI * 46 * (1 - health / 100)}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute text-center">
          <div className="text-xl font-extrabold">{health}%</div>
          <div className="text-[9px] uppercase font-bold text-muted-foreground">Index Score</div>
        </div>
      </div>
      <span
        className={`text-xs font-semibold capitalize ${
          risk === "high" ? "risk-high" : risk === "medium" ? "risk-medium" : "risk-low"
        }`}
      >
        {risk} Risk Level
      </span>
    </div>
  );
}
