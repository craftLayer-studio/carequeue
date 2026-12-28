import { describe, expect, it } from "vitest";
import {
  InvalidTransitionError,
  averageConsultMinutes,
  dueAlerts,
  nextStatus,
  pickNext,
  positionOf,
  queuePace,
  tokenLabel,
  waitingOrder,
  type QueueToken,
} from "./queue";

const t0 = new Date("2026-11-25T04:30:00Z");
const at = (min: number) => new Date(t0.getTime() + min * 60_000);

function tok(id: string, number: number, extra: Partial<QueueToken> = {}): QueueToken {
  return { id, number, status: "waiting", priority: "normal", queuedAt: at(number), calledAt: null, doneAt: null, ...extra };
}

describe("token transitions", () => {
  it("follows the queue lifecycle", () => {
    expect(nextStatus("waiting", "call")).toBe("called");
    expect(nextStatus("called", "done")).toBe("done");
    expect(nextStatus("called", "skip")).toBe("skipped");
    expect(nextStatus("skipped", "requeue")).toBe("waiting");
    expect(nextStatus("skipped", "call")).toBe("called");
    expect(nextStatus("waiting", "no_show")).toBe("no_show");
  });

  it("rejects impossible moves", () => {
    expect(() => nextStatus("done", "call")).toThrow(InvalidTransitionError);
    expect(() => nextStatus("waiting", "done")).toThrow(/Cannot done/);
    expect(() => nextStatus("cancelled", "requeue")).toThrow(InvalidTransitionError);
  });
});

describe("ordering", () => {
  it("puts urgent, then elderly, then first come", () => {
    const q = [tok("a", 1), tok("b", 2, { priority: "elderly" }), tok("c", 3, { priority: "urgent" }), tok("d", 4)];
    expect(waitingOrder(q).map((t) => t.id)).toEqual(["c", "b", "a", "d"]);
    expect(pickNext(q)?.id).toBe("c");
  });

  it("ignores tokens that are not waiting", () => {
    const q = [tok("a", 1, { status: "called" }), tok("b", 2, { status: "skipped" }), tok("c", 3)];
    expect(waitingOrder(q).map((t) => t.id)).toEqual(["c"]);
  });

  it("puts requeued tokens at the back by queuedAt", () => {
    const q = [tok("a", 1, { queuedAt: at(30) }), tok("b", 2)];
    expect(waitingOrder(q).map((t) => t.id)).toEqual(["b", "a"]);
  });
});

describe("live wait", () => {
  it("estimates wait from patients ahead and the one with the doctor", () => {
    const q = [tok("a", 1, { status: "called", calledAt: at(10) }), tok("b", 2), tok("c", 3)];
    const p = positionOf(q, "c", at(13), 8);
    expect(p).toEqual({ status: "waiting", ahead: 1, etaMinutes: 8 + 5, nowServing: 1 });
  });

  it("never estimates less than a minute for the current consultation", () => {
    const q = [tok("a", 1, { status: "called", calledAt: at(0) }), tok("b", 2)];
    expect(positionOf(q, "b", at(20), 8).etaMinutes).toBe(1);
  });

  it("gives the place in line but no minutes before anyone has been called", () => {
    const q = [tok("a", 1), tok("b", 2)];
    expect(positionOf(q, "a", at(5), 8)).toEqual({ status: "waiting", ahead: 0, etaMinutes: null, nowServing: null });
    expect(positionOf(q, "b", at(5), 8)).toEqual({ status: "waiting", ahead: 1, etaMinutes: null, nowServing: null });
  });

  it("stops giving minutes when the queue has not moved for a while", () => {
    const morning = tok("a", 1, { status: "done", calledAt: at(0), doneAt: at(8) });
    const q = [morning, tok("b", 2), tok("c", 3)];
    expect(positionOf(q, "c", at(30), 8).etaMinutes).toBe(8);
    expect(positionOf(q, "c", at(60), 8)).toMatchObject({ ahead: 1, etaMinutes: null });
  });

  it("does not trust a patient left as called hours ago", () => {
    const q = [tok("a", 1, { status: "called", calledAt: at(0) }), tok("b", 2)];
    expect(positionOf(q, "b", at(240), 8)).toMatchObject({ ahead: 0, etaMinutes: null });
  });

  it("returns nulls for tokens no longer waiting", () => {
    const q = [tok("a", 1, { status: "done" })];
    expect(positionOf(q, "a", at(0), 8)).toEqual({ status: "done", ahead: null, etaMinutes: null, nowServing: null });
  });

  it("uses the rolling average after three consultations, clamped", () => {
    const done = (id: string, start: number, mins: number) =>
      tok(id, start, { status: "done", calledAt: at(start), doneAt: at(start + mins) });
    expect(averageConsultMinutes([done("a", 0, 6)], 10)).toBe(10);
    expect(averageConsultMinutes([done("a", 0, 6), done("b", 10, 8), done("c", 20, 10)], 10)).toBe(8);
    expect(averageConsultMinutes([done("a", 0, 200), done("b", 300, 200), done("c", 600, 200)], 10)).toBe(45);
  });
});

describe("is the queue moving", () => {
  it("counts a call or a finished visit as the only proof that the doctor is seeing patients", () => {
    expect(queuePace([tok("a", 1)], at(0), 8)).toEqual({ pace: "not_started", lastMoveAt: null });
    const q = [tok("a", 1, { status: "done", calledAt: at(0), doneAt: at(10) }), tok("b", 2)];
    expect(queuePace(q, at(40), 8)).toEqual({ pace: "moving", lastMoveAt: at(10) });
    expect(queuePace(q, at(41), 8)).toEqual({ pace: "paused", lastMoveAt: at(10) });
  });

  it("allows twice the average for doctors with long consultations", () => {
    const q = [tok("a", 1, { status: "called", calledAt: at(0) }), tok("b", 2)];
    expect(queuePace(q, at(50), 30).pace).toBe("moving");
    expect(queuePace(q, at(61), 30).pace).toBe("paused");
  });
});

describe("turn alerts", () => {
  const fresh = { alertedThree: false, alertedNext: false };
  const inside = { ...tok("t0", 0, { status: "called", calledAt: at(0) }), alertedThree: true, alertedNext: true };

  it("alerts the next patient and those within three, with the real number ahead", () => {
    const q = [inside, ...[1, 2, 3, 4, 5].map((n) => ({ ...tok(`t${n}`, n), ...fresh }))];
    expect(dueAlerts(q, at(5), 8)).toEqual([
      { tokenId: "t1", kind: "next", ahead: 0 },
      { tokenId: "t2", kind: "three_ahead", ahead: 1 },
      { tokenId: "t3", kind: "three_ahead", ahead: 2 },
      { tokenId: "t4", kind: "three_ahead", ahead: 3 },
    ]);
  });

  it("alerts nobody before the first call or after the queue has stopped", () => {
    const waiting = [1, 2].map((n) => ({ ...tok(`t${n}`, n), ...fresh }));
    expect(dueAlerts(waiting, at(5), 8)).toEqual([]);
    expect(dueAlerts([inside, ...waiting], at(120), 8)).toEqual([]);
  });

  it("sends each alert once", () => {
    const q = [inside, { ...tok("a", 1), alertedThree: true, alertedNext: true }, { ...tok("b", 2), alertedThree: true, alertedNext: false }];
    expect(dueAlerts(q, at(5), 8)).toEqual([]);
  });
});

it("labels tokens with a prefix", () => {
  expect(tokenLabel("A", 7)).toBe("A-07");
  expect(tokenLabel("B", 112)).toBe("B-112");
});
