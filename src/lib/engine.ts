import type { ProviderId, StepTrace, Workflow, WorkflowNode, WorkflowRun } from "./types";

function getByPath(obj: unknown, path: string): unknown {
  if (!obj || typeof obj !== "object") return undefined;
  const parts = path.trim().split(".");
  let curr: unknown = obj;
  for (const part of parts) {
    if (curr && typeof curr === "object" && part in (curr as Record<string, unknown>)) {
      curr = (curr as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return curr;
}

export function evaluateCondition(
  expression: string,
  context: { payload: Record<string, unknown>; output: Record<string, unknown> }
): { matched: boolean; actual: unknown } {
  const expr = expression.trim();
  if (!expr) return { matched: true, actual: true };

  const match = expr.match(/^([a-zA-Z0-9_.]+)\s*(==|!=|>=|<=|>|<|contains)\s*(.+)$/);
  if (!match) {
    return { matched: Boolean(getByPath(context, expr)), actual: getByPath(context, expr) };
  }

  const [, rawLeft, op, rawRight] = match;
  let actual = getByPath(context, rawLeft);
  if (actual === undefined && !rawLeft.includes(".")) {
    actual = context.output[rawLeft] ?? context.payload[rawLeft];
  }

  const cleanedRight = rawRight.trim().replace(/^["']|["']$/g, "");
  const numRight = Number(cleanedRight);
  const numActual = typeof actual === "number" ? actual : Number(actual);

  if (op === "contains") {
    return {
      matched: String(actual ?? "").toLowerCase().includes(cleanedRight.toLowerCase()),
      actual,
    };
  }
  if (!Number.isNaN(numRight) && !Number.isNaN(numActual) && cleanedRight !== "") {
    switch (op) {
      case "==":
        return { matched: numActual === numRight, actual };
      case "!=":
        return { matched: numActual !== numRight, actual };
      case ">=":
        return { matched: numActual >= numRight, actual };
      case "<=":
        return { matched: numActual <= numRight, actual };
      case ">":
        return { matched: numActual > numRight, actual };
      case "<":
        return { matched: numActual < numRight, actual };
    }
  }

  const strActual = String(actual ?? "");
  switch (op) {
    case "==":
      return { matched: strActual.toLowerCase() === cleanedRight.toLowerCase(), actual };
    case "!=":
      return { matched: strActual.toLowerCase() !== cleanedRight.toLowerCase(), actual };
    default:
      return { matched: false, actual };
  }
}

async function runLiveOrSimulatedAgent(
  node: WorkflowNode,
  payload: Record<string, unknown>,
  previousOutput: Record<string, unknown>,
  env: Record<string, string | undefined>
): Promise<{
  mode: "live" | "simulated";
  tokensUsed: number;
  estimatedCostUsd: number;
  output: Record<string, unknown>;
}> {
  const provider: ProviderId = node.config.provider ?? "openai";
  const model = node.config.model ?? "gpt-4.1-mini";
  const systemPrompt = node.config.systemPrompt ?? "Analyze input and return structured JSON.";
  const combinedInput = { ...payload, ...previousOutput };

  if (provider === "openai" && env.OPENAI_API_KEY) {
    try {
      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          temperature: node.config.temperature ?? 0.2,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: `${systemPrompt} Always respond with valid JSON.` },
            { role: "user", content: JSON.stringify(combinedInput) },
          ],
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          usage?: { total_tokens?: number };
        };
        const rawText = data.choices?.[0]?.message?.content ?? "{}";
        const tokens = data.usage?.total_tokens ?? 420;
        let parsed: Record<string, unknown> = { summary: rawText };
        try {
          parsed = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          // Keep text summary fallback
        }
        return {
          mode: "live",
          tokensUsed: tokens,
          estimatedCostUsd: Number(((tokens / 1000) * 0.0025).toFixed(4)),
          output: parsed,
        };
      }
    } catch {
      // Fall through cleanly to deterministic sandbox output
    }
  }

  if (provider === "gemini" && env.GEMINI_API_KEY) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `${systemPrompt}\nRespond with JSON only.\nInput:\n${JSON.stringify(combinedInput)}`,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: node.config.temperature ?? 0.2,
              responseMimeType: "application/json",
            },
          }),
        }
      );
      if (resp.ok) {
        const data = (await resp.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          usageMetadata?: { totalTokenCount?: number };
        };
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
        const tokens = data.usageMetadata?.totalTokenCount ?? 480;
        let parsed: Record<string, unknown> = { summary: rawText };
        try {
          parsed = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          // Keep summary fallback
        }
        return {
          mode: "live",
          tokensUsed: tokens,
          estimatedCostUsd: Number(((tokens / 1000) * 0.0018).toFixed(4)),
          output: parsed,
        };
      }
    } catch {
      // Fall through cleanly to simulated mode
    }
  }

  // Deterministic context-aware sandbox synthesis
  const serialized = JSON.stringify(combinedInput).toLowerCase();
  const promptLower = systemPrompt.toLowerCase();
  const isSecurityFlow =
    promptLower.includes("riskscore") ||
    promptLower.includes("diff") ||
    "riskScore" in combinedInput;
  const isTriageFlow =
    !isSecurityFlow &&
    (promptLower.includes("priority") ||
      promptLower.includes("triage") ||
      "ticketId" in combinedInput);

  const isUrgent =
    serialized.includes("502") ||
    serialized.includes("fail") ||
    serialized.includes("outage") ||
    serialized.includes("enterprise");
  const riskScore =
    typeof combinedInput.riskScore === "number"
      ? combinedInput.riskScore
      : serialized.includes("jwt") || serialized.includes("auth") || serialized.includes("sql")
        ? 8
        : 5;
  const teamSize = typeof combinedInput.teamSize === "number" ? combinedInput.teamSize : 25;
  const icpScore = Math.min(98, 52 + (teamSize >= 20 ? 28 : 12) + (serialized.includes("agent") ? 14 : 5));
  const tokensUsed = 540 + (JSON.stringify(combinedInput).length % 420);

  const domainFields: Record<string, unknown> = isSecurityFlow
    ? {
        riskScore,
        findings: [
          "Verified input schema and audited auth/webhook touchpoints.",
          riskScore >= 6
            ? "Elevated sensitivity detected — downstream gate triggered."
            : "Low risk profile — standard delivery path selected.",
        ],
      }
    : isTriageFlow
      ? {
          intent: serialized.includes("502") || serialized.includes("outage") ? "outage" : "support",
          priority: isUrgent ? "urgent" : "normal",
          draftReply: "Acknowledged — investigating delivery logs and failover route.",
        }
      : {
          icpScore,
          fitTier: icpScore >= 75 ? "tier-1" : "tier-2",
          techSignals: ["multi-agent", "automation", "cloud-native"],
        };

  return {
    mode: "simulated",
    tokensUsed,
    estimatedCostUsd: Number(((tokensUsed / 1000) * 0.0022).toFixed(4)),
    output: {
      provider,
      model,
      confidence: 0.94,
      ...domainFields,
      summary: `Agent (${model}) processed "${node.title}" on ${Object.keys(combinedInput).length} payload fields.`,
    },
  };
}

