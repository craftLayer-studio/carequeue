import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { and, eq, sql } from "drizzle-orm";
import { formatIstTime, istDateTime } from "@/domain";
import { createMemoryDb } from "../db/pglite";
import type { Db } from "../db/types";
import * as s from "../db/schema";
import {
  addWalkIn,
  appointmentStatus,
  bookAppointment,
  bookingInfo,
  callNext,
  checkInByPatient,
  collectFee,
  confirmUpi,
  joinFromQr,
  prefsByToken,
  sendDueReminders,
  setConsentAtDesk,
  setFollowUp,
  staffAppointmentAction,
  staffQueues,
  tokenStatus,
  viewPatient,
} from "./index";
import { ALL, NOW, SERVICE_ONLY, clinicActors, later, reg, setupClinic } from "./test-clinic";

let db: Db;
let org: string;
let gp: string;
let qr: string;
let actors: Awaited<ReturnType<typeof clinicActors>>;
let n = 0;

beforeAll(async () => {
  db = await createMemoryDb();
});

/** A fresh clinic for each test in one database. */
beforeEach(async () => {
  n += 1;
  org = `org_${n}`;
  gp = `${org}_gp`;
  qr = await setupClinic(db, org, n * 100);
  actors = await clinicActors(db, org);
});

const join = (name: string, phone: string, at = NOW, consent = SERVICE_ONLY, doctorId = gp) =>
  joinFromQr(db, qr, { doctorId, registration: reg(name, phone), consent }, at);
const tokensOf = (orgId = org) => db.select().from(s.tokens).where(eq(s.tokens.orgId, orgId));
const contactsOf = () => db.select().from(s.contacts).where(eq(s.contacts.orgId, org));
const outboxFor = (template: string) => db.select().from(s.outbox).where(and(eq(s.outbox.orgId, org), eq(s.outbox.template, template)));
const letter = (i: number) => String.fromCharCode(65 + i);

describe("QR tokens only around the doctor's sessions", () => {
  it("refuses outside the hours, names the opening time and writes nothing", async () => {
    const nextOpen = formatIstTime(istDateTime("2026-11-25", "08:00"));
    await expect(join("Asha Rao", "9876500001", istDateTime("2026-11-24", "22:00"))).rejects.toThrow(`Tokens open at ${nextOpen} on Wed, 25 Nov`);
    await expect(join("Asha Rao", "9876500001", istDateTime("2026-11-24", "06:00"))).rejects.toThrow(`Tokens open at ${nextOpen} today`);
    await expect(join("Asha Rao", "9876500001", istDateTime("2026-11-29", "10:00"))).rejects.toThrow(/on Mon, 30 Nov/);
    expect(await tokensOf()).toEqual([]);
    expect(await contactsOf()).toEqual([]);
  });

  it("opens an hour before the session and lets staff add a patient at any time", async () => {
    await join("Asha Rao", "9876500001", istDateTime("2026-11-24", "08:00"));
    const night = istDateTime("2026-11-24", "22:00");
    expect(await addWalkIn(db, actors.recep, { doctorId: gp, registration: reg("Late Patient", "9876500002"), consent: SERVICE_ONLY }, night)).toMatchObject({ created: true });
  });

  it("tells the QR page which doctors are closed", async () => {
    const info = await bookingInfo(db, qr, istDateTime("2026-11-24", "12:30"));
    expect(info.doctors.map((d) => [d.tokenPrefix, d.tokensClosed === null])).toEqual([["A", true], ["P", false]]);
    expect(info.doctors[1].tokensClosed).toMatch(/Dr\. Om Patil is not taking tokens now/);
  });

  it("keeps the demo clinic open at any hour", async () => {
    const demoQr = await setupClinic(db, `${org}_demo`, 50_000 + n * 100, true);
    const night = istDateTime("2026-11-29", "02:00");
    expect((await bookingInfo(db, demoQr, night)).doctors.every((d) => d.tokensClosed === null)).toBe(true);
    await joinFromQr(db, demoQr, { doctorId: `${org}_demo_gp`, registration: reg("Asha Rao", "9876500001"), consent: SERVICE_ONLY }, night);
    expect(await tokensOf(`${org}_demo`)).toHaveLength(1);
  });

  it("holds the same hours for a patient's own check-in, not for the reception", async () => {
    const { publicToken } = await bookAppointment(db, qr, { doctorId: gp, startsAt: istDateTime("2026-11-25", "10:30"), registration: reg("Divya Shah", "9876544444"), consent: SERVICE_ONLY }, NOW);
    const early = istDateTime("2026-11-25", "05:00");
    await expect(checkInByPatient(db, publicToken, early)).rejects.toThrow(/Tokens open at/);
    expect((await appointmentStatus(db, publicToken, early)).appointment.status).toBe("booked");
    const [a] = await db.select().from(s.appointments).where(eq(s.appointments.publicToken, publicToken));
    expect(await staffAppointmentAction(db, actors.recep, a.id, "check_in", early)).toMatchObject({ token: "A-01" });
  });
});

