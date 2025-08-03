export interface PipelineStep {
  id: string;
  name: string;
  status: "pending" | "running" | "completed" | "failed" | "cancelled";
  runtime: number | null;
  resources: {
    cpu: string;
    memory: string;
    gpu?: string;
  };
  artifacts: unknown[]; // Can be refined based on actual artifact structure
  startTime: string | null;
  endTime: string | null;
}

export interface PipelineDependency {
  source: string;
  target: string;
}

export interface Pipeline {
  id: string;
  name: string;
  status: "pending" | "running" | "completed" | "failed" | "cancelled";
  startTime: string | null;
  steps: PipelineStep[];
  dependencies: PipelineDependency[];
}

export type PipelineNodeData = {
  step: PipelineStep;
};
