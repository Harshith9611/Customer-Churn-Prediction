import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an uncaught exception:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="grid min-h-screen place-items-center bg-background text-muted-foreground p-8">
          <div className="glass-card max-w-md w-full p-8 rounded-xl border border-destructive/20 text-center space-y-6">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto animate-pulse" />
            <div className="space-y-2">
              <h1 className="text-lg font-black text-foreground">Platform Exception Detected</h1>
              <p className="text-xs leading-relaxed text-muted-foreground">
                An unexpected component rendering error occurred. ChurnGuard AI caught the crash gracefully.
              </p>
              {this.state.error && (
                <div className="bg-black/60 rounded p-3 font-mono text-[9px] text-red-400 text-left overflow-x-auto max-h-32 border border-border/40">
                  {this.state.error.toString()}
                </div>
              )}
            </div>
            <div className="flex gap-2 justify-center">
              <Button
                size="sm"
                onClick={() => window.location.reload()}
                className="text-xs h-8 bg-primary hover:bg-primary/95"
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Reload Workspace
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
export default ErrorBoundary;
