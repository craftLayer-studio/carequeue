/**
 * Staff sign-in with phone + one-time code. In this MVP there is no SMS provider: for the demo
 * clinic's staff the code is returned to the caller and shown on screen, labelled demo.
 */
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { and, desc, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { isRole, normalizeIndianMobile, type Role } from "@/domain";
import type { Db } from "../db/client";
import { orgs, otpChallenges, staff } from "../db/schema";
import { StoreError } from "./errors";
import { newId } from "./ids";

export const OTP_TTL_MS = 5 * 60_000;
export const OTP_MAX_ATTEMPTS = 5;

export interface Actor {
  staffId: string;
  orgId: string;
  name: string;
  role: Role;
  doctorId: string | null;
}

function hashCode(phone: string, code: string): string {
  return createHash("sha256").update(`${phone}:${code}`).digest("hex");
}

/** The clinic side of a staff phone: null when it is nobody's, else whether it is the public demo clinic's. */
async function staffPhone(db: Db, phone: string): Promise<{ isDemo: boolean } | null> {
  const [member] = await db
    .select({ isDemo: orgs.isDemo })
    .from(staff)
    .innerJoin(orgs, eq(orgs.id, staff.orgId))
    .where(and(eq(staff.phone, phone), eq(staff.active, true)));
  return member ?? null;
}

/**
 * Start a sign-in. The code is returned only for the demo clinic's staff. For any other number the
 * reply is the same whether or not it belongs to staff.
 */
export async function requestOtp(db: Db, phoneInput: string, now = new Date()): Promise<{ demoCode: string | null }> {
  const phone = normalizeIndianMobile(phoneInput);
  if (!phone) throw new StoreError(400, "Enter a 10-digit Indian mobile number");
  const member = await staffPhone(db, phone);
  if (!member) return { demoCode: null };
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.insert(otpChallenges).values({
    id: newId("otp"),
    phone,
    codeHash: hashCode(phone, code),
    expiresAt: new Date(now.getTime() + OTP_TTL_MS),
    createdAt: now,
  });
  return { demoCode: member.isDemo ? code : null };
}

/**
 * The code this guess is checked against. Only the newest one counts, so asking for more codes never
 * buys more guesses at an older one. The guess is counted in the same statement, before the code is
 * compared, so parallel guesses cannot pass the limit.
 */
async function newestChallenge(db: Db, phone: string, now: Date) {
  const newest = db
    .select({ id: otpChallenges.id })
    .from(otpChallenges)
    .where(eq(otpChallenges.phone, phone))
    .orderBy(desc(otpChallenges.createdAt))
    .limit(1);
  return db
    .update(otpChallenges)
    .set({ attempts: sql`${otpChallenges.attempts} + 1` })
    .where(
      and(
        eq(otpChallenges.id, sql`(${newest})`),
        isNull(otpChallenges.consumedAt),
        gte(otpChallenges.expiresAt, now),
        lt(otpChallenges.attempts, OTP_MAX_ATTEMPTS),
      ),
    )
    .returning();
}

/** On the shared demo phones every live code works: two visitors can ask for one a second apart. */
async function liveDemoChallenges(db: Db, phone: string, now: Date) {
  return db
    .select()
    .from(otpChallenges)
    .where(and(eq(otpChallenges.phone, phone), isNull(otpChallenges.consumedAt), gte(otpChallenges.expiresAt, now)))
    .orderBy(desc(otpChallenges.createdAt))
    .limit(20);
}

/** Check a code. On success the challenge is consumed and the staff member returned. */
export async function verifyOtp(db: Db, phoneInput: string, code: string, now = new Date()): Promise<Actor> {
  const phone = normalizeIndianMobile(phoneInput);
  if (!phone || !/^\d{6}$/.test(code)) throw new StoreError(400, "Enter the 6-digit code");
  const invalid = new StoreError(401, "Code is wrong or has expired. Ask for a new one.");
  const member = await staffPhone(db, phone);
  if (!member) throw invalid;
  const challenges = member.isDemo ? await liveDemoChallenges(db, phone, now) : await newestChallenge(db, phone, now);
  const given = Buffer.from(hashCode(phone, code), "hex");
  const challenge = challenges.find((c) => {
    const expected = Buffer.from(c.codeHash, "hex");
    return expected.length === given.length && timingSafeEqual(expected, given);
  });
  if (!challenge) throw invalid;
  const used = await db
    .update(otpChallenges)
    .set({ consumedAt: now })
    .where(and(eq(otpChallenges.id, challenge.id), isNull(otpChallenges.consumedAt)))
    .returning({ id: otpChallenges.id });
  if (used.length === 0) throw invalid;
  const actor = await actorForStaff(db, phone, "phone");
  if (!actor) throw invalid;
  return actor;
}

/** Load the current staff record (role comes from the DB, never from the cookie). */
export async function actorForStaff(db: Db, key: string, by: "id" | "phone" = "id"): Promise<Actor | null> {
  const [m] = await db
    .select()
    .from(staff)
    .where(and(by === "id" ? eq(staff.id, key) : eq(staff.phone, key), eq(staff.active, true)));
  if (!m || !isRole(m.role)) return null;
  return { staffId: m.id, orgId: m.orgId, name: m.name, role: m.role, doctorId: m.doctorId };
}