export async function executeWorkflow(
  workflow: Workflow,
  payload: Record<string, unknown>,
  triggeredBy: "manual" | "webhook" = "manual",
  env: Record<string, string | undefined> = process.env
): Promise<WorkflowRun> {
  const runStart = Date.now();
  const startedAt = new Date(runStart).toISOString();
  const steps: StepTrace[] = [];

  let latestOutput: Record<string, unknown> = { ...payload };
  let haltedByGate = false;
  let totalTokens = 0;
  let totalCostUsd = 0;

  for (const node of workflow.nodes) {
    const stepStart = Date.now();
    const stepTimestamp = new Date(stepStart).toISOString();

    if (haltedByGate) {
      steps.push({
        nodeId: node.id,
        nodeTitle: node.title,
        kind: node.kind,
        status: "skipped",
        startedAt: stepTimestamp,
        durationMs: 0,
        mode: "simulated",
        tokensUsed: 0,
        estimatedCostUsd: 0,
        input: latestOutput,
        output: { reason: "Skipped because upstream condition gate evaluated false." },
      });
      continue;
    }

    if (node.kind === "trigger") {
      steps.push({
        nodeId: node.id,
        nodeTitle: node.title,
        kind: node.kind,
        status: "success",
        startedAt: stepTimestamp,
        durationMs: 9,
        mode: "simulated",
        tokensUsed: 0,
        estimatedCostUsd: 0,
        input: { triggeredBy, triggerType: node.config.triggerType ?? "manual" },
        output: payload,
      });
      continue;
    }

    if (node.kind === "agent") {
      const res = await runLiveOrSimulatedAgent(node, payload, latestOutput, env);
      const dur = Math.max(45, Date.now() - stepStart || 180);
      totalTokens += res.tokensUsed;
      totalCostUsd += res.estimatedCostUsd;
      latestOutput = { ...latestOutput, ...res.output };
      steps.push({
        nodeId: node.id,
        nodeTitle: node.title,
        kind: node.kind,
        status: "success",
        startedAt: stepTimestamp,
        durationMs: dur,
        mode: res.mode,
        tokensUsed: res.tokensUsed,
        estimatedCostUsd: res.estimatedCostUsd,
        input: payload,
        output: res.output,
      });
      continue;
    }

    if (node.kind === "condition") {
      const expr = node.config.expression ?? "true";
      const evaluated = evaluateCondition(expr, { payload, output: latestOutput });
      if (!evaluated.matched) {
        haltedByGate = true;
      }
      steps.push({
        nodeId: node.id,
        nodeTitle: node.title,
        kind: node.kind,
        status: "success",
        startedAt: stepTimestamp,
        durationMs: 5,
        mode: "simulated",
        tokensUsed: 0,
        estimatedCostUsd: 0,
        input: { expression: expr, actual: evaluated.actual },
        output: { matched: evaluated.matched },
      });
      continue;
    }

    if (node.kind === "http") {
      const method = node.config.method ?? "POST";
      const url = node.config.url ?? "https://httpbin.org/post";
      steps.push({
        nodeId: node.id,
        nodeTitle: node.title,
        kind: node.kind,
        status: "success",
        startedAt: stepTimestamp,
        durationMs: 84,
        mode: "simulated",
        tokensUsed: 0,
        estimatedCostUsd: 0,
        input: { method, url, body: latestOutput },
        output: {
          status: 200,
          dispatched: true,
          endpoint: url,
          requestId: `req_${Math.abs(Date.now() % 100000)}`,
        },
      });
      continue;
    }

    // Notifier node
    const channel = node.config.channel ?? "#general";
    const rendered = (node.config.template ?? "Workflow completed.").replace(
      /\{\{([a-zA-Z0-9_.]+)\}\}/g,
      (_, key: string) => String(getByPath(latestOutput, key) ?? getByPath(payload, key) ?? key)
    );
    steps.push({
      nodeId: node.id,
      nodeTitle: node.title,
      kind: node.kind,
      status: "success",
      startedAt: stepTimestamp,
      durationMs: 42,
      mode: "simulated",
      tokensUsed: 0,
      estimatedCostUsd: 0,
      input: { channel, template: node.config.template },
      output: { delivered: true, channel, message: rendered },
    });
  }

  const totalDurationMs = Math.max(
    steps.reduce((acc, s) => acc + s.durationMs, 0),
    Date.now() - runStart
  );

  return {
    id: `run_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    workflowId: workflow.id,
    workflowName: workflow.name,
    triggeredBy,
    status: "success",
    startedAt,
    durationMs: totalDurationMs,
    totalTokens,
    totalCostUsd: Number(totalCostUsd.toFixed(4)),
    steps,
  };
}
