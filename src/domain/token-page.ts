/**
 * What the patient reads at the top of the live token page. A time is given only while the queue is
 * moving: before the doctor starts, or when the queue has stopped, the page gives the place alone.
 */
import type { QueuePace, TokenStatus } from "./queue";
import { formatIstDay, formatIstTime, type IsoDay } from "./time";

export interface TokenPageFacts {
  status: TokenStatus;
  day: IsoDay;
  isToday: boolean;
  ahead: number | null;
  etaMinutes: number | null;
  pace: QueuePace;
  lastMoveAt: number | null;
  /** A session of this doctor still to start today. */
  sessionStartsAt: number | null;
}

export interface Headline {
  title: string;
  detail: string;
}

const KEEP_OPEN = "Keep this page open to see your turn.";

function waitingHeadline(t: TokenPageFacts): Headline {
  const ahead = t.ahead ?? 0;
  const place = `${ahead} ${ahead === 1 ? "patient" : "patients"} ahead of you`;
  if (t.pace === "moving") {
    if (ahead === 0) return { title: "You are next", detail: "Please be at the reception." };
    return { title: place, detail: `About ${t.etaMinutes} min. This is only an estimate. ${KEEP_OPEN}` };
  }
  const why =
    t.pace === "not_started" || t.lastMoveAt === null
      ? "No patient has been called yet, so we cannot give a time."
      : `The queue last moved at ${formatIstTime(t.lastMoveAt)}, so we cannot give a time now.`;
  const session = t.sessionStartsAt === null ? "" : ` A session is due to start at ${formatIstTime(t.sessionStartsAt)}.`;
  return { title: ahead === 0 ? "You are first in line" : place, detail: `${why}${session} ${KEEP_OPEN}` };
}

export function tokenHeadline(t: TokenPageFacts): Headline {
  const isLive = t.status === "waiting" || t.status === "called" || t.status === "skipped";
  if (isLive && !t.isToday) {
    return { title: `This token was for ${formatIstDay(t.day)}`, detail: "A token works only on its own day. Please take a new one at the reception." };
  }
  switch (t.status) {
    case "waiting":
      return waitingHeadline(t);
    case "called":
      return { title: "Please go in now", detail: "The doctor is ready for you." };
    case "skipped":
      return { title: "You missed your call", detail: "Please tell the reception you are here. They will put you back in the queue." };
    case "done":
      return { title: "Visit complete", detail: "Thank you for visiting." };
    case "no_show":
      return { title: "Marked as not present", detail: "Please speak to the reception if you are still here." };
    default:
      return { title: "Token cancelled", detail: "You can take a new token from the reception QR." };
  }
}
