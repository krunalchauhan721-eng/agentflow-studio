import { NextResponse } from "next/server";
import { listWorkflows, saveWorkflow } from "@/lib/store";
import type { Workflow } from "@/lib/types";

export async function GET() {
  return NextResponse.json({ workflows: listWorkflows() });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<Workflow>;
    if (!body.name || !Array.isArray(body.nodes)) {
      return NextResponse.json({ error: "Workflow name and nodes are required." }, { status: 400 });
    }
    const slug =
      body.slug?.trim() ||
      body.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
    const now = new Date().toISOString();
    const workflow: Workflow = {
      id: body.id || `wf-${Date.now()}`,
      name: body.name.trim(),
      slug,
      description: body.description?.trim() || "Custom AI agent automation workflow.",
      category: body.category?.trim() || "Custom",
      tags: Array.isArray(body.tags) ? body.tags : ["custom", "agent"],
      enabled: body.enabled ?? true,
      createdAt: body.createdAt || now,
      updatedAt: now,
      nodes: body.nodes,
      samplePayload: body.samplePayload ?? { event: "manual.test", message: "Hello AgentFlow" },
    };
    return NextResponse.json({ workflow: saveWorkflow(workflow) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
}
