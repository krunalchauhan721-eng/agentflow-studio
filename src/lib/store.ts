import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { SEED_RUNS, STARTER_WORKFLOWS } from "./templates";
import type { Workflow, WorkflowRun } from "./types";

interface StoreState {
  workflows: Workflow[];
  runs: WorkflowRun[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "agentflow.json");

let memoryFallback: StoreState | null = null;

function readState(): StoreState {
  if (memoryFallback) {
    return memoryFallback;
  }
  try {
    if (existsSync(DATA_FILE)) {
      const parsed = JSON.parse(readFileSync(DATA_FILE, "utf8")) as StoreState;
      if (Array.isArray(parsed.workflows) && Array.isArray(parsed.runs)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to starter seed
  }
  const initial: StoreState = {
    workflows: structuredClone(STARTER_WORKFLOWS),
    runs: structuredClone(SEED_RUNS),
  };
  writeState(initial);
  return initial;
}

function writeState(state: StoreState): void {
  memoryFallback = state;
  try {
    mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Keep memoryFallback when running in read-only filesystem
  }
}

export function listWorkflows(): Workflow[] {
  return readState().workflows;
}

export function getWorkflow(idOrSlug: string): Workflow | undefined {
  return readState().workflows.find((w) => w.id === idOrSlug || w.slug === idOrSlug);
}

export function saveWorkflow(workflow: Workflow): Workflow {
  const state = readState();
  const idx = state.workflows.findIndex((w) => w.id === workflow.id);
  const updated = { ...workflow, updatedAt: new Date().toISOString() };
  if (idx >= 0) {
    state.workflows[idx] = updated;
  } else {
    state.workflows.unshift(updated);
  }
  writeState(state);
  return updated;
}

export function deleteWorkflow(id: string): boolean {
  const state = readState();
  const before = state.workflows.length;
  state.workflows = state.workflows.filter((w) => w.id !== id);
  writeState(state);
  return state.workflows.length < before;
}

export function listRuns(workflowId?: string): WorkflowRun[] {
  const runs = readState().runs;
  return workflowId ? runs.filter((r) => r.workflowId === workflowId) : runs;
}

export function appendRun(run: WorkflowRun): WorkflowRun {
  const state = readState();
  state.runs = [run, ...state.runs].slice(0, 40);
  writeState(state);
  return run;
}
