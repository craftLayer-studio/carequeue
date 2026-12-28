import { createHash } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createMemoryDb } from "../db/pglite";
import type { Db } from "../db/types";
import * as s from "../db/schema";
import { OTP_MAX_ATTEMPTS, requestOtp, verifyOtp } from "./index";
import { NOW, later, setupClinic } from "./test-clinic";

const REAL_PHONE = "+917000090002";
const DEMO_PHONE = "+917000080002";

let db: Db;

beforeAll(async () => {
  db = await createMemoryDb();
  await setupClinic(db, "org_real", 90000);
  await setupClinic(db, "org_demo", 80000, true);
});

beforeEach(async () => {
  await db.delete(s.otpChallenges);
});

/** A code whose digits the test knows: for a real clinic the app never shows them. */
async function addCode(id: string, code: string, at: Date) {
  await db.insert(s.otpChallenges).values({
    id,
    phone: REAL_PHONE,
    codeHash: createHash("sha256").update(`${REAL_PHONE}:${code}`).digest("hex"),
    expiresAt: new Date(at.getTime() + 5 * 60_000),
    createdAt: at,
  });
}

describe("one-time code on screen", () => {
  it("is shown for the demo clinic's staff only", async () => {
    expect((await requestOtp(db, "70000 80002", NOW)).demoCode).toMatch(/^\d{6}$/);
  });

  it("gives the same reply for a real clinic's staff as for a stranger", async () => {
    const stranger = await requestOtp(db, "9999999999", NOW);
    expect(await requestOtp(db, "70000 90002", NOW)).toEqual(stranger);
    expect(stranger).toEqual({ demoCode: null });
  });
});

describe("checking the code", () => {
  it("signs in once and rejects wrong, reused and expired codes", async () => {
    const { demoCode } = await requestOtp(db, DEMO_PHONE, NOW);
    const wrong = demoCode === "000000" ? "111111" : "000000";
    await expect(verifyOtp(db, DEMO_PHONE, wrong, NOW)).rejects.toThrow(/wrong/);
    expect(await verifyOtp(db, DEMO_PHONE, demoCode!, NOW)).toMatchObject({ role: "receptionist", orgId: "org_demo" });
    await expect(verifyOtp(db, DEMO_PHONE, demoCode!, NOW)).rejects.toThrow(/wrong/);

    const second = await requestOtp(db, DEMO_PHONE, NOW);
    await expect(verifyOtp(db, DEMO_PHONE, second.demoCode!, later(6))).rejects.toThrow(/expired/);
  });

  it("lets two demo visitors sign in with their own codes", async () => {
    const first = await requestOtp(db, DEMO_PHONE, NOW);
    const second = await requestOtp(db, DEMO_PHONE, later(1));
    expect(await verifyOtp(db, DEMO_PHONE, first.demoCode!, later(1))).toMatchObject({ role: "receptionist" });
    expect(await verifyOtp(db, DEMO_PHONE, second.demoCode!, later(1))).toMatchObject({ role: "receptionist" });
  });

  it("accepts only the newest code of a real clinic, also after that one was used", async () => {
    await addCode("otp_old", "111111", NOW);
    await addCode("otp_new", "222222", later(1));
    await expect(verifyOtp(db, REAL_PHONE, "111111", later(1))).rejects.toThrow(/wrong/);
    expect(await verifyOtp(db, REAL_PHONE, "222222", later(1))).toMatchObject({ role: "receptionist", orgId: "org_real" });
    await expect(verifyOtp(db, REAL_PHONE, "111111", later(1))).rejects.toThrow(/wrong/);
  });

  it("counts every guess, also when they arrive together", async () => {
    await addCode("otp_1", "111111", NOW);
    const guesses = await Promise.allSettled(Array.from({ length: 12 }, (_, i) => verifyOtp(db, REAL_PHONE, String(900000 + i), NOW)));
    expect(guesses.every((g) => g.status === "rejected")).toBe(true);
    const [row] = await db.select().from(s.otpChallenges);
    expect(row.attempts).toBe(OTP_MAX_ATTEMPTS);
    await expect(verifyOtp(db, REAL_PHONE, "111111", NOW)).rejects.toThrow(/wrong/);
  });
});
