"use client";

import { useMemo, useState } from "react";
import {
  Bell,
  Bot,
  Check,
  Copy,
  GitBranch,
  Globe,
  Play,
  Plus,
  Sparkles,
  Terminal,
  Webhook,
} from "lucide-react";
import type { NodeKind, Workflow, WorkflowNode, WorkflowRun } from "@/lib/types";
import { NodeCanvas } from "./NodeCanvas";
import { NodeInspector } from "./NodeInspector";

interface StudioShellProps {
  initialWorkflows: Workflow[];
  initialRuns: WorkflowRun[];
}

export function StudioShell({ initialWorkflows, initialRuns }: StudioShellProps) {
  const [workflows, setWorkflows] = useState<Workflow[]>(initialWorkflows);
  const [runs, setRuns] = useState<WorkflowRun[]>(initialRuns);
  const [activeWorkflowId, setActiveWorkflowId] = useState<string>(initialWorkflows[0]?.id ?? "");
  const activeWorkflow = useMemo(
    () => workflows.find((w) => w.id === activeWorkflowId) ?? workflows[0] ?? null,
    [workflows, activeWorkflowId]
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    initialWorkflows[0]?.nodes[1]?.id ?? initialWorkflows[0]?.nodes[0]?.id ?? null
  );
  const [payloadText, setPayloadText] = useState<string>(
    JSON.stringify(initialWorkflows[0]?.samplePayload ?? {}, null, 2)
  );
  const [payloadError, setPayloadError] = useState<string | null>(null);
  const [runningNodeIndex, setRunningNodeIndex] = useState<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(
    initialRuns[0]?.id ?? null
  );
  const [copiedCurl, setCopiedCurl] = useState(false);

  const workflowRuns = useMemo(
    () => runs.filter((r) => r.workflowId === activeWorkflow?.id),
    [runs, activeWorkflow]
  );
  const activeRun = useMemo(
    () => workflowRuns.find((r) => r.id === selectedRunId) ?? workflowRuns[0] ?? null,
    [workflowRuns, selectedRunId]
  );

  const stats = useMemo(() => {
    const totalRuns = runs.length;
    const avgLatency = totalRuns
      ? Math.round(runs.reduce((a, r) => a + r.durationMs, 0) / totalRuns)
      : 0;
    const totalTokens = runs.reduce((a, r) => a + r.totalTokens, 0);
    return { totalWorkflows: workflows.length, totalRuns, avgLatency, totalTokens };
  }, [workflows, runs]);

  function switchWorkflow(wf: Workflow) {
    setActiveWorkflowId(wf.id);
    setSelectedNodeId(wf.nodes[1]?.id ?? wf.nodes[0]?.id ?? null);
    setPayloadText(JSON.stringify(wf.samplePayload, null, 2));
    setPayloadError(null);
    const matching = runs.find((r) => r.workflowId === wf.id);
    setSelectedRunId(matching?.id ?? null);
  }

  async function persistWorkflow(updated: Workflow) {
    setWorkflows((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
    await fetch(`/api/workflows/${updated.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    });
  }

  async function createNewWorkflow() {
    const num = workflows.length + 1;
    const newWf: Workflow = {
      id: `wf-custom-${Date.now()}`,
      name: `Custom AI Pipeline #${num}`,
      slug: `custom-pipeline-${num}`,
      description: "Multi-step AI agent pipeline with guardrails and webhook delivery.",
      category: "Custom",
      tags: ["agent", "webhook"],
      enabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      samplePayload: { event: "custom.trigger", repo: "krunal/app", riskScore: 7 },
      nodes: [
        {
          id: `n-${Date.now()}-1`,
          kind: "trigger",
          title: "Webhook Trigger",
          subtitle: "custom.trigger",
          config: { triggerType: "webhook", webhookPath: `/api/webhooks/custom-pipeline-${num}` },
        },
        {
          id: `n-${Date.now()}-2`,
          kind: "agent",
          title: "Reasoning Agent",
          subtitle: "GPT-4.1 Mini · Analyze",
          config: {
            provider: "openai",
            model: "gpt-4.1-mini",
            temperature: 0.2,
            systemPrompt: "Analyze the incoming event and return structured JSON recommendations.",
          },
        },
      ],
    };
    const res = await fetch("/api/workflows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newWf),
    });
    if (res.ok) {
      const data = (await res.json()) as { workflow: Workflow };
      setWorkflows((prev) => [data.workflow, ...prev]);
      switchWorkflow(data.workflow);
    }
  }

  function addNode(kind: Exclude<NodeKind, "trigger">) {
    if (!activeWorkflow) return;
    const id = `node-${Date.now()}`;
    const defaults: Record<Exclude<NodeKind, "trigger">, WorkflowNode> = {
      agent: {
        id,
        kind: "agent",
        title: "LLM Reasoning Step",
        subtitle: "Gemini 2.5 Flash · JSON",
        config: {
          provider: "gemini",
          model: "gemini-2.5-flash",
          temperature: 0.2,
          systemPrompt: "Extract key entities and classify next action as JSON.",
        },
      },
      condition: {
        id,
        kind: "condition",
        title: "Condition Gate",
        subtitle: "output.confidence >= 0.8",
        config: { expression: "output.confidence >= 0.8" },
      },
      http: {
        id,
        kind: "http",
        title: "HTTP Action",
        subtitle: "POST /webhook/sink",
        config: { method: "POST", url: "https://api.example.dev/hooks/agent" },
      },
      notifier: {
        id,
        kind: "notifier",
        title: "Channel Notification",
        subtitle: "Slack · #ai-ops",
        config: { channel: "#ai-ops", template: "Pipeline completed: {{summary}}" },
      },
    };
    const updated: Workflow = {
      ...activeWorkflow,
      nodes: [...activeWorkflow.nodes, defaults[kind]],
    };
    void persistWorkflow(updated);
    setSelectedNodeId(id);
  }

  function moveNode(index: number, dir: -1 | 1) {
    if (!activeWorkflow) return;
    const nextIdx = index + dir;
    if (nextIdx < 1 || nextIdx >= activeWorkflow.nodes.length) return;
    const copy = [...activeWorkflow.nodes];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, item);
    void persistWorkflow({ ...activeWorkflow, nodes: copy });
  }

  function removeNode(id: string) {
    if (!activeWorkflow) return;
    const filtered = activeWorkflow.nodes.filter((n) => n.id !== id);
    void persistWorkflow({ ...activeWorkflow, nodes: filtered });
    if (selectedNodeId === id) {
      setSelectedNodeId(filtered[0]?.id ?? null);
    }
  }

  async function executePipeline(mode: "manual" | "webhook") {
    if (!activeWorkflow || isRunning) return;
    let parsedPayload: Record<string, unknown>;
    try {
      parsedPayload = JSON.parse(payloadText) as Record<string, unknown>;
      setPayloadError(null);
    } catch {
      setPayloadError("Payload must be valid JSON.");
      return;
    }

    setIsRunning(true);
    for (let i = 0; i < activeWorkflow.nodes.length; i++) {
      setRunningNodeIndex(i);
      await new Promise((r) => setTimeout(r, 170));
    }

    const endpoint =
      mode === "webhook"
        ? `/api/webhooks/${activeWorkflow.slug}`
        : `/api/workflows/${activeWorkflow.id}/run`;
    const body = mode === "webhook" ? parsedPayload : { payload: parsedPayload };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (res.ok) {
      const data = (await res.json()) as { run: WorkflowRun };
      setRuns((prev) => [data.run, ...prev]);
      setSelectedRunId(data.run.id);
    }
    setRunningNodeIndex(null);
    setIsRunning(false);
  }

  const curlSnippet = activeWorkflow
    ? `curl -X POST http://localhost:3000/api/webhooks/${activeWorkflow.slug} \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(activeWorkflow.samplePayload)}'`
    : "";

  const selectedNode =
    activeWorkflow?.nodes.find((n) => n.id === selectedNodeId) ?? null;

  return (
    <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col gap-5 px-4 py-5 sm:px-6">
      {/* Top Studio Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#252932] bg-[#121418] px-5 py-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF8A3D] text-[#0B0C0E] shadow-[0_0_24px_rgba(255,138,61,0.35)]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-[#F3EEE6]">
                AgentFlow Studio
              </h1>
              <span className="rounded-full border border-[#FF8A3D]/40 bg-[#FF8A3D]/10 px-2 py-0.5 font-mono text-[10px] text-[#FF8A3D]">
                v1.0
              </span>
            </div>
            <p className="font-mono text-xs text-[#98938B]">
              Visual AI Agent &amp; Webhook Automation Runner
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <div className="hidden items-center gap-5 border-r border-[#252932] pr-5 font-mono text-xs md:flex">
            <div>
              <span className="text-[#98938B]">FLOWS </span>
              <span className="font-semibold text-[#F3EEE6]">{stats.totalWorkflows}</span>
            </div>
            <div>
              <span className="text-[#98938B]">RUNS </span>
              <span className="font-semibold text-[#8FD694]">{stats.totalRuns}</span>
            </div>
            <div>
              <span className="text-[#98938B]">AVG </span>
              <span className="font-semibold text-[#FFD45C]">{stats.avgLatency}ms</span>
            </div>
            <div>
              <span className="text-[#98938B]">TOKENS </span>
              <span className="font-semibold text-[#FF9EB1]">{stats.totalTokens}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void createNewWorkflow()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#252932] bg-[#1A1D23] px-3.5 py-2 text-xs font-semibold text-[#F3EEE6] transition-colors hover:border-[#383E4B]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Flow
          </button>

          <button
            type="button"
            disabled={isRunning || !activeWorkflow}
            onClick={() => void executePipeline("manual")}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A3D] px-4 py-2 text-xs font-bold text-[#0B0C0E] transition-transform hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {isRunning ? "Running Pipeline..." : "Run Pipeline"}
          </button>
        </div>
      </header>

      {/* Main 3-Column Studio Workspace */}
      <div className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Sidebar: Workflows & Node Palette */}
        <aside className="flex flex-col gap-4 lg:col-span-3">
          <div className="rounded-2xl border border-[#252932] bg-[#121418] p-3.5">
            <div className="mb-2.5 flex items-center justify-between px-1">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#98938B]">
                Pipelines
              </span>
              <span className="font-mono text-[11px] text-[#98938B]">
                {workflows.length} active
              </span>
            </div>
            <div className="space-y-2">
              {workflows.map((wf) => {
                const isActive = wf.id === activeWorkflow?.id;
                return (
                  <button
                    key={wf.id}
                    type="button"
                    onClick={() => switchWorkflow(wf)}
                    className={`w-full rounded-xl border p-3 text-left transition-all ${
                      isActive
                        ? "border-[#FF8A3D]/60 bg-[#1A1D23]"
                        : "border-[#252932] bg-[#0E1013] hover:border-[#343A46]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-[#F3EEE6]">
                        {wf.name}
                      </span>
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#8FD694]" />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-[#98938B]">
                      <span>{wf.category}</span>
                      <span>{wf.nodes.length} steps</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-[#252932] bg-[#121418] p-3.5">
            <div className="mb-2.5 px-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#98938B]">
              Add Step to Canvas
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => addNode("agent")}
                className="flex items-center gap-2 rounded-xl border border-[#252932] bg-[#0E1013] px-3 py-2.5 text-xs font-medium text-[#FFD45C] hover:border-[#FFD45C]/50"
              >
                <Bot className="h-3.5 w-3.5" />
                LLM Agent
              </button>
              <button
                type="button"
                onClick={() => addNode("condition")}
                className="flex items-center gap-2 rounded-xl border border-[#252932] bg-[#0E1013] px-3 py-2.5 text-xs font-medium text-[#FF9EB1] hover:border-[#FF9EB1]/50"
              >
                <GitBranch className="h-3.5 w-3.5" />
                Gate
              </button>
              <button
                type="button"
                onClick={() => addNode("http")}
                className="flex items-center gap-2 rounded-xl border border-[#252932] bg-[#0E1013] px-3 py-2.5 text-xs font-medium text-[#8FD694] hover:border-[#8FD694]/50"
              >
                <Globe className="h-3.5 w-3.5" />
                HTTP API
              </button>
              <button
                type="button"
                onClick={() => addNode("notifier")}
                className="flex items-center gap-2 rounded-xl border border-[#252932] bg-[#0E1013] px-3 py-2.5 text-xs font-medium text-[#F3EEE6] hover:border-[#F3EEE6]/40"
              >
                <Bell className="h-3.5 w-3.5" />
                Notifier
              </button>
            </div>
          </div>
        </aside>

        {/* Center Canvas + Webhook Payload Tester */}
        <main className="flex flex-col gap-4 lg:col-span-5">
          {activeWorkflow && (
            <>
              <div className="rounded-2xl border border-[#252932] bg-[#121418] px-4 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#F3EEE6]">{activeWorkflow.name}</h2>
                  <span className="rounded-full bg-[#1A1D23] px-2.5 py-0.5 font-mono text-[11px] text-[#8FD694]">
                    POST /api/webhooks/{activeWorkflow.slug}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#98938B]">
                  {activeWorkflow.description}
                </p>
              </div>

              <NodeCanvas
                nodes={activeWorkflow.nodes}
                selectedNodeId={selectedNodeId}
                runningNodeIndex={runningNodeIndex}
                latestSteps={activeRun?.steps ?? []}
                onSelect={setSelectedNodeId}
                onMove={moveNode}
                onRemove={removeNode}
              />

              {/* Webhook Payload Tester */}
              <section className="rounded-2xl border border-[#252932] bg-[#121418] p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Webhook className="h-4 w-4 text-[#FF8A3D]" />
                    <span className="font-mono text-xs font-semibold text-[#F3EEE6]">
                      Webhook Payload Simulator
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(curlSnippet);
                        setCopiedCurl(true);
                        setTimeout(() => setCopiedCurl(false), 1800);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#252932] bg-[#1A1D23] px-2.5 py-1 font-mono text-[11px] text-[#98938B] hover:text-[#F3EEE6]"
                    >
                      {copiedCurl ? (
                        <>
                          <Check className="h-3 w-3 text-[#8FD694]" />
                          Copied curl
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy curl
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => void executePipeline("webhook")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD45C] px-3 py-1 font-mono text-[11px] font-bold text-[#0B0C0E] hover:brightness-105 disabled:opacity-60"
                    >
                      <Terminal className="h-3 w-3" />
                      Fire Webhook
                    </button>
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={payloadText}
                  onChange={(e) => setPayloadText(e.target.value)}
                  className="w-full rounded-xl border border-[#252932] bg-[#0E1013] p-3 font-mono text-xs text-[#F3EEE6] focus:border-[#FF8A3D] focus:outline-none"
                />
                {payloadError && (
                  <p className="mt-1.5 font-mono text-xs text-[#FF9EB1]">{payloadError}</p>
                )}
              </section>
            </>
          )}
        </main>

        {/* Right Inspector & Run Trace */}
        <div className="lg:col-span-4">
          <NodeInspector
            node={selectedNode}
            latestRun={activeRun}
            runs={workflowRuns}
            onChangeNode={(updatedNode) => {
              if (!activeWorkflow) return;
              const updatedNodes = activeWorkflow.nodes.map((n) =>
                n.id === updatedNode.id ? updatedNode : n
              );
              void persistWorkflow({ ...activeWorkflow, nodes: updatedNodes });
            }}
            onSelectRun={(run) => setSelectedRunId(run.id)}
          />
        </div>
      </div>
    </div>
  );
}
