import type { Workflow, WorkflowRun } from "./types";

const NOW = "2026-12-01T09:00:00.000Z";

export const STARTER_WORKFLOWS: Workflow[] = [
  {
    id: "wf-pr-reviewer",
    name: "GitHub PR Security & Diff Reviewer",
    slug: "github-pr-reviewer",
    description:
      "Audits incoming pull requests for auth regressions, SQL injection patterns, and performance bottlenecks before posting structured review feedback.",
    category: "DevTools & CI",
    tags: ["github", "security", "gemini", "webhook"],
    enabled: true,
    createdAt: NOW,
    updatedAt: NOW,
    samplePayload: {
      repo: "krunalchauhan721-eng/api-core",
      prNumber: 142,
      author: "krunal",
      filesChanged: 7,
      diffSummary: "Updated JWT middleware and added batch webhook dispatcher",
      riskScore: 8,
    },
    nodes: [
      {
        id: "n-1",
        kind: "trigger",
        title: "PR Webhook Trigger",
        subtitle: "pull_request.opened",
        config: {
          triggerType: "webhook",
          webhookPath: "/api/webhooks/github-pr-reviewer",
        },
      },
      {
        id: "n-2",
        kind: "agent",
        title: "Security Diff Analyzer",
        subtitle: "Gemini 2.5 Pro · Audit",
        config: {
          provider: "gemini",
          model: "gemini-2.5-pro",
          temperature: 0.2,
          systemPrompt:
            "Inspect the PR diff summary for auth bypasses, unvalidated inputs, N+1 queries, and missing tests. Return JSON with riskScore (1-10), findings[], and summary.",
        },
      },
      {
        id: "n-3",
        kind: "condition",
        title: "High-Risk Gate",
        subtitle: "output.riskScore >= 6",
        config: {
          expression: "output.riskScore >= 6",
        },
      },
      {
        id: "n-4",
        kind: "http",
        title: "Post GitHub Review",
        subtitle: "POST /repos/reviews",
        config: {
          method: "POST",
          url: "https://api.github.com/repos/krunalchauhan721-eng/api-core/pulls/142/reviews",
        },
      },
      {
        id: "n-5",
        kind: "notifier",
        title: "Alert #eng-security",
        subtitle: "Slack · Security Feed",
        config: {
          channel: "#eng-security",
          template: "PR #{{prNumber}} flagged with risk {{riskScore}}/10 — review posted.",
        },
      },
    ],
  },
  {
    id: "wf-ticket-triage",
    name: "AI Support Ticket Triage & Router",
    slug: "ai-ticket-triage",
    description:
      "Classifies customer support tickets by intent, urgency, and sentiment, enriches CRM records, and escalates urgent billing or outage reports.",
    category: "Customer Ops",
    tags: ["triage", "anthropic", "crm", "automation"],
    enabled: true,
    createdAt: NOW,
    updatedAt: NOW,
    samplePayload: {
      ticketId: "SUP-4821",
      customerTier: "enterprise",
      subject: "Production webhook deliveries failing with 502 after region failover",
      message: "Our checkout pipeline stopped receiving order.paid events 10 minutes ago.",
    },
    nodes: [
      {
        id: "t-1",
        kind: "trigger",
        title: "Ticket Created",
        subtitle: "support.ticket.created",
        config: {
          triggerType: "webhook",
          webhookPath: "/api/webhooks/ai-ticket-triage",
        },
      },
      {
        id: "t-2",
        kind: "agent",
        title: "Intent & Urgency Classifier",
        subtitle: "Claude 3.7 Sonnet · JSON",
        config: {
          provider: "anthropic",
          model: "claude-3-7-sonnet",
          temperature: 0.1,
          systemPrompt:
            "Classify ticket intent (outage, billing, feature, howto), priority (urgent, high, normal), and drafted first-response reply.",
        },
      },
      {
        id: "t-3",
        kind: "condition",
        title: "Urgent Escalation Check",
        subtitle: "output.priority == urgent",
        config: {
          expression: "output.priority == urgent",
        },
      },
      {
        id: "t-4",
        kind: "http",
        title: "Enrich CRM Ticket",
        subtitle: "PATCH /v1/tickets",
        config: {
          method: "PATCH",
          url: "https://crm.internal.example/v1/tickets/SUP-4821",
        },
      },
      {
        id: "t-5",
        kind: "notifier",
        title: "Page On-Call Engineer",
        subtitle: "Slack · #incident-triage",
        config: {
          channel: "#incident-triage",
          template: "Enterprise ticket {{ticketId}} escalated as URGENT.",
        },
      },
    ],
  },
  {
    id: "wf-lead-research",
    name: "Lead Enrichment & Outreach Agent",
    slug: "lead-research-agent",
    description:
      "Researches inbound B2B signups, scores Ideal Customer Profile fit, and drafts tailored technical onboarding sequences automatically.",
    category: "Growth & Agents",
    tags: ["openai", "enrichment", "outreach"],
    enabled: true,
    createdAt: NOW,
    updatedAt: NOW,
    samplePayload: {
      company: "Acme Cloud Labs",
      domain: "acmecloud.dev",
      role: "VP of Engineering",
      teamSize: 48,
      useCase: "Automating multi-agent QA across microservices",
    },
    nodes: [
      {
        id: "l-1",
        kind: "trigger",
        title: "Inbound Signup Trigger",
        subtitle: "lead.submitted",
        config: {
          triggerType: "manual",
          webhookPath: "/api/webhooks/lead-research-agent",
        },
      },
      {
        id: "l-2",
        kind: "agent",
        title: "ICP Research Agent",
        subtitle: "GPT-4.1 Mini · Scoring",
        config: {
          provider: "openai",
          model: "gpt-4.1-mini",
          temperature: 0.4,
          systemPrompt:
            "Evaluate company profile and engineering use case. Output icpScore (0-100), techSignals[], and personalized outreach draft.",
        },
      },
      {
        id: "l-3",
        kind: "condition",
        title: "Qualified ICP Threshold",
        subtitle: "output.icpScore >= 75",
        config: {
          expression: "output.icpScore >= 75",
        },
      },
      {
        id: "l-4",
        kind: "notifier",
        title: "Notify Sales & Founders",
        subtitle: "Discord · #qualified-leads",
        config: {
          channel: "#qualified-leads",
          template: "Qualified lead {{company}} scored {{icpScore}}/100.",
        },
      },
    ],
  },
];