describe("a doctor who runs late", () => {
  it("lets a booked patient check in after the session's end, but not before a later session opens", async () => {
    await db.update(s.doctors).set({ sessions: "09:00-13:00,16:00-19:00" }).where(eq(s.doctors.id, gp));
    const at = (time: string) => istDateTime("2026-11-25", time);
    const book = async (time: string, name: string, phone: string) =>
      (await bookAppointment(db, qr, { doctorId: gp, startsAt: at(time), registration: reg(name, phone), consent: SERVICE_ONLY }, NOW)).publicToken;
    const morning = await book("12:30", "Divya Shah", "9876544444");
    const evening = await book("16:30", "Ravi Kumar", "9876500002");
    await expect(join("Asha Rao", "9876500001", at("13:20"))).rejects.toThrow(/Tokens open at/);
    await expect(checkInByPatient(db, evening, at("13:20"))).rejects.toThrow(/Tokens open at/);
    expect((await checkInByPatient(db, morning, at("13:20"))).statusPath).toMatch(/^\/s\//);
  });
});

describe("message choices changed at the desk", () => {
  it("records what the patient asked for, once, and only for roles that may", async () => {
    await join("Asha Rao", "9876500001", NOW, ALL);
    const [p] = await db.select().from(s.patients).where(eq(s.patients.orgId, org));
    expect(await setConsentAtDesk(db, actors.recep, p.id, { marketing: false }, later(1))).toEqual({ ...ALL, marketing: false });
    await setConsentAtDesk(db, actors.recep, p.id, { marketing: false }, later(2));
    const rows = await db.select().from(s.consentRecords).where(and(eq(s.consentRecords.orgId, org), eq(s.consentRecords.channel, "staff")));
    expect(rows.map((r) => [r.purpose, r.granted])).toEqual([["marketing", false]]);
    await expect(setConsentAtDesk(db, { ...actors.recep, role: "assistant" }, p.id, { marketing: true }, later(3))).rejects.toMatchObject({ status: 403 });
    await expect(setConsentAtDesk(db, { ...actors.recep, orgId: "org_1x" }, p.id, { marketing: true }, later(3))).rejects.toMatchObject({ status: 404 });
  });
});

describe("token numbers", () => {
  it("gives twenty people who scan at once twenty different numbers and no error", async () => {
    const done = await Promise.allSettled(Array.from({ length: 20 }, (_, i) => join(`Patient ${letter(i)}`, `98765010${10 + i}`)));
    expect(done.filter((d) => d.status === "rejected")).toEqual([]);
    const numbers = (await tokensOf()).map((t) => t.number).sort((a, b) => a - b);
    expect(numbers).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });

  it("shares one series between the QR, the desk and check-in when they arrive together", async () => {
    const { publicToken } = await bookAppointment(db, qr, { doctorId: gp, startsAt: istDateTime("2026-11-24", "10:30"), registration: reg("Divya Shah", "9876544444"), consent: SERVICE_ONLY }, NOW);
    await Promise.all([
      join("Asha Rao", "9876500001"),
      addWalkIn(db, actors.recep, { doctorId: gp, registration: reg("Ravi Kumar", "9876500002"), consent: SERVICE_ONLY }, NOW),
      checkInByPatient(db, publicToken, NOW),
      join("Seema Das", "9876500003"),
    ]);
    expect((await tokensOf()).map((t) => t.number).sort()).toEqual([1, 2, 3, 4]);
  });

  // PGlite runs one transaction at a time, so the tests above would pass without a lock. This one looks
  // at the row itself: a locked row carries the id of the transaction that holds it.
  it("holds the doctor's row while it writes the number", async () => {
    await db.execute(sql`CREATE TABLE lock_probe (held boolean)`);
    await db.execute(sql`
      CREATE FUNCTION probe_doctor_lock() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        INSERT INTO lock_probe SELECT d.xmax = pg_current_xact_id()::xid FROM doctors d WHERE d.id = NEW.doctor_id;
        RETURN NEW;
      END $$`);
    await db.execute(sql`CREATE TRIGGER probe BEFORE INSERT ON tokens FOR EACH ROW EXECUTE FUNCTION probe_doctor_lock()`);
    try {
      await join("Asha Rao", "9876500001");
      await addWalkIn(db, actors.recep, { doctorId: gp, registration: reg("Ravi Kumar", "9876500002"), consent: SERVICE_ONLY }, NOW);
      const probe = (await db.execute(sql`SELECT held FROM lock_probe`)) as unknown as { rows: { held: boolean }[] };
      expect(probe.rows).toEqual([{ held: true }, { held: true }]);
    } finally {
      await db.execute(sql`DROP TRIGGER probe ON tokens`);
      await db.execute(sql`DROP FUNCTION probe_doctor_lock()`);
      await db.execute(sql`DROP TABLE lock_probe`);
    }
  });
});

describe("no promise before the doctor starts", () => {
  it("shows the place and the session time, but no minutes and no alert, until someone is called", async () => {
    const early = istDateTime("2026-11-24", "08:30");
    const { publicToken } = await join("Asha Rao", "9876500001", early);
    expect((await tokenStatus(db, publicToken, early)).token).toMatchObject({
      ahead: 0,
      etaMinutes: null,
      pace: "not_started",
      sessionStartsAt: istDateTime("2026-11-24", "09:00").getTime(),
    });
    expect(await outboxFor("turn_next")).toEqual([]);
  });

  it("prepares no turn alert for a patient who joins after the queue has stopped", async () => {
    await join("Asha Rao", "9876500001");
    await callNext(db, actors.recep, gp, later(1));
    const { publicToken } = await join("Ravi Kumar", "9876500002", later(120));
    expect(await outboxFor("turn_next")).toEqual([]);
    expect((await tokenStatus(db, publicToken, later(120))).token).toMatchObject({ pace: "paused", etaMinutes: null, lastMoveAt: later(1).getTime() });
  });

  it("gives no place in line for a token of another day", async () => {
    const { publicToken } = await join("Asha Rao", "9876500001");
    const nextDay = istDateTime("2026-11-25", "10:00");
    expect((await tokenStatus(db, publicToken, nextDay)).token).toMatchObject({ isToday: false, ahead: null, etaMinutes: null });
  });
});

describe("a typed name and phone prove nothing", () => {
  it("shows nothing about other patients on the token page", async () => {
    await joinFromQr(db, qr, { doctorId: gp, registration: { ...reg("Kamla Devi", "9876522222"), reason: "Report review" }, consent: ALL }, NOW);
    await callNext(db, actors.recep, gp, later(1));
    await joinFromQr(db, qr, { doctorId: gp, registration: { ...reg("Harish Rao", "9876533333"), reason: "Dressing" }, consent: ALL }, later(1));
    const { publicToken } = await join("Asha Kamat", "9876522222", later(2));
    const page = JSON.stringify(await tokenStatus(db, publicToken, later(3)));
    expect(page).toContain("Asha");
    expect(page).not.toMatch(/Kamla|Devi|Harish|Rao|98765|22222|33333|Report review|Dressing/);
  });

  it("does not hand out the token of a patient who is already in line", async () => {
    const mine = await join("Asha Rao", "9876500001");
    const again = await join("Asha Rao", "9876500001", later(1)).catch((e: unknown) => e);
    expect(again).toMatchObject({ status: 409 });
    expect(String(again) + JSON.stringify(again)).not.toContain(mine.publicToken);
    expect(await tokensOf()).toHaveLength(1);
    // The reception knows the patient in person and gets the same token back.
    expect(await addWalkIn(db, actors.recep, { doctorId: gp, registration: reg("Asha Rao", "9876500001"), consent: SERVICE_ONLY }, later(2))).toMatchObject({
      created: false,
      publicToken: mine.publicToken,
    });
  });

  it("does not reach that token through an appointment made in the same name", async () => {
    await join("Asha Rao", "9876500001");
    const { publicToken } = await bookAppointment(db, qr, { doctorId: gp, startsAt: istDateTime("2026-11-24", "11:00"), registration: reg("Asha Rao", "9876500001"), consent: SERVICE_ONLY }, NOW);
    await expect(checkInByPatient(db, publicToken, later(5))).rejects.toMatchObject({ status: 409 });
    expect((await appointmentStatus(db, publicToken, later(5))).tokenLink).toBeNull();
  });

  it("gives the message choices link only to the registration that first saved the number", async () => {
    const first = await join("Asha Rao", "9876500001");
    const link = (await tokenStatus(db, first.publicToken, NOW)).prefsToken;
    expect(link).not.toBeNull();
    const second = await join("Someone Else", "9876500001", later(1));
    expect((await tokenStatus(db, second.publicToken, later(1))).prefsToken).toBeNull();
    const booked = await bookAppointment(db, qr, { doctorId: gp, startsAt: istDateTime("2026-11-25", "10:30"), registration: reg("Third Person", "9876500001"), consent: SERVICE_ONLY }, later(2));
    expect((await appointmentStatus(db, booked.publicToken, later(2))).prefsToken).toBeNull();
    expect(Object.keys(await prefsByToken(db, link!))).not.toContain("names");
  });

  it("keeps the age and the message choices that are on file", async () => {
    await join("Asha Rao", "9876500001", NOW, { service: true, reminders: true, marketing: false });
    await joinFromQr(db, qr, { doctorId: `${org}_pt`, registration: reg("Asha Rao", "9876500001", 99), consent: { service: true, reminders: false, marketing: true } }, later(1));
    const [p] = await db.select().from(s.patients).where(eq(s.patients.orgId, org));
    expect(p.age).toBe(40);
    const record = await viewPatient(db, actors.recep, p.id, null, later(2));
    expect(record.consent).toEqual({ service: true, reminders: true, marketing: false });
    expect(record.consentLedger).toHaveLength(3);
  });

  it("lets the reception correct both in person", async () => {
    await join("Asha Rao", "9876500001");
    await addWalkIn(db, actors.recep, { doctorId: `${org}_pt`, registration: reg("Asha Rao", "9876500001", 41), consent: ALL }, later(1));
    const [p] = await db.select().from(s.patients).where(eq(s.patients.orgId, org));
    expect(p.age).toBe(41);
    expect((await viewPatient(db, actors.recep, p.id, null, later(2))).consent).toEqual(ALL);
  });
});

describe("two taps", () => {
  it("call one patient, not two", async () => {
    await join("Asha Rao", "9876500001");
    await join("Ravi Kumar", "9876500002");
    await join("Seema Das", "9876500003");
    const tap = async (seen: string | null) => (await callNext(db, actors.recep, gp, later(5), seen)).called;
    expect(await Promise.all([tap(null), tap(null)])).toEqual(["A-01", "A-01"]);
    const inside = (await staffQueues(db, actors.recep, later(5))).queues[0].current!;
    expect(await Promise.all([tap(inside.id), tap(inside.id)])).toEqual(["A-02", "A-02"]);
    const q = (await staffQueues(db, actors.recep, later(6))).queues[0];
    expect(q.waiting.map((t) => t.label)).toEqual(["A-03"]);
  });

  it("collect a fee once, with one receipt", async () => {
    const { publicToken } = await join("Asha Rao", "9876500001");
    const [t] = await db.select().from(s.tokens).where(eq(s.tokens.publicToken, publicToken));
    const upi = await Promise.all([collectFee(db, actors.recep, t.id, "upi", NOW), collectFee(db, actors.recep, t.id, "upi", NOW)]);
    expect(upi[0].paymentId).toBe(upi[1].paymentId);
    expect(await outboxFor("payment_request")).toHaveLength(1);
    const paid = await Promise.allSettled([confirmUpi(db, actors.recep, t.id, NOW), confirmUpi(db, actors.recep, t.id, NOW), collectFee(db, actors.recep, t.id, "cash", NOW)]);
    expect(paid.map((c) => c.status)).toEqual(["fulfilled", "rejected", "rejected"]);
    expect(await outboxFor("payment_receipt")).toHaveLength(1);
  });

  it("prepare each reminder once", async () => {
    const { publicToken } = await join("Asha Rao", "9876500001", NOW, ALL);
    const [t] = await db.select().from(s.tokens).where(eq(s.tokens.publicToken, publicToken));
    await setFollowUp(db, actors.doctor, t.patientId, gp, "2026-11-25", NOW);
    await Promise.all([sendDueReminders(db, actors.recep, NOW), sendDueReminders(db, actors.recep, NOW)]);
    expect(await outboxFor("followup_reminder")).toHaveLength(1);
  });
});

describe("public reviews", () => {
  it("cannot be asked for by any role, and an old row stays readable", async () => {
    const store = await import("./index");
    expect(Object.keys(store).filter((k) => /review/i.test(k))).toEqual([]);
    await db.insert(s.outbox).values({
      id: `msg_${org}`,
      orgId: org,
      channel: "whatsapp",
      toPhone: "+919876500001",
      template: "review_request",
      purpose: "marketing",
      body: "Old text",
      status: "sent",
      adapter: "simulated-whatsapp",
    });
    expect(await store.listOutbox(db, actors.recep)).toMatchObject([{ template: "review_request", body: "Old text" }]);
    expect(JSON.stringify(await store.settings(db, actors.owner))).not.toMatch(/review/i);
  });
});
