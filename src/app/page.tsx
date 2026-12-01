import { StudioShell } from "@/components/StudioShell";
import { listRuns, listWorkflows } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const workflows = listWorkflows();
  const runs = listRuns();
  return <StudioShell initialWorkflows={workflows} initialRuns={runs} />;
}
