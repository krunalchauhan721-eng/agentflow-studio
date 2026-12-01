import { NextResponse } from "next/server";
import { executeWorkflow } from "@/lib/engine";
import { appendRun, getWorkflow } from "@/lib/store";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const wf = getWorkflow(id);
  if (!wf) {
    return NextResponse.json({ error: "Workflow not found." }, { status: 404 });
  }
  let payload: Record<string, unknown> = wf.samplePayload;
  try {
    const body = (await req.json()) as { payload?: Record<string, unknown> };
    if (body && body.payload && typeof body.payload === "object") {
      payload = body.payload;
    }
  } catch {
    // Allow empty POST body using samplePayload
  }
  const run = await executeWorkflow(wf, payload, "manual");
  appendRun(run);
  return NextResponse.json({ run });
}
