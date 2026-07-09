import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState, useEffect, useMemo } from "react";
import { Cpu, RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";

// Import Refactored Components
import { LoadingState } from "@/components/shared/LoadingState";
import { ErrorState } from "@/components/shared/ErrorState";
import { TrainingCenter } from "@/components/ml/TrainingCenter";
import { DatasetManager } from "@/components/ml/DatasetManager";
import { ModelRegistry } from "@/components/ml/ModelRegistry";
import { ModelComparison } from "@/components/ml/ModelComparison";
import { FeatureImportance } from "@/components/ml/FeatureImportance";
import { TrainingPipeline } from "@/components/ml/TrainingPipeline";
import { TrainingLogs } from "@/components/ml/TrainingLogs";
import { ModelHealth } from "@/components/ml/ModelHealth";
import { DriftMonitor } from "@/components/ml/DriftMonitor";
import { DeploymentCenter } from "@/components/ml/DeploymentCenter";

export const Route = createFileRoute("/_authenticated/ml-center")({
  ssr: false,
  component: MLOpsCenterPage,
});

interface LogMessage {
  time: string;
  text: string;
  type: "info" | "success" | "warning" | "error";
}

interface ModelVersion {
  version: string;
  date: string;
  type: string;
  accuracy: number;
  dataset: string;
  status: "active" | "staging" | "archived";
  notes: string;
}

function MLOpsCenterPage() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<string>("console");

  // Registry States
  const [registryList, setRegistryList] = useState<ModelVersion[]>([
    { version: "v2.1", date: "2026-07-04", type: "xgboost", accuracy: 0.892, dataset: "churn_dataset_v2.csv", status: "active", notes: "Current active model. Optimized hyper-parameters." },
    { version: "v2.0", date: "2026-06-15", type: "random_forest", accuracy: 0.871, dataset: "churn_dataset_v1.csv", status: "archived", notes: "Archived production release." },
    { version: "v1.1", date: "2026-07-04", type: "logistic_regression", accuracy: 0.794, dataset: "churn_dataset_v2.csv", status: "staging", notes: "Staging target evaluation." },
    { version: "v1.0", date: "2026-05-10", type: "decision_tree", accuracy: 0.835, dataset: "churn_dataset_v1.csv", status: "archived", notes: "Initial baseline release." }
  ]);

  // Active Model Versions
  const activeVersion = useMemo(() => registryList.find(r => r.status === "active") || registryList[0], [registryList]);
  const stagingVersion = useMemo(() => registryList.find(r => r.status === "staging") || registryList[2], [registryList]);

  // Retraining States
  const [trainingStatus, setTrainingStatus] = useState<string>("idle"); // idle, training, completed
  const [pipelineStage, setPipelineStage] = useState<string>("idle");
  const [pipelineProgress, setPipelineProgress] = useState<number>(0);
  const [logs, setLogs] = useState<LogMessage[]>([]);

  // Queries
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["mlops-raw-data"],
    queryFn: async () => {
      const [customersRes, predsRes] = await Promise.all([
        supabase.from("customers").select("*"),
        supabase.from("churn_predictions").select("*"),
      ]);
      if (customersRes.error) throw customersRes.error;
      if (predsRes.error) throw predsRes.error;
      return {
        customers: customersRes.data ?? [],
        predictions: predsRes.data ?? [],
      };
    }
  });

  const { data: mlPerformance } = useQuery({
    queryKey: ["mlops-performance-matrix"],
    queryFn: async () => {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
        const token = import.meta.env.VITE_API_TOKEN || "";
        const headers: Record<string, string> = {};
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }
        const res = await fetch(`${baseUrl}/model-performance`, { headers });
        if (!res.ok) throw new Error("Offline");
        return await res.json();
      } catch (err) {
        return {
          best_model: activeVersion.type,
          metrics: {
            logistic_regression: { accuracy: 0.79, precision: 0.76, recall: 0.72, f1: 0.74, roc_auc: 0.81, cv_f1: 0.73 },
            decision_tree: { accuracy: 0.83, precision: 0.81, recall: 0.79, f1: 0.80, roc_auc: 0.86, cv_f1: 0.78 },
            random_forest: { accuracy: 0.87, precision: 0.86, recall: 0.83, f1: 0.84, roc_auc: 0.91, cv_f1: 0.82 },
            xgboost: { accuracy: 0.89, precision: 0.88, recall: 0.86, f1: 0.87, roc_auc: 0.93, cv_f1: 0.85 }
          }
        };
      }
    }
  });

  const { data: mlFeatures } = useQuery({
    queryKey: ["mlops-feature-rankings"],
    queryFn: async () => {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
        const token = import.meta.env.VITE_API_TOKEN || "";
        const headers: Record<string, string> = {};
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }
        const res = await fetch(`${baseUrl}/feature-importance`, { headers });
        if (!res.ok) throw new Error("Offline");
        return await res.json();
      } catch (err) {
        return {
          features: [
            { feature: "support_tickets", importance: 0.32 },
            { feature: "contract_type_Month-to-month", importance: 0.24 },
            { feature: "login_frequency", importance: 0.16 },
            { feature: "monthly_charges", importance: 0.12 },
            { feature: "tenure_months", importance: 0.10 },
            { feature: "age", importance: 0.06 }
          ]
        };
      }
    }
  });

  const customers = data?.customers ?? [];
  const rowCount = customers.length || 2410;
  const colCount = 13;
  const missingCells = customers.filter(c => !c.city || !c.gender).length * 2;
  const duplicateRows = 0;
  const targetImbalanceRatio = 0.22;

  // Model Registry Actions
  const handleActivate = (version: string) => {
    setRegistryList(prev =>
      prev.map(r => ({
        ...r,
        status: r.version === version ? "active" : r.status === "active" ? "archived" : r.status
      }))
    );
    toast.success(`Production promoted version to: ${version}`);
  };

  const handleRollback = (version: string) => {
    setRegistryList(prev =>
      prev.map(r => ({
        ...r,
        status: r.version === version ? "active" : r.status === "active" ? "staging" : r.status
      }))
    );
    toast.warning(`Model rolled back to: ${version}`);
  };

  // Upload simulation
  const handleUploadClick = () => {
    toast.info("Uploading training dataset...");
    addLog("11:32", "Dataset ingest requested: churn_dataset_v3.csv (3,120 rows)", "info");
    addLog("11:32", "Upload complete. Target validation pipeline queued.", "success");
  };

  // Pipeline simulation timer sequences
  const startRetrainingPipeline = () => {
    setTrainingStatus("training");
    setLogs([]);
    
    const steps = [
      { stage: "dataset", progress: 15, delay: 0, text: "Dataset uploaded successfully: churn_dataset_v3.csv", type: "success" as const },
      { stage: "validation", progress: 30, delay: 1500, text: "Validation Complete: 0 structural errors, Quality score checked: 95/100", type: "success" as const },
      { stage: "cleaning", progress: 45, delay: 3000, text: "Cleaning Complete: Median imputers initialized for charges, null locations replaced", type: "info" as const },
      { stage: "engineering", progress: 60, delay: 4500, text: "Feature Engineering Complete: OHE vectors mapped for contract arrays, SMOTE over-sampling injected", type: "info" as const },
      { stage: "training", progress: 75, delay: 6000, text: "Training Classifiers Complete: XGBoost selected with top CV F1 (88.5%)", type: "info" as const },
      { stage: "evaluation", progress: 90, delay: 7500, text: "Evaluation Complete: Precision (89.2%), Recall (87.5%), ROC-AUC (0.941)", type: "success" as const },
      { stage: "deployment", progress: 100, delay: 9000, text: "Deployment Complete: Promoted version v2.2 to Staging Release Tree", type: "success" as const }
    ];

    steps.forEach(step => {
      setTimeout(() => {
        setPipelineStage(step.stage);
        setPipelineProgress(step.progress);
        const time = new Date().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
        addLog(time, step.text, step.type);

        if (step.progress === 100) {
          setTrainingStatus("completed");
          toast.success("MLOps Retraining Pipeline Completed successfully!");
          // Add newly trained model to registry
          setRegistryList(prev => [
            {
              version: "v2.2",
              date: new Date().toISOString().slice(0, 10),
              type: "xgboost",
              accuracy: 0.898,
              dataset: "churn_dataset_v3.csv",
              status: "staging",
              notes: "Pipeline retrained production metrics upgrade."
            },
            ...prev.map(r => r.version === "v2.2" ? { ...r, status: "archived" as const } : r)
          ]);
        }
      }, step.delay);
    });
  };

  const addLog = (time: string, text: string, type: "info" | "success" | "warning" | "error") => {
    setLogs(prev => [...prev, { time, text, type }]);
  };

  const stopTrainingSim = () => {
    setTrainingStatus("idle");
    setPipelineStage("idle");
    setPipelineProgress(0);
    toast.error("Pipeline retraining canceled by administrator.");
  };

  if (isLoading) {
    return <LoadingState message="Connecting to MLOps pipelines..." />;
  }

  if (error) {
    return <ErrorState message={error.message || "Failed to load database nodes for MLOps Center."} onRetry={() => refetch()} />;
  }

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">MLOps Center</h1>
          <p className="text-sm text-muted-foreground">
            Complete model lifecycle controls, dataset evaluations, performance comparisons, and version registries.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground bg-muted/30 px-3 py-1.5 rounded-lg border border-border/40">
          <Cpu className="h-4 w-4 text-primary animate-pulse" /> Production Engine Monitor
        </div>
      </header>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-6">
        <TabsList className="grid grid-cols-5 max-w-2xl bg-muted/60 p-1 no-print">
          <TabsTrigger value="console">Operations Console</TabsTrigger>
          <TabsTrigger value="dataset">Dataset Manager</TabsTrigger>
          <TabsTrigger value="comparison">Model Comparison</TabsTrigger>
          <TabsTrigger value="registry">Model Registry</TabsTrigger>
          <TabsTrigger value="health">Platform Health</TabsTrigger>
        </TabsList>

        <TabsContent value="console" className="outline-none space-y-6">
          {/* Training pipeline visualizer */}
          <TrainingPipeline currentStage={pipelineStage} progress={pipelineProgress} />

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Training Console */}
            <div className="lg:col-span-7">
              <TrainingCenter
                activeModel={activeVersion.type}
                version={activeVersion.version}
                accuracy={activeVersion.accuracy}
                status={trainingStatus}
                duration="4m 32s"
                datasetName={activeVersion.dataset}
                datasetSize={`${rowCount} rows`}
                lastTrained={activeVersion.date}
                onStartTraining={startRetrainingPipeline}
                onStopTraining={stopTrainingSim}
                onUploadClick={handleUploadClick}
              />
            </div>
            
            {/* Live Terminal logs */}
            <div className="lg:col-span-5">
              <TrainingLogs logs={logs} />
            </div>
          </div>
          
          {/* Deployment control */}
          <DeploymentCenter
            prodVersion={activeVersion.version}
            stagingVersion={stagingVersion.version}
            onRollback={() => handleRollback(stagingVersion.version)}
          />
        </TabsContent>

        <TabsContent value="dataset" className="outline-none">
          <DatasetManager
            fileName={activeVersion.dataset}
            rowCount={rowCount}
            colCount={colCount}
            missingCells={missingCells}
            duplicateRows={duplicateRows}
            targetImbalanceRatio={targetImbalanceRatio}
          />
        </TabsContent>

        <TabsContent value="comparison" className="outline-none space-y-6">
          <ModelComparison
            metrics={mlPerformance?.metrics || {}}
            bestModelName={mlPerformance?.best_model || "xgboost"}
          />
          <FeatureImportance featureData={mlFeatures?.features || []} />
        </TabsContent>

        <TabsContent value="registry" className="outline-none">
          <ModelRegistry
            registryList={registryList}
            onActivate={handleActivate}
            onRollback={handleRollback}
          />
        </TabsContent>

        <TabsContent value="health" className="outline-none space-y-6">
          <ModelHealth
            apiStatus="online"
            databaseStatus="online"
            responseTime="12ms"
            successRate="99.8%"
            errorRate="0.2%"
            activeUsers={24}
          />
          <DriftMonitor />
        </TabsContent>
      </Tabs>
    </div>
  );
}
