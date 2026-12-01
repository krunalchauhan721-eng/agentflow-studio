export type NodeKind = "trigger" | "agent" | "condition" | "http" | "notifier";

export type ProviderId = "openai" | "anthropic" | "gemini" | "ollama";

export interface NodeConfig {
  triggerType?: "webhook" | "schedule" | "manual";
  cron?: string;
  webhookPath?: string;
  provider?: ProviderId;
  model?: string;
  systemPrompt?: string;
  temperature?: number;
  expression?: string;
  method?: "GET" | "POST" | "PUT" | "PATCH";
  url?: string;
  channel?: string;
  template?: string;
}

export interface WorkflowNode {
  id: string;
  kind: NodeKind;
  title: string;
  subtitle: string;
  config: NodeConfig;
}

export interface Workflow {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  tags: string[];
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
  nodes: WorkflowNode[];
  samplePayload: Record<string, unknown>;
}

export type StepStatus = "success" | "skipped" | "error";

export interface StepTrace {
  nodeId: string;
  nodeTitle: string;
  kind: NodeKind;
  status: StepStatus;
  startedAt: string;
  durationMs: number;
  mode: "live" | "simulated";
  tokensUsed: number;
  estimatedCostUsd: number;
  input: unknown;
  output: unknown;
  error?: string;
}

export interface WorkflowRun {
  id: string;
  workflowId: string;
  workflowName: string;
  triggeredBy: "manual" | "webhook";
  status: "success" | "failed";
  startedAt: string;
  durationMs: number;
  totalTokens: number;
  totalCostUsd: number;
  steps: StepTrace[];
}
