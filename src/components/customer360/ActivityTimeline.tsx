interface ActivityTimelineProps {
  timelineEvents: any[];
}

export function ActivityTimeline({ timelineEvents }: ActivityTimelineProps) {
  return (
    <div className="relative border-l border-border/80 pl-6 ml-3 space-y-6">
      {timelineEvents.map((evt, idx) => {
        const IconComponent = evt.icon;
        return (
          <div key={evt.id || idx} className="relative">
            <span className="absolute -left-10 top-0.5 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-popover text-primary-foreground shadow-sm">
              <IconComponent className="h-3.5 w-3.5 text-primary" />
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-x-3">
                <h4 className="text-sm font-semibold text-foreground/90">{evt.title}</h4>
                <span className="text-[10px] text-muted-foreground font-medium">
                  {evt.timestamp.toLocaleString()}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-normal">{evt.description}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
