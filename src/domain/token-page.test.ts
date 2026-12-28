import { describe, expect, it } from "vitest";
import { formatIstTime, istDateTime } from "./time";
import { tokenHeadline, type TokenPageFacts } from "./token-page";

const ten = istDateTime("2026-11-25", "10:00").getTime();

function facts(extra: Partial<TokenPageFacts> = {}): TokenPageFacts {
  return { status: "waiting", day: "2026-11-25", isToday: true, ahead: 2, etaMinutes: 21, pace: "moving", lastMoveAt: ten, sessionStartsAt: null, ...extra };
}

describe("what the patient reads on the token page", () => {
  it("gives a place and an estimate while the queue is moving", () => {
    expect(tokenHeadline(facts())).toMatchObject({ title: "2 patients ahead of you", detail: expect.stringContaining("About 21 min") });
    expect(tokenHeadline(facts({ ahead: 1 })).title).toBe("1 patient ahead of you");
    expect(tokenHeadline(facts({ ahead: 0, etaMinutes: 4 })).title).toBe("You are next");
  });

  it("promises no time and no turn before anyone has been called", () => {
    const first = tokenHeadline(facts({ ahead: 0, etaMinutes: null, pace: "not_started", lastMoveAt: null, sessionStartsAt: ten }));
    expect(first.title).toBe("You are first in line");
    expect(first.detail).toContain("No patient has been called yet, so we cannot give a time.");
    expect(first.detail).toContain(`due to start at ${formatIstTime(ten)}`);
    const third = tokenHeadline(facts({ etaMinutes: null, pace: "not_started", lastMoveAt: null }));
    expect(third.title).toBe("2 patients ahead of you");
    expect(third.detail).not.toMatch(/due to start/);
    for (const h of [first, third]) expect(`${h.title} ${h.detail}`).not.toMatch(/you are next|\bmin\b/i);
  });

  it("says when the queue last moved if it has stopped", () => {
    const h = tokenHeadline(facts({ ahead: 0, etaMinutes: null, pace: "paused" }));
    expect(h.title).toBe("You are first in line");
    expect(h.detail).toContain(`The queue last moved at ${formatIstTime(ten)}, so we cannot give a time now.`);
  });

  it("does not call an old token a live one", () => {
    const h = tokenHeadline(facts({ isToday: false, ahead: null, etaMinutes: null }));
    expect(h.title).toMatch(/^This token was for Wed,? 25 Nov$/);
    expect(tokenHeadline(facts({ isToday: false, status: "done" })).title).toBe("Visit complete");
  });

  it("never says that a message will be sent", () => {
    for (const status of ["waiting", "called", "skipped", "done", "no_show", "cancelled"] as const) {
      const h = tokenHeadline(facts({ status }));
      expect(`${h.title} ${h.detail}`).not.toMatch(/message|whatsapp|sms/i);
    }
  });
});
