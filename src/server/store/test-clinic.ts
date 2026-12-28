/** Test helper: one clinic with two doctors and five staff, and the choices a patient can tick. */
import { istDateTime, type Registration } from "@/domain";
import type { Db } from "../db/types";
import * as s from "../db/schema";
import { actorForStaff, type Actor } from "./index";

// Tuesday 24 Nov 2026, 10:00 IST
export const NOW = istDateTime("2026-11-24", "10:00");
export const later = (min: number) => new Date(NOW.getTime() + min * 60_000);

export const ALL = { service: true, reminders: true, marketing: true };
export const SERVICE_ONLY = { service: true, reminders: false, marketing: false };

export function reg(name: string, phone: string, age = 40): Registration {
  return { name, phone, age, reason: null };
}

export async function setupClinic(database: Db, orgId: string, phoneBase: number, isDemo = false) {
  const qrToken = `qr-${orgId}-0123456789abcdef`;
  await database.insert(s.orgs).values({
    id: orgId,
    name: `Test Clinic ${orgId}`,
    kind: "opd",
    city: "Pune",
    address: "1 Test Road",
    phone: "+917000000100",
    upiVpa: "test.clinic@okdemo",
    upiPayee: "Test Clinic",
    qrToken,
    isDemo,
  });
  await database.insert(s.doctors).values([
    { id: `${orgId}_gp`, orgId, name: "Dr. Neha Joshi", qualification: "MBBS", speciality: "GP", registrationNo: "MMC-1", tokenPrefix: "A", feePaise: 50000, avgConsultMin: 8, slotMinutes: 15, sessions: "09:00-13:00", weeklyOff: 0 },
    { id: `${orgId}_pt`, orgId, name: "Dr. Om Patil", qualification: "BPT", speciality: "Physio", registrationNo: "PT-1", tokenPrefix: "P", feePaise: 70000, avgConsultMin: 20, slotMinutes: 30, sessions: "10:00-12:00", weeklyOff: 0 },
  ]);
  const p = (n: number) => `+9170000${String(phoneBase + n).padStart(5, "0")}`;
  await database.insert(s.staff).values([
    { id: `${orgId}_owner`, orgId, name: "Owner", phone: p(1), role: "owner" },
    { id: `${orgId}_recep`, orgId, name: "Reception", phone: p(2), role: "receptionist" },
    { id: `${orgId}_doc`, orgId, name: "Dr. Neha Joshi", phone: p(3), role: "doctor", doctorId: `${orgId}_gp` },
    { id: `${orgId}_physio`, orgId, name: "Dr. Om Patil", phone: p(4), role: "doctor", doctorId: `${orgId}_pt` },
    { id: `${orgId}_asst`, orgId, name: "Assistant", phone: p(5), role: "assistant" },
  ]);
  return qrToken;
}

export async function clinicActors(db: Db, orgId: string): Promise<Record<"owner" | "recep" | "doctor" | "physio" | "asst", Actor>> {
  const load = async (key: string) => (await actorForStaff(db, `${orgId}_${key}`))!;
  return { owner: await load("owner"), recep: await load("recep"), doctor: await load("doc"), physio: await load("physio"), asst: await load("asst") };
}
