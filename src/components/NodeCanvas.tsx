"use client";

import {
  ArrowDown,
  ArrowUp,
  Bell,
  Bot,
  CheckCircle2,
  GitBranch,
  Globe,
  Loader2,
  SkipForward,
  Trash2,
  Zap,
} from "lucide-react";
import type { NodeKind, StepTrace, WorkflowNode } from "@/lib/types";

interface NodeCanvasProps {
  nodes: WorkflowNode[];
  selectedNodeId: string | null;
  runningNodeIndex: number | null;
  latestSteps: StepTrace[];
  onSelect: (id: string) => void;
  onMove: (index: number, dir: -1 | 1) => void;
  onRemove: (id: string) => void;
}

const KIND_META: Record<
  NodeKind,
  { label: string; badgeBg: string; borderColor: string; iconColor: string }
> = {
  trigger: {
    label: "TRIGGER",
    badgeBg: "bg-[#FF8A3D]/15 text-[#FF8A3D]",
    borderColor: "border-[#FF8A3D]/40",
    iconColor: "text-[#FF8A3D]",
  },
  agent: {
    label: "LLM AGENT",
    badgeBg: "bg-[#FFD45C]/15 text-[#FFD45C]",
    borderColor: "border-[#FFD45C]/40",
    iconColor: "text-[#FFD45C]",
  },
  condition: {
    label: "GATE",
    badgeBg: "bg-[#FF9EB1]/15 text-[#FF9EB1]",
    borderColor: "border-[#FF9EB1]/40",
    iconColor: "text-[#FF9EB1]",
  },
  http: {
    label: "HTTP API",
    badgeBg: "bg-[#8FD694]/15 text-[#8FD694]",
    borderColor: "border-[#8FD694]/40",
    iconColor: "text-[#8FD694]",
  },
  notifier: {
    label: "NOTIFIER",
    badgeBg: "bg-[#F3EEE6]/10 text-[#F3EEE6]",
    borderColor: "border-[#3A3F4B]",
    iconColor: "text-[#F3EEE6]",
  },
};

function KindIcon({ kind, className }: { kind: NodeKind; className: string }) {
  switch (kind) {
    case "trigger":
      return <Zap className={`h-4 w-4 ${className}`} />;
    case "agent":
      return <Bot className={`h-4 w-4 ${className}`} />;
    case "condition":
      return <GitBranch className={`h-4 w-4 ${className}`} />;
    case "http":
      return <Globe className={`h-4 w-4 ${className}`} />;
    case "notifier":
      return <Bell className={`h-4 w-4 ${className}`} />;
  }
}

export function NodeCanvas({
  nodes,
  selectedNodeId,
  runningNodeIndex,
  latestSteps,
  onSelect,
  onMove,
  onRemove,
}: NodeCanvasProps) {
  return (
    <div className="canvas-grid relative flex flex-col items-center rounded-2xl border border-[#252932] bg-[#0E1013] px-4 py-8">
      {nodes.map((node, idx) => {
        const meta = KIND_META[node.kind];
        const isSelected = node.id === selectedNodeId;
        const isRunning = runningNodeIndex === idx;
        const step = latestSteps.find((s) => s.nodeId === node.id);

        return (
          <div key={node.id} className="flex w-full max-w-[460px] flex-col items-center">
            <div
              role="button"
              tabIndex={0}
              onClick={() => onSelect(node.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") onSelect(node.id);
              }}
              className={`group relative w-full cursor-pointer rounded-xl border bg-[#14171C] p-4 transition-all ${
                isSelected
                  ? `${meta.borderColor} ring-1 ring-[#FF8A3D]/40 shadow-[0_0_24px_rgba(255,138,61,0.08)]`
                  : "border-[#252932] hover:border-[#383E4B]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#252932] bg-[#1A1D23]">
                    <KindIcon kind={node.kind} className={meta.iconColor} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${meta.badgeBg}`}
                      >
                        {meta.label}
                      </span>
                      {node.kind === "agent" && node.config.model && (
                        <span className="font-mono text-[11px] text-[#98938B]">
                          {node.config.model}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#F3EEE6]">{node.title}</h3>
                    <p className="mt-0.5 font-mono text-xs text-[#98938B]">{node.subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {isRunning ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFD45C]/15 px-2 py-0.5 font-mono text-[10px] text-[#FFD45C]">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      RUN
                    </span>
                  ) : step?.status === "success" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#8FD694]/15 px-2 py-0.5 font-mono text-[10px] text-[#8FD694]">
                      <CheckCircle2 className="h-3 w-3" />
                      {step.durationMs}ms
                    </span>
                  ) : step?.status === "skipped" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#98938B]/15 px-2 py-0.5 font-mono text-[10px] text-[#98938B]">
                      <SkipForward className="h-3 w-3" />
                      SKIP
                    </span>
                  ) : null}

                  <div className="ml-1 flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    {idx > 1 && (
                      <button
                        type="button"
                        aria-label="Move step up"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMove(idx, -1);
                        }}
                        className="rounded p-1 text-[#98938B] hover:bg-[#1E222A] hover:text-[#F3EEE6]"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {idx > 0 && idx < nodes.length - 1 && (
                      <button
                        type="button"
                        aria-label="Move step down"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMove(idx, 1);
                        }}
                        className="rounded p-1 text-[#98938B] hover:bg-[#1E222A] hover:text-[#F3EEE6]"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {node.kind !== "trigger" && (
                      <button
                        type="button"
                        aria-label="Delete step"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemove(node.id);
                        }}
                        className="rounded p-1 text-[#98938B] hover:bg-[#FF9EB1]/15 hover:text-[#FF9EB1]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {idx < nodes.length - 1 && (
              <div className="flex flex-col items-center py-1">
                <div
                  className={`h-6 w-px ${
                    runningNodeIndex !== null && runningNodeIndex >= idx
                      ? "bg-[#FF8A3D] flow-connector-active"
                      : "bg-[#2C313C]"
                  }`}
                />
                <div
                  className={`h-1.5 w-1.5 rounded-full ${
                    runningNodeIndex !== null && runningNodeIndex >= idx
                      ? "bg-[#FF8A3D]"
                      : "bg-[#3A404D]"
                  }`}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
