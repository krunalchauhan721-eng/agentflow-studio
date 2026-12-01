import { NextResponse } from "next/server";
import { deleteWorkflow, getWorkflow, saveWorkflow } from "@/lib/store";
import type { Workflow } from "@/lib/types";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const wf = getWorkflow(id);
  if (!wf) {
    return NextResponse.json({ error: "Workflow not found." }, { status: 404 });
  }
  return NextResponse.json({ workflow: wf });
}

export async function PUT(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const existing = getWorkflow(id);
  if (!existing) {
    return NextResponse.json({ error: "Workflow not found." }, { status: 404 });
  }
  try {
    const patch = (await req.json()) as Partial<Workflow>;
    const updated: Workflow = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
    };
    return NextResponse.json({ workflow: saveWorkflow(updated) });
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const removed = deleteWorkflow(id);
  if (!removed) {
    return NextResponse.json({ error: "Workflow not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
