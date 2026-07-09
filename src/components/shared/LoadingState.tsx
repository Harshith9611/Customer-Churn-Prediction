import { RefreshCw } from "lucide-react";

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = "Loading intelligence metrics..." }: LoadingStateProps) {
  return (
    <div className="grid min-h-[300px] place-items-center text-muted-foreground p-8">
      <div className="text-center space-y-3">
        <RefreshCw className="h-8 w-8 animate-spin text-primary mx-auto" />
        <p className="text-xs font-semibold">{message}</p>
      </div>
    </div>
  );
}
