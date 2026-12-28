import { describe, expect, it } from "vitest";
import { bookableDays, isBookable, nextSessionToday, parseSessions, slotsFor, tokensClosedMessage, tokenWindow, type DoctorSchedule } from "./slots";
import { formatIstTime, istDateTime } from "./time";

const schedule: DoctorSchedule = { sessions: "10:00-11:00,17:00-17:30", slotMinutes: 15, weeklyOff: 0 };
// Tuesday 25 Nov 2026, 09:00 IST
const now = istDateTime("2026-11-25", "09:00");

describe("sessions", () => {
  it("parses and sorts sessions", () => {
    expect(parseSessions("17:00-20:00, 10:00-13:00")).toEqual([
      { start: 600, end: 780 },
      { start: 1020, end: 1200 },
    ]);
  });

  it("rejects bad or overlapping sessions", () => {
    expect(() => parseSessions("13:00-10:00")).toThrow();
    expect(() => parseSessions("10:00-13:00,12:00-14:00")).toThrow(/overlap/);
    expect(() => parseSessions("")).toThrow();
  });
});

describe("slots", () => {
  it("lists slots in each session", () => {
    const s = slotsFor(schedule, "2026-11-26", [], now);
    expect(s.map((x) => x.time)).toEqual(["10:00", "10:15", "10:30", "10:45", "17:00", "17:15"]);
    expect(s.every((x) => x.available)).toBe(true);
  });

  it("marks booked and too-soon slots unavailable", () => {
    const booked = [istDateTime("2026-11-25", "10:30")];
    const s = slotsFor(schedule, "2026-11-25", booked, istDateTime("2026-11-25", "10:05"));
    expect(s.filter((x) => x.available).map((x) => x.time)).toEqual(["10:45", "17:00", "17:15"]);
  });

  it("skips the weekly day off", () => {
    expect(slotsFor(schedule, "2026-11-29", [], now)).toEqual([]);
    expect(bookableDays(schedule, now)).not.toContain("2026-11-29");
    expect(bookableDays(schedule, now)[0]).toBe("2026-11-25");
  });

  it("checks a requested slot exactly", () => {
    expect(isBookable(schedule, istDateTime("2026-11-26", "10:15"), [], now)).toBe(true);
    expect(isBookable(schedule, istDateTime("2026-11-26", "10:20"), [], now)).toBe(false);
    expect(isBookable(schedule, istDateTime("2026-12-25", "10:15"), [], now)).toBe(false);
  });
});

describe("when the reception QR gives tokens", () => {
  const at = (time: string, day = "2026-11-25") => istDateTime(day, time);

  it("opens an hour before a session and stops at its end", () => {
    expect(tokenWindow(schedule, at("08:59"))).toEqual({ isOpen: false, opensAt: at("09:00"), sessionStartsAt: at("10:00") });
    expect(tokenWindow(schedule, at("09:00"))).toEqual({ isOpen: true });
    expect(tokenWindow(schedule, at("10:59"))).toEqual({ isOpen: true });
    expect(tokenWindow(schedule, at("11:00"))).toEqual({ isOpen: false, opensAt: at("16:00"), sessionStartsAt: at("17:00") });
    expect(tokenWindow(schedule, at("17:29"))).toEqual({ isOpen: true });
  });

  it("names the next open day after closing time and over the weekly day off", () => {
    expect(tokenWindow(schedule, at("22:00"))).toMatchObject({ isOpen: false, opensAt: at("09:00", "2026-11-26") });
    // Saturday night: Sunday is off, so Monday.
    expect(tokenWindow(schedule, at("22:00", "2026-11-28"))).toMatchObject({ isOpen: false, opensAt: at("09:00", "2026-11-30") });
    expect(tokenWindow(schedule, at("10:15", "2026-11-29"))).toMatchObject({ isOpen: false, opensAt: at("09:00", "2026-11-30") });
  });

  it("keeps the opening time on the clinic day of a session just after midnight", () => {
    const night: DoctorSchedule = { ...schedule, sessions: "00:30-02:00" };
    expect(tokenWindow(night, at("23:45"))).toMatchObject({ isOpen: false, opensAt: at("00:00", "2026-11-26") });
  });

  it("says in plain words when tokens open", () => {
    const early = tokenWindow(schedule, at("06:00"));
    const night = tokenWindow(schedule, at("22:00"));
    if (early.isOpen || night.isOpen) throw new Error("expected closed");
    expect(tokensClosedMessage("Dr. Rao", early, at("06:00"))).toBe(
      `Dr. Rao is not taking tokens now. Tokens open at ${formatIstTime(at("09:00"))} today, for the session that starts at ${formatIstTime(at("10:00"))}.`,
    );
    expect(tokensClosedMessage("Dr. Rao", night, at("22:00"))).toMatch(/Tokens open at .* on Thu,? 26 Nov, for the session/);
  });

  it("finds a session still to start today", () => {
    expect(nextSessionToday(schedule, at("09:30"))).toEqual(at("10:00"));
    expect(nextSessionToday(schedule, at("12:00"))).toEqual(at("17:00"));
    expect(nextSessionToday(schedule, at("18:00"))).toBeNull();
    expect(nextSessionToday(schedule, at("09:30", "2026-11-29"))).toBeNull();
  });
});
