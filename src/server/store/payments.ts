/**
 * Fee collection. The amount always comes from the doctor's fee on the server.
 *
 * Payment adapter seam: a gateway adapter (e.g. Razorpay) would create an order and confirm by
 * webhook. The MVP uses the free UPI intent path (`upi://pay?...`): the patient pays in any UPI
 * app and the receptionist confirms receipt. Cash is recorded as paid on the spot.
 */
import { and, eq } from "drizzle-orm";
import { buildUpiUri, formatINR, tokenLabel } from "@/domain";
import { appUrl } from "../config";
import type { Db, Tx } from "../db/client";
import { payments, patients, tokens } from "../db/schema";
import type { Actor } from "./auth";
import { audit, getDoctor, getOrg, requirePermission, type Doctor, type Org } from "./clinic";
import { StoreError, notFound } from "./errors";
import { newId } from "./ids";
import { sendTemplate } from "./messaging";

export type Payment = typeof payments.$inferSelect;

export interface PaymentAdapter {
  readonly name: string;
  /** A link the patient opens to pay. */
  paymentLink(org: Org, payment: Payment, doctor: Doctor): string;
}

export const upiIntentAdapter: PaymentAdapter = {
  name: "upi-intent",
  paymentLink(org, payment, doctor) {
    return buildUpiUri({
      vpa: org.upiVpa,
      payeeName: org.upiPayee,
      amount: payment.amountPaise,
      note: `Consultation ${doctor.name}`.slice(0, 50),
      reference: payment.reference,
    });
  },
};

export function upiLinkForPayment(org: Org, payment: Payment, doctor: Doctor): string {
  return upiIntentAdapter.paymentLink(org, payment, doctor);
}

/** Take a token for this transaction, so two taps cannot both collect its fee. */
async function lockTokenForFee(tx: Tx, orgId: string, tokenId: string) {
  const [t] = await tx
    .select()
    .from(tokens)
    .where(and(eq(tokens.orgId, orgId), eq(tokens.id, tokenId)))
    .for("update");
  if (!t) throw notFound("Token");
  return t;
}

/** Start collecting the consultation fee for a token, by UPI (pending) or cash (paid now). */
export async function collectFee(db: Db, actor: Actor, tokenId: string, method: "upi" | "cash", now = new Date()) {
  requirePermission(actor, "payment:collect");
  return db.transaction(async (tx) => {
    const t = await lockTokenForFee(tx, actor.orgId, tokenId);
    if (t.status === "cancelled") throw new StoreError(409, "Token was cancelled");
    const org = await getOrg(tx, actor.orgId);
    const doctor = await getDoctor(tx, actor.orgId, t.doctorId);
    const label = tokenLabel(doctor.tokenPrefix, t.number);
    const [patient] = await tx.select().from(patients).where(eq(patients.id, t.patientId));

    let [payment] = await tx.select().from(payments).where(eq(payments.tokenId, t.id));
    if (payment?.status === "paid") throw new StoreError(409, "Fee already collected for this token");
    if (doctor.feePaise <= 0) throw new StoreError(400, "This doctor has no consultation fee set");

    const isSecondTap = method === "upi" && payment?.method === "upi" && payment.amountPaise === doctor.feePaise;
    if (isSecondTap) {
      return { paymentId: payment.id, status: payment.status, amount: formatINR(payment.amountPaise), upiLink: upiLinkForPayment(org, payment, doctor) };
    }

    if (!payment) {
      [payment] = await tx
        .insert(payments)
        .values({
          id: newId("pay"),
          orgId: actor.orgId,
          tokenId: t.id,
          amountPaise: doctor.feePaise,
          method,
          status: method === "cash" ? "paid" : "pending",
          reference: `CQ${t.day.replace(/-/g, "")}${doctor.tokenPrefix}${t.number}`,
          collectedBy: method === "cash" ? actor.staffId : null,
          createdAt: now,
          paidAt: method === "cash" ? now : null,
        })
        .returning();
    } else {
      [payment] = await tx
        .update(payments)
        .set({
          method,
          amountPaise: doctor.feePaise,
          status: method === "cash" ? "paid" : "pending",
          paidAt: method === "cash" ? now : null,
          collectedBy: method === "cash" ? actor.staffId : null,
        })
        .where(eq(payments.id, payment.id))
        .returning();
    }

    const vars = { clinic: org.name, patient: patient.name, token: label, amount: formatINR(payment.amountPaise) };
    if (method === "upi") {
      await sendTemplate(tx, actor.orgId, patient.contactId, "payment_request", { ...vars, link: `${appUrl()}/s/${t.publicToken}` });
    } else {
      await sendTemplate(tx, actor.orgId, patient.contactId, "payment_receipt", vars);
    }
    await audit(tx, actor, actor.orgId, `payment.${method}`, "payment", payment.id, null, now);
    return {
      paymentId: payment.id,
      status: payment.status,
      amount: formatINR(payment.amountPaise),
      upiLink: method === "upi" ? upiLinkForPayment(org, payment, doctor) : null,
    };
  });
}

/** Receptionist confirms a UPI payment arrived (no gateway webhook in the MVP). */
export async function confirmUpi(db: Db, actor: Actor, tokenId: string, now = new Date()) {
  requirePermission(actor, "payment:collect");
  return db.transaction(async (tx) => {
    const t = await lockTokenForFee(tx, actor.orgId, tokenId);
    const [payment] = await tx.select().from(payments).where(eq(payments.tokenId, t.id));
    if (!payment) throw notFound("Payment");
    if (payment.status === "paid") throw new StoreError(409, "Already marked paid");
    await tx.update(payments).set({ status: "paid", paidAt: now, collectedBy: actor.staffId }).where(eq(payments.id, payment.id));
    const org = await getOrg(tx, actor.orgId);
    const doctor = await getDoctor(tx, actor.orgId, t.doctorId);
    const [patient] = await tx.select().from(patients).where(eq(patients.id, t.patientId));
    await sendTemplate(tx, actor.orgId, patient.contactId, "payment_receipt", {
      clinic: org.name,
      patient: patient.name,
      token: tokenLabel(doctor.tokenPrefix, t.number),
      amount: formatINR(payment.amountPaise),
    });
    await audit(tx, actor, actor.orgId, "payment.confirm_upi", "payment", payment.id, null, now);
    return { status: "paid" as const };
  });
}
