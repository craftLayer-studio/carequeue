/**
 * Keep the link to today's token on the phone that took it. Typing the same name and number again
 * does not give the link back, so this is how a patient who closed the page finds it.
 */
import { istDay } from "@/domain";

const key = (qr: string) => `carequeue-token-${qr}`;

export function saveToken(qr: string, token: string, now = new Date()): void {
  try {
    localStorage.setItem(key(qr), JSON.stringify({ day: istDay(now), token }));
  } catch {
    // Storage can be off (private mode). Then the patient asks at the reception.
  }
}

/** The token this phone took at this clinic today, or null. */
export function savedToken(qr: string, now = new Date()): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key(qr)) ?? "null") as { day?: unknown; token?: unknown } | null;
    return saved?.day === istDay(now) && typeof saved.token === "string" ? saved.token : null;
  } catch {
    return null;
  }
}
