"use client";

import { useState } from "react";
import { Activity, CheckCircle2, Settings2, SkipForward } from "lucide-react";
import type { ProviderId, WorkflowNode, WorkflowRun } from "@/lib/types";

interface NodeInspectorProps {
  node: WorkflowNode | null;
  latestRun: WorkflowRun | null;
  runs: WorkflowRun[];
  onChangeNode: (updated: WorkflowNode) => void;
  onSelectRun: (run: WorkflowRun) => void;
}

const MODEL_OPTIONS: Record<ProviderId, string[]> = {
  openai: ["gpt-4.1", "gpt-4.1-mini", "o4-mini"],
  anthropic: ["claude-3-7-sonnet", "claude-3-5-haiku"],
  gemini: ["gemini-2.5-pro", "gemini-2.5-flash"],
  ollama: ["llama3.3:70b", "qwen2.5-coder:14b"],
};

export function NodeInspector({
  node,
  latestRun,
  runs,
  onChangeNode,
  onSelectRun,
}: NodeInspectorProps) {
  const [tab, setTab] = useState<"config" | "trace">("config");

  return (
    <aside className="flex h-full flex-col rounded-2xl border border-[#252932] bg-[#121418]">
      <div className="flex border-b border-[#252932] p-1.5">
        <button
          type="button"
          onClick={() => setTab("config")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors ${
            tab === "config"
              ? "bg-[#1A1D23] text-[#F3EEE6]"
              : "text-[#98938B] hover:text-[#F3EEE6]"
          }`}
        >
          <Settings2 className="h-3.5 w-3.5" />
          Step Config
        </button>
        <button
          type="button"
          onClick={() => setTab("trace")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors ${
            tab === "trace"
              ? "bg-[#1A1D23] text-[#F3EEE6]"
              : "text-[#98938B] hover:text-[#F3EEE6]"
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          Run Trace ({runs.length})
        </button>
      </div>

      {tab === "config" ? (
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {!node ? (
            <p className="text-xs text-[#98938B]">Select a node on the canvas to configure it.</p>
          ) : (
            <>
              <div>
                <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98938B]">
                  Step Name
                </label>
                <input
                  value={node.title}
                  onChange={(e) => onChangeNode({ ...node, title: e.target.value })}
                  className="w-full rounded-lg border border-[#252932] bg-[#0E1013] px-3 py-2 text-sm text-[#F3EEE6] focus:border-[#FF8A3D] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98938B]">
                  Subtitle
                </label>
                <input
                  value={node.subtitle}
                  onChange={(e) => onChangeNode({ ...node, subtitle: e.target.value })}
                  className="w-full rounded-lg border border-[#252932] bg-[#0E1013] px-3 py-2 font-mono text-xs text-[#F3EEE6] focus:border-[#FF8A3D] focus:outline-none"
                />
              </div>

              {node.kind === "agent" && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98938B]">
                        Provider
                      </label>
                      <select
                        value={node.config.provider ?? "openai"}
                        onChange={(e) => {
                          const provider = e.target.value as ProviderId;
                          onChangeNode({
                            ...node,
                            config: {
                              ...node.config,
                              provider,
                              model: MODEL_OPTIONS[provider][0],
                            },
                          });
                        }}
                        className="w-full rounded-lg border border-[#252932] bg-[#0E1013] px-2.5 py-2 text-xs text-[#F3EEE6] focus:border-[#FF8A3D] focus:outline-none"
                      >
                        <option value="openai">OpenAI</option>
                        <option value="anthropic">Anthropic</option>
                        <option value="gemini">Google Gemini</option>
                        <option value="ollama">Local Ollama</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98938B]">
                        Model
                      </label>
                      <select
                        value={node.config.model ?? "gpt-4.1-mini"}
                        onChange={(e) =>
                          onChangeNode({
                            ...node,
                            config: { ...node.config, model: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-[#252932] bg-[#0E1013] px-2.5 py-2 text-xs text-[#F3EEE6] focus:border-[#FF8A3D] focus:outline-none"
                      >
                        {(MODEL_OPTIONS[node.config.provider ?? "openai"] ?? []).map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-[#98938B]">
                      <span>Temperature</span>
                      <span className="text-[#FFD45C]">
                        {(node.config.temperature ?? 0.2).toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={node.config.temperature ?? 0.2}
                      onChange={(e) =>
                        onChangeNode({
                          ...node,
                          config: { ...node.config, temperature: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-[#FF8A3D]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98938B]">
                      System Prompt
                    </label>
                    <textarea
                      rows={5}
                      value={node.config.systemPrompt ?? ""}
                      onChange={(e) =>
                        onChangeNode({
                          ...node,
                          config: { ...node.config, systemPrompt: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-[#252932] bg-[#0E1013] p-3 font-mono text-xs leading-relaxed text-[#F3EEE6] focus:border-[#FF8A3D] focus:outline-none"
                    />
                  </div>
                </>
              )}

              {node.kind === "condition" && (
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98938B]">
                    Guard Expression
                  </label>
                  <input
                    value={node.config.expression ?? ""}
                    onChange={(e) =>
                      onChangeNode({
                        ...node,
                        subtitle: e.target.value,
                        config: { ...node.config, expression: e.target.value },
                      })
                    }
                    placeholder="output.riskScore >= 6"
                    className="w-full rounded-lg border border-[#252932] bg-[#0E1013] px-3 py-2 font-mono text-xs text-[#F3EEE6] focus:border-[#FF8A3D] focus:outline-none"
                  />
                  <p className="mt-1.5 text-[11px] text-[#98938B]">
                    Supports ==, !=, &gt;=, &lt;=, &gt;, &lt;, and contains on output.* or payload.*.
                  </p>
                </div>
              )}

              {node.kind === "http" && (
                <>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98938B]">
                      HTTP Method
                    </label>
                    <select
                      value={node.config.method ?? "POST"}
                      onChange={(e) =>
                        onChangeNode({
                          ...node,
                          config: {
                            ...node.config,
                            method: e.target.value as "GET" | "POST" | "PUT" | "PATCH",
                          },
                        })
                      }
                      className="w-full rounded-lg border border-[#252932] bg-[#0E1013] px-3 py-2 text-xs text-[#F3EEE6]"
                    >
                      <option value="POST">POST</option>
                      <option value="PATCH">PATCH</option>
                      <option value="PUT">PUT</option>
                      <option value="GET">GET</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98938B]">
                      Endpoint URL
                    </label>
                    <input
                      value={node.config.url ?? ""}
                      onChange={(e) =>
                        onChangeNode({
                          ...node,
                          config: { ...node.config, url: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-[#252932] bg-[#0E1013] px-3 py-2 font-mono text-xs text-[#F3EEE6]"
                    />
                  </div>
                </>
              )}

              {node.kind === "notifier" && (
                <>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98938B]">
                      Channel
                    </label>
                    <input
                      value={node.config.channel ?? ""}
                      onChange={(e) =>
                        onChangeNode({
                          ...node,
                          config: { ...node.config, channel: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-[#252932] bg-[#0E1013] px-3 py-2 font-mono text-xs text-[#F3EEE6]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98938B]">
                      Message Template
                    </label>
                    <textarea
                      rows={3}
                      value={node.config.template ?? ""}
                      onChange={(e) =>
                        onChangeNode({
                          ...node,
                          config: { ...node.config, template: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-[#252932] bg-[#0E1013] p-3 font-mono text-xs text-[#F3EEE6]"
                    />
                  </div>
                </>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {runs.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {runs.slice(0, 5).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSelectRun(r)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] ${
                    latestRun?.id === r.id
                      ? "border-[#FF8A3D]/60 bg-[#FF8A3D]/15 text-[#FF8A3D]"
                      : "border-[#252932] bg-[#0E1013] text-[#98938B] hover:text-[#F3EEE6]"
                  }`}
                >
                  {r.triggeredBy} · {r.durationMs}ms
                </button>
              ))}
            </div>
          )}

          {!latestRun ? (
            <p className="text-xs text-[#98938B]">
              Run the workflow to inspect step-by-step inputs, outputs, and token telemetry.
            </p>
          ) : (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#252932] bg-[#0E1013] p-2.5 font-mono text-[11px]">
                <div>
                  <div className="text-[#98938B]">LATENCY</div>
                  <div className="font-semibold text-[#F3EEE6]">{latestRun.durationMs}ms</div>
                </div>
                <div>
                  <div className="text-[#98938B]">TOKENS</div>
                  <div className="font-semibold text-[#FFD45C]">{latestRun.totalTokens}</div>
                </div>
                <div>
                  <div className="text-[#98938B]">EST. COST</div>
                  <div className="font-semibold text-[#8FD694]">${latestRun.totalCostUsd}</div>
                </div>
              </div>

              {latestRun.steps.map((step) => (
                <div
                  key={step.nodeId}
                  className="rounded-xl border border-[#252932] bg-[#0E1013] p-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {step.status === "success" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#8FD694]" />
                      ) : (
                        <SkipForward className="h-3.5 w-3.5 text-[#98938B]" />
                      )}
                      <span className="text-xs font-semibold text-[#F3EEE6]">
                        {step.nodeTitle}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#98938B]">
                      {step.durationMs}ms · {step.mode}
                    </span>
                  </div>
                  <pre className="mt-2 max-h-44 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[#15181E] p-2 font-mono text-[11px] text-[#D7D2C9]">
                    {JSON.stringify(step.output, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
