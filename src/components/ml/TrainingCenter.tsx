import { useState } from "react";
import { Cpu, Upload, Play, Square, RefreshCw, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

interface TrainingCenterProps {
  activeModel: string;
  version: string;
  accuracy: number;
  status: string;
  duration: string;
  datasetName: string;
  datasetSize: string;
  lastTrained: string;
  onStartTraining: () => void;
  onStopTraining: () => void;
  onUploadClick: () => void;
}

export function TrainingCenter({
  activeModel,
  version,
  accuracy,
  status,
  duration,
  datasetName,
  datasetSize,
  lastTrained,
  onStartTraining,
  onStopTraining,
  onUploadClick,
}: TrainingCenterProps) {
  const isTraining = status === "training";

  return (
    <div className="glass-card rounded-xl p-5 space-y-6">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <h3 className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Cpu className="h-4 w-4 text-primary animate-pulse" /> Model Training Console
        </h3>
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
            isTraining
              ? "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 animate-pulse"
              : "bg-green-500/10 text-green-400 border border-green-500/20"
          }`}
        >
          {status}
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Core Specs */}
        <div className="space-y-4">
          <div>
            <span className="text-[10px] text-muted-foreground block uppercase font-medium">Active Classifier</span>
            <span className="text-base font-bold text-foreground capitalize">{activeModel.replace("_", " ")}</span>
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground block uppercase font-medium">Model Version</span>
            <span className="text-sm font-bold font-mono text-primary">{version}</span>
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground block uppercase font-medium">Last Training Date</span>
            <span className="text-xs font-semibold text-foreground/80">{lastTrained}</span>
          </div>
        </div>

        {/* Dataset telemetry */}
        <div className="space-y-4">
          <div>
            <span className="text-[10px] text-muted-foreground block uppercase font-medium">Training Dataset</span>
            <span className="text-xs font-semibold text-foreground/95 truncate block">{datasetName}</span>
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground block uppercase font-medium">Dataset Records</span>
            <span className="text-xs font-semibold text-foreground/95 font-mono">{datasetSize}</span>
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground block uppercase font-medium">Training Run Duration</span>
            <span className="text-xs font-semibold text-foreground/95 font-mono">{duration}</span>
          </div>
        </div>

        {/* Accuracy Gauge */}
        <div className="flex flex-col justify-center text-center space-y-2 bg-muted/10 rounded-lg p-4 border border-border/40">
          <span className="text-[10px] uppercase font-bold text-muted-foreground">Production Accuracy</span>
          <div className="text-3xl font-black text-primary font-mono">{(accuracy * 100).toFixed(1)}%</div>
          <span className="text-[9px] text-muted-foreground">Evaluated on 30% Stratified Validation Holdout</span>
        </div>
      </div>

      {/* Retraining action controls */}
      <div className="border-t border-border/20 pt-4 flex flex-wrap gap-2 justify-between items-center no-print">
        <div className="flex gap-2">
          <Button size="sm" onClick={onUploadClick} variant="outline" className="h-8 text-xs font-medium">
            <Upload className="mr-1.5 h-3.5 w-3.5" /> Upload CSV
          </Button>
          
          <Button
            size="sm"
            onClick={onStartTraining}
            disabled={isTraining}
            className="h-8 text-xs font-semibold bg-primary"
          >
            <Play className="mr-1.5 h-3.5 w-3.5" /> Start Pipeline
          </Button>

          {isTraining && (
            <Button size="sm" onClick={onStopTraining} variant="destructive" className="h-8 text-xs font-semibold">
              <Square className="mr-1.5 h-3.5 w-3.5" /> Cancel Training
            </Button>
          )}
        </div>

        <Button
          size="sm"
          onClick={() => {
            toast.info("Retraining current model version...");
            onStartTraining();
          }}
          disabled={isTraining}
          variant="ghost"
          className="h-8 text-xs font-normal"
        >
          <RefreshCw className="mr-1.5 h-3 w-3" /> Re-trigger Last Run
        </Button>
      </div>
    </div>
  );
}
