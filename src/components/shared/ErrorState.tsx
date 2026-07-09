import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryText?: string;
}

export function ErrorState({
  title = "Query Connection Failed",
  message = "An error occurred while compiling customer database metrics.",
  onRetry,
  retryText = "Retry Connection",
}: ErrorStateProps) {
  return (
    <div className="grid min-h-[300px] place-items-center text-muted-foreground p-8">
      <div className="text-center space-y-4 max-w-sm">
        <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
        <div className="space-y-1.5">
          <h3 className="font-bold text-foreground">{title}</h3>
          <p className="text-xs leading-normal">{message}</p>
        </div>
        {onRetry && (
          <Button size="sm" onClick={onRetry} className="text-xs h-8">
            {retryText}
          </Button>
        )}
      </div>
    </div>
  );
}
