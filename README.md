# AgentFlow Studio

Visual **AI Agent & Workflow Automation Dashboard** built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**. Design multi-step AI pipelines, configure LLM reasoning steps across providers, fire live webhooks, and inspect step-by-step execution traces and token telemetry.

## Features

- **Visual Pipeline Canvas** — Connect `Trigger` → `LLM Agent` → `Condition Gate` → `HTTP API` → `Notifier` steps with reorder and step-level status telemetry.
- **Multi-Provider Agent Engine** — Supports **OpenAI**, **Anthropic**, **Google Gemini**, and **Local Ollama**, with a deterministic context-aware sandbox mode when API keys are not set.
- **Live Webhook Simulator** — Every workflow registers a real `POST /api/webhooks/[slug]` route with an editable JSON payload tester and copyable `curl` command.
- **Condition Gates & Branching** — Safe expression evaluator (`==`, `!=`, `>=`, `<=`, `>`, `<`, `contains`) that cleanly skips downstream steps when guards evaluate false.
- **Run Trace & Token Telemetry** — Tracks execution latency, token usage, estimated USD cost, and full JSON input/output per node across historical runs.
- **Zero-Setup Persistence** — Stores workflows and run history in `.data/agentflow.json` (auto-seeded with 3 real-world starter templates).

## Starter Templates

1. **GitHub PR Security & Diff Reviewer** — Audits PR diffs, gates on risk score (`output.riskScore >= 6`), posts GitHub review feedback, and alerts `#eng-security`.
2. **AI Support Ticket Triage & Router** — Classifies ticket intent & urgency, escalates enterprise outages, enriches CRM records, and pages on-call engineers.
3. **Lead Enrichment & Outreach Agent** — Scores inbound B2B signups against ICP criteria (`output.icpScore >= 75`) and notifies `#qualified-leads`.

## Quick Start

```bash
git clone https://github.com/krunalchauhan721-eng/agentflow-studio.git
cd agentflow-studio
npm install
cp .env.example .env.local   # optional: add OPENAI_API_KEY or GEMINI_API_KEY
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/workflows` | List all saved workflows |
| `POST` | `/api/workflows` | Create a new workflow |
| `PUT` | `/api/workflows/[id]` | Update workflow steps or settings |
| `DELETE` | `/api/workflows/[id]` | Delete a workflow |
| `POST` | `/api/workflows/[id]/run` | Execute workflow manually with JSON payload |
| `POST` | `/api/webhooks/[slug]` | Trigger workflow via webhook endpoint |
| `GET` | `/api/runs` | Fetch run telemetry and step traces |

## Scripts

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint check
npm test            # Node native TypeScript unit tests
npm run build       # Production Next.js build
```

## License

MIT — [Krunal Chauhan](https://github.com/krunalchauhan721-eng)
