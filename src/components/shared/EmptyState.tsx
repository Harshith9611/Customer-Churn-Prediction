import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  title?: string;
  description?: string;
  onReset?: () => void;
  resetText?: string;
}

export function EmptyState({
  title = "No Data Found",
  description = "Adjust filters or try adding new customer profiles to get started.",
  onReset,
  resetText = "Reset Filters",
}: EmptyStateProps) {
  return (
    <div className="glass-card grid place-items-center rounded-xl p-16 text-muted-foreground text-center">
      <div className="max-w-xs space-y-4">
        <Inbox className="h-10 w-10 text-muted-foreground mx-auto opacity-60" />
        <div className="space-y-1.5">
          <h4 className="font-semibold text-foreground">{title}</h4>
          <p className="text-xs leading-normal">{description}</p>
        </div>
        {onReset && (
          <Button variant="outline" size="sm" onClick={onReset} className="text-xs h-8">
            {resetText}
          </Button>
        )}
      </div>
    </div>
  );
}
