import { NextResponse } from "next/server";
import { executeWorkflow } from "@/lib/engine";
import { appendRun, getWorkflow } from "@/lib/store";

export async function POST(req: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const wf = getWorkflow(slug);
  if (!wf) {
    return NextResponse.json({ error: `No workflow registered for webhook "${slug}".` }, { status: 404 });
  }
  if (!wf.enabled) {
    return NextResponse.json({ error: "Workflow is currently paused." }, { status: 409 });
  }
  let payload: Record<string, unknown> = wf.samplePayload;
  try {
    const raw = (await req.json()) as Record<string, unknown>;
    if (raw && typeof raw === "object") {
      payload = raw;
    }
  } catch {
    // Fallback to sample payload if empty
  }
  const run = await executeWorkflow(wf, payload, "webhook");
  appendRun(run);
  return NextResponse.json({ ok: true, run });
}
