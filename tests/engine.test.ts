import assert from "node:assert/strict";
import test from "node:test";
import { evaluateCondition, executeWorkflow } from "../src/lib/engine.ts";
import { STARTER_WORKFLOWS } from "../src/lib/templates.ts";

test("evaluateCondition handles numeric, string, and contains checks", () => {
  const ctx = {
    payload: { riskScore: 8, repo: "krunal/api-core" },
    output: { priority: "urgent", icpScore: 82 },
  };
  assert.equal(evaluateCondition("payload.riskScore >= 6", ctx).matched, true);
  assert.equal(evaluateCondition("output.priority == urgent", ctx).matched, true);
  assert.equal(evaluateCondition("output.icpScore < 50", ctx).matched, false);
  assert.equal(evaluateCondition("payload.repo contains api-core", ctx).matched, true);
});

test("executeWorkflow completes all steps when gate passes", async () => {
  const wf = STARTER_WORKFLOWS[0];
  const run = await executeWorkflow(wf, { ...wf.samplePayload, riskScore: 9 }, "manual", {});
  assert.equal(run.status, "success");
  assert.equal(run.steps.length, wf.nodes.length);
  assert.ok(run.totalTokens > 0);
  assert.equal(run.steps.every((s) => s.status === "success"), true);
});

test("executeWorkflow skips downstream steps when condition gate fails", async () => {
  const wf = STARTER_WORKFLOWS[0];
  const run = await executeWorkflow(
    wf,
    { repo: "krunal/docs", prNumber: 12, diffSummary: "typo fix", riskScore: 2 },
    "webhook",
    {}
  );
  assert.equal(run.triggeredBy, "webhook");
  const gateStep = run.steps.find((s) => s.kind === "condition");
  assert.deepEqual(gateStep?.output, { matched: false });
  const skipped = run.steps.filter((s) => s.status === "skipped");
  assert.equal(skipped.length, 2);
});