export const SEED_RUNS: WorkflowRun[] = [
  {
    id: "run-seed-01",
    workflowId: "wf-pr-reviewer",
    workflowName: "GitHub PR Security & Diff Reviewer",
    triggeredBy: "webhook",
    status: "success",
    startedAt: "2026-12-01T08:42:10.000Z",
    durationMs: 642,
    totalTokens: 1184,
    totalCostUsd: 0.0029,
    steps: [
      {
        nodeId: "n-1",
        nodeTitle: "PR Webhook Trigger",
        kind: "trigger",
        status: "success",
        startedAt: "2026-12-01T08:42:10.000Z",
        durationMs: 12,
        mode: "simulated",
        tokensUsed: 0,
        estimatedCostUsd: 0,
        input: { event: "pull_request.opened" },
        output: { prNumber: 141, riskScore: 8 },
      },
      {
        nodeId: "n-2",
        nodeTitle: "Security Diff Analyzer",
        kind: "agent",
        status: "success",
        startedAt: "2026-12-01T08:42:10.012Z",
        durationMs: 410,
        mode: "simulated",
        tokensUsed: 1184,
        estimatedCostUsd: 0.0029,
        input: { prNumber: 141 },
        output: { riskScore: 8, summary: "Verify HMAC signature timing-safe comparison in webhook handler." },
      },
      {
        nodeId: "n-3",
        nodeTitle: "High-Risk Gate",
        kind: "condition",
        status: "success",
        startedAt: "2026-12-01T08:42:10.422Z",
        durationMs: 6,
        mode: "simulated",
        tokensUsed: 0,
        estimatedCostUsd: 0,
        input: { expression: "output.riskScore >= 6", actual: 8 },
        output: { matched: true },
      },
      {
        nodeId: "n-4",
        nodeTitle: "Post GitHub Review",
        kind: "http",
        status: "success",
        startedAt: "2026-12-01T08:42:10.428Z",
        durationMs: 148,
        mode: "simulated",
        tokensUsed: 0,
        estimatedCostUsd: 0,
        input: { method: "POST" },
        output: { status: 201, reviewId: "rev_99201" },
      },
      {
        nodeId: "n-5",
        nodeTitle: "Alert #eng-security",
        kind: "notifier",
        status: "success",
        startedAt: "2026-12-01T08:42:10.576Z",
        durationMs: 66,
        mode: "simulated",
        tokensUsed: 0,
        estimatedCostUsd: 0,
        input: { channel: "#eng-security" },
        output: { delivered: true },
      },
    ],
  },
];
