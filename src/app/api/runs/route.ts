import { NextResponse } from "next/server";
import { listRuns } from "@/lib/store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const workflowId = searchParams.get("workflowId") || undefined;
  return NextResponse.json({ runs: listRuns(workflowId) });
}
