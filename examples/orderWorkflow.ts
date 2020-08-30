import { StateMachine } from "../src";

export type OrderState = "draft" | "submitted" | "paid" | "shipped" | "cancelled";

export interface OrderContext {
  items: number;
  totalCents: number;
  paymentAttempts: number;
  trackingCode: string | null;
}

export type OrderEvent =
  | { type: "ADD_ITEM"; priceCents: number }
  | { type: "SUBMIT" }
  | { type: "PAY"; paidCents: number }
  | { type: "SHIP"; trackingCode: string }
  | { type: "CANCEL" };

export function createOrderMachine(): StateMachine<OrderState, OrderContext, OrderEvent> {
  return new StateMachine<OrderState, OrderContext, OrderEvent>({
    id: "order-workflow",
    initial: "draft",
    context: {
      items: 0,
      totalCents: 0,
      paymentAttempts: 0,
      trackingCode: null,
    },
    states: {
      draft: {
        on: {
          ADD_ITEM: {
            target: "draft",
            guard: (_ctx, ev) => ev.priceCents > 0,
            action: (ctx, ev) => ({
              ...ctx,
              items: ctx.items + 1,
              totalCents: ctx.totalCents + ev.priceCents,
            }),
          },
          SUBMIT: {
            target: "submitted",
            guard: (ctx) => ctx.items > 0 && ctx.totalCents > 0,
          },
          CANCEL: "cancelled",
        },
      },
      submitted: {
        on: {
          PAY: [
            {
              target: "paid",
              guard: (ctx, ev) => ev.paidCents >= ctx.totalCents,
              action: (ctx) => ({
                ...ctx,
                paymentAttempts: ctx.paymentAttempts + 1,
              }),
            },
            {
              target: "submitted",
              action: (ctx) => ({
                ...ctx,
                paymentAttempts: ctx.paymentAttempts + 1,
              }),
            },
          ],
          CANCEL: "cancelled",
        },
      },
      paid: {
        on: {
          SHIP: {
            target: "shipped",
            guard: (_ctx, ev) => ev.trackingCode.trim().length > 0,
            action: (ctx, ev) => ({
              ...ctx,
              trackingCode: ev.trackingCode.trim(),
            }),
          },
        },
      },
      shipped: {},
      cancelled: {},
    },
  });
}

if (require.main === module) {
  const machine = createOrderMachine();
  machine.onTransition((entry) => {
    console.log(entry.from + " --[" + entry.event.type + "]--> " + entry.to);
  });

  machine.send({ type: "ADD_ITEM", priceCents: 2500 });
  machine.send({ type: "ADD_ITEM", priceCents: 1500 });
  machine.send({ type: "SUBMIT" });
  machine.send({ type: "PAY", paidCents: 4000 });
  machine.send({ type: "SHIP", trackingCode: "PL-2020-8841" });
  console.log("Final state:", machine.state, machine.getContext());
}
