import { CheckCircle2, Circle, Loader2, ArrowRight } from "lucide-react";

interface TrainingPipelineProps {
  currentStage: string; // e.g. "dataset", "validation", "cleaning", "engineering", "training", "evaluation", "deployment", "idle"
  progress: number;
}

const PIPELINE_STAGES = [
  { id: "dataset", label: "Dataset Ingest" },
  { id: "validation", label: "Data Validation" },
  { id: "cleaning", label: "Cleaning & Imputation" },
  { id: "engineering", label: "Feature Engineering" },
  { id: "training", label: "Model Training" },
  { id: "evaluation", label: "Model Evaluation" },
  { id: "deployment", label: "Production Deployment" }
] as const;

export function TrainingPipeline({ currentStage, progress }: TrainingPipelineProps) {
  
  const getStageStatus = (stageId: string) => {
    if (currentStage === "idle") return "waiting";
    
    const stageIndex = PIPELINE_STAGES.findIndex(s => s.id === stageId);
    const currentIndex = PIPELINE_STAGES.findIndex(s => s.id === currentStage);

    if (stageIndex < currentIndex) return "completed";
    if (stageIndex === currentIndex) return "active";
    return "waiting";
  };

  return (
    <div className="glass-card rounded-xl p-5 space-y-6">
      <div className="border-b border-border/60 pb-3 flex items-center justify-between">
        <h3 className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground">
          MLOps Training Pipeline Stepper
        </h3>
        {currentStage !== "idle" && (
          <span className="text-[10px] text-primary font-bold animate-pulse">
            Processing: {progress}%
          </span>
        )}
      </div>

      {/* Visual Stepper Nodes */}
      <div className="relative flex justify-between items-start pt-2 px-2 overflow-x-auto gap-4">
        <div className="absolute top-5 left-0 right-0 h-0.5 bg-border/40 -z-10" />
        
        {PIPELINE_STAGES.map((s, idx) => {
          const status = getStageStatus(s.id);
          return (
            <div key={s.id} className="flex flex-col items-center text-center space-y-2 min-w-[90px] max-w-[120px]">
              <span className={`h-6 w-6 rounded-full flex items-center justify-center border font-bold text-[10px] ${
                status === "completed" 
                  ? "bg-primary text-primary-foreground border-primary" 
                  : status === "active"
                  ? "bg-popover text-primary border-primary animate-pulse"
                  : "bg-popover text-muted-foreground border-border"
              }`}>
                {status === "completed" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : status === "active" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  idx + 1
                )}
              </span>
              <span className={`text-[10px] font-bold leading-tight ${
                status === "active" ? "text-foreground font-extrabold" : status === "completed" ? "text-foreground/90" : "text-muted-foreground/60"
              }`}>
                {s.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
