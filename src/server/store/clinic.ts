import { and, asc, eq } from "drizzle-orm";
import { can, tokensClosedMessage, tokenWindow, type DoctorSchedule, type Permission } from "@/domain";
import type { Tx } from "../db/client";
import { auditLog, doctors, orgs } from "../db/schema";
import type { Actor } from "./auth";
import { forbidden, notFound } from "./errors";
import { newId } from "./ids";

export type Org = typeof orgs.$inferSelect;
export type Doctor = typeof doctors.$inferSelect;

export function requirePermission(actor: Actor, permission: Permission): void {
  if (!can(actor.role, permission)) throw forbidden();
}

export async function getOrg(tx: Tx, orgId: string): Promise<Org> {
  const [org] = await tx.select().from(orgs).where(eq(orgs.id, orgId));
  if (!org) throw notFound("Clinic");
  return org;
}

export async function getOrgByQr(tx: Tx, qrToken: string): Promise<Org> {
  const [org] = await tx.select().from(orgs).where(eq(orgs.qrToken, qrToken));
  if (!org) throw notFound("Clinic");
  return org;
}

export async function listDoctors(tx: Tx, orgId: string, activeOnly = true): Promise<Doctor[]> {
  const rows = await tx.select().from(doctors).where(eq(doctors.orgId, orgId)).orderBy(asc(doctors.tokenPrefix));
  return activeOnly ? rows.filter((d) => d.active) : rows;
}

export async function getDoctor(tx: Tx, orgId: string, doctorId: string): Promise<Doctor> {
  const [d] = await tx
    .select()
    .from(doctors)
    .where(and(eq(doctors.orgId, orgId), eq(doctors.id, doctorId)));
  if (!d) throw notFound("Doctor");
  return d;
}

/**
 * Take the doctor's queue for this transaction. Every new number, call and status change holds this
 * lock, so two at the same moment run one after the other. Readers do not wait.
 */
export async function lockDoctor(tx: Tx, orgId: string, doctorId: string): Promise<Doctor> {
  const [d] = await tx
    .select()
    .from(doctors)
    .where(and(eq(doctors.orgId, orgId), eq(doctors.id, doctorId)))
    .for("no key update");
  if (!d) throw notFound("Doctor");
  return d;
}

export const scheduleOf = (d: Doctor): DoctorSchedule => ({ sessions: d.sessions, slotMinutes: d.slotMinutes, weeklyOff: d.weeklyOff });

/**
 * Why a patient cannot take a token by themselves now, or null when they can. The demo clinic is
 * open at any hour, so visitors can try it; its pages say so.
 */
export function tokensClosed(org: Org, doctor: Doctor, now: Date): string | null {
  if (org.isDemo) return null;
  const window = tokenWindow(scheduleOf(doctor), now);
  return window.isOpen ? null : tokensClosedMessage(doctor.name, window, now);
}

/** Public, non-sensitive view of a doctor for patient pages. */
export function publicDoctor(d: Doctor) {
  return {
    id: d.id,
    name: d.name,
    qualification: d.qualification,
    speciality: d.speciality,
    feePaise: d.feePaise,
    tokenPrefix: d.tokenPrefix,
  };
}

/** Public view of the clinic for patient pages. */
export function publicOrg(o: Org) {
  return { name: o.name, kind: o.kind, city: o.city, address: o.address, phone: o.phone, isDemo: o.isDemo };
}

export async function audit(
  tx: Tx,
  actor: Actor | null,
  orgId: string,
  action: string,
  entity: string,
  entityId: string,
  ip: string | null = null,
  at = new Date(),
): Promise<void> {
  await tx.insert(auditLog).values({ id: newId("aud"), orgId, staffId: actor?.staffId ?? null, action, entity, entityId, ip, at });
}
