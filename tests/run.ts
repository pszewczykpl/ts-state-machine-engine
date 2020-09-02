import * as assert from "assert";
import { createOrderMachine } from "../examples/orderWorkflow";
import { StateMachine } from "../src";

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed += 1;
    console.log("[PASS] " + name);
  } catch (err) {
    failed += 1;
    const msg = err instanceof Error ? err.message : String(err);
    console.log("[FAIL] " + name + ": " + msg);
  }
}

test("Order workflow blocks invalid guarded transitions and progresses on valid events", () => {
  const machine = createOrderMachine();
  assert.strictEqual(machine.state, "draft");
  assert.strictEqual(machine.can({ type: "SUBMIT" }), false);

  const rejected = machine.send({ type: "SUBMIT" });
  assert.strictEqual(rejected.changed, false);
  assert.strictEqual(machine.state, "draft");

  machine.send({ type: "ADD_ITEM", priceCents: 1999 });
  assert.strictEqual(machine.can({ type: "SUBMIT" }), true);
  machine.send({ type: "SUBMIT" });
  assert.strictEqual(machine.state, "submitted");

  // Underpayment stays in submitted while incrementing paymentAttempts
  machine.send({ type: "PAY", paidCents: 1000 });
  assert.strictEqual(machine.state, "submitted");
  assert.strictEqual(machine.getContext().paymentAttempts, 1);

  machine.send({ type: "PAY", paidCents: 1999 });
  assert.strictEqual(machine.state, "paid");
  assert.strictEqual(machine.getContext().paymentAttempts, 2);

  machine.send({ type: "SHIP", trackingCode: "TRK-77" });
  assert.strictEqual(machine.state, "shipped");
  assert.strictEqual(machine.getContext().trackingCode, "TRK-77");
  assert.strictEqual(machine.getHistory().length, 5);
});

test("onExit, action, and onEnter execute in deterministic order with immutable context", () => {
  type State = "idle" | "running";
  type Ctx = { steps: string[] };
  type Ev = { type: "START" };

  const machine = new StateMachine<State, Ctx, Ev>({
    id: "lifecycle",
    initial: "idle",
    context: { steps: [] },
    states: {
      idle: {
        onExit: (ctx) => ({ steps: ctx.steps.concat("exit:idle") }),
        on: {
          START: {
            target: "running",
            action: (ctx) => ({ steps: ctx.steps.concat("action:START") }),
          },
        },
      },
      running: {
        onEnter: (ctx) => ({ steps: ctx.steps.concat("enter:running") }),
      },
    },
  });

  const beforeCtx = machine.getContext();
  machine.send({ type: "START" });
  assert.deepStrictEqual(beforeCtx.steps, []);
  assert.deepStrictEqual(machine.getContext().steps, [
    "exit:idle",
    "action:START",
    "enter:running",
  ]);
});

test("onTransition notifies listeners and supports unsubscribe", () => {
  const machine = createOrderMachine();
  const observed: string[] = [];
  const unsubscribe = machine.onTransition((entry) => {
    observed.push(entry.from + "->" + entry.to);
  });

  machine.send({ type: "ADD_ITEM", priceCents: 500 });
  unsubscribe();
  machine.send({ type: "SUBMIT" });

  assert.deepStrictEqual(observed, ["draft->draft"]);
});

console.log("\nSummary: " + String(passed) + " passed, " + String(failed) + " failed");
if (failed > 0) {
  process.exit(1);
}
