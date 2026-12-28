/**
 * Appointment slots per doctor. A doctor has one or two daily sessions ("10:00-13:00,17:00-20:00"),
 * a slot length and an optional weekly day off. All times are IST.
 */
import { addDays, formatHhmm, formatIstDay, formatIstTime, istDateTime, istDay, istDayStart, MINUTE_MS, parseHhmm, type IsoDay } from "./time";

export const BOOKING_DAYS_AHEAD = 14;
/** Patients cannot book a slot starting sooner than this. */
export const MIN_LEAD_MINUTES = 15;
/** The reception QR gives tokens from this long before a session, because patients arrive early (estimate). */
export const TOKEN_OPEN_BEFORE_MIN = 60;

export interface Session {
  start: number;
  end: number;
}

export interface DoctorSchedule {
  sessions: string;
  slotMinutes: number;
  /** 0 = Sunday … 6 = Saturday; null = open every day. */
  weeklyOff: number | null;
}

export function parseSessions(spec: string): Session[] {
  const parts = spec
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0 || parts.length > 3) throw new Error("Give one to three sessions, e.g. 10:00-13:00");
  const sessions = parts.map((p) => {
    const [a, b] = p.split("-");
    if (!a || !b) throw new Error(`Invalid session ${p}`);
    const start = parseHhmm(a.trim());
    const end = parseHhmm(b.trim());
    if (end <= start) throw new Error(`Session ${p} must end after it starts`);
    return { start, end };
  });
  sessions.sort((x, y) => x.start - y.start);
  for (let i = 1; i < sessions.length; i++) {
    if (sessions[i].start < sessions[i - 1].end) throw new Error("Sessions overlap");
  }
  return sessions;
}

export function isValidSessions(spec: string): boolean {
  try {
    parseSessions(spec);
    return true;
  } catch {
    return false;
  }
}

function weekday(day: IsoDay): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}

export function isOpenOn(schedule: DoctorSchedule, day: IsoDay): boolean {
  return schedule.weeklyOff === null || weekday(day) !== schedule.weeklyOff;
}

/** Days a patient may book, from today (IST) for BOOKING_DAYS_AHEAD days, skipping days off. */
export function bookableDays(schedule: DoctorSchedule, now: Date): IsoDay[] {
  const today = istDay(now);
  const out: IsoDay[] = [];
  for (let i = 0; i < BOOKING_DAYS_AHEAD; i++) {
    const d = addDays(today, i);
    if (isOpenOn(schedule, d)) out.push(d);
  }
  return out;
}

export interface Slot {
  time: string;
  startsAt: Date;
  available: boolean;
}

/** All slots for a day with availability, given already-booked start instants. */
export function slotsFor(schedule: DoctorSchedule, day: IsoDay, booked: readonly Date[], now: Date): Slot[] {
  if (!isOpenOn(schedule, day)) return [];
  const taken = new Set(booked.map((d) => d.getTime()));
  const earliest = now.getTime() + MIN_LEAD_MINUTES * 60_000;
  const out: Slot[] = [];
  for (const s of parseSessions(schedule.sessions)) {
    for (let m = s.start; m + schedule.slotMinutes <= s.end; m += schedule.slotMinutes) {
      const time = formatHhmm(m);
      const startsAt = istDateTime(day, time);
      out.push({ time, startsAt, available: !taken.has(startsAt.getTime()) && startsAt.getTime() >= earliest });
    }
  }
  return out;
}

/** True if `startsAt` is an exact, bookable, free slot. */
export function isBookable(schedule: DoctorSchedule, startsAt: Date, booked: readonly Date[], now: Date): boolean {
  const day = istDay(startsAt);
  if (!bookableDays(schedule, now).includes(day)) return false;
  return slotsFor(schedule, day, booked, now).some((s) => s.available && s.startsAt.getTime() === startsAt.getTime());
}

export interface TokensClosed {
  isOpen: false;
  opensAt: Date;
  sessionStartsAt: Date;
}

export type TokenWindow = { isOpen: true } | TokensClosed;

/** Whether patients may take a token by themselves now, and if not, when they can. Staff are not bound by this. */
export function tokenWindow(schedule: DoctorSchedule, now: Date): TokenWindow {
  const today = istDay(now);
  const sessions = parseSessions(schedule.sessions);
  // At most one day a week is off, so the next session is never more than two days away.
  for (const plus of [0, 1, 2]) {
    const day = addDays(today, plus);
    if (!isOpenOn(schedule, day)) continue;
    for (const s of sessions) {
      const sessionStartsAt = istDateTime(day, formatHhmm(s.start));
      const opensAt = new Date(Math.max(istDayStart(day).getTime(), sessionStartsAt.getTime() - TOKEN_OPEN_BEFORE_MIN * MINUTE_MS));
      if (now.getTime() < opensAt.getTime()) return { isOpen: false, opensAt, sessionStartsAt };
      if (now.getTime() < istDateTime(day, formatHhmm(s.end)).getTime()) return { isOpen: true };
    }
  }
  throw new Error("No session found in the next two days");
}

export function tokensClosedMessage(doctor: string, closed: TokensClosed, now: Date): string {
  const day = istDay(closed.opensAt);
  const when = day === istDay(now) ? "today" : `on ${formatIstDay(day)}`;
  return `${doctor} is not taking tokens now. Tokens open at ${formatIstTime(closed.opensAt)} ${when}, for the session that starts at ${formatIstTime(closed.sessionStartsAt)}.`;
}

/** Start of the next session still to come today, or null. */
export function nextSessionToday(schedule: DoctorSchedule, now: Date): Date | null {
  const today = istDay(now);
  if (!isOpenOn(schedule, today)) return null;
  const starts = parseSessions(schedule.sessions).map((s) => istDateTime(today, formatHhmm(s.start)));
  return starts.find((d) => d.getTime() > now.getTime()) ?? null;
}
