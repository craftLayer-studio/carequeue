import { describe, expect, it } from "vitest";
import { NO_MEDICAL_ADVICE_FOOTER, TEMPLATES, TEMPLATE_PURPOSE, noticeProblems, renderMessage, waMeLink } from "./messages";

describe("messages", () => {
  it("adds the no-medical-advice footer to service messages", () => {
    const m = renderMessage("token_issued", { clinic: "Demo Clinic", patient: "Ramesh Verma", doctor: "Dr. Mehta", token: "A-04", link: "x" });
    expect(m).toContain("Hi Ramesh,");
    expect(m).toContain("A-04");
    expect(m).toContain(NO_MEDICAL_ADVICE_FOOTER);
  });

  it("adds an opt-out link to reminders and marketing", () => {
    const m = renderMessage("followup_reminder", { clinic: "C", patient: "Asha", doctor: "Dr. Rao", when: "Fri, 28 Nov", link: "l", optOutLink: "https://x/o/abc" });
    expect(m).toContain("Stop these messages: https://x/o/abc");
  });

  it("maps every template to a purpose", () => {
    for (const t of TEMPLATES) expect(TEMPLATE_PURPOSE[t]).toBeDefined();
  });

  it("has no message that asks a patient for a public review", () => {
    expect(TEMPLATES.filter((t) => /review|rating/.test(t))).toEqual([]);
    for (const t of TEMPLATES) {
      expect(renderMessage(t, { clinic: "C", patient: "Asha", text: "Closed on Monday" })).not.toMatch(/review|rating|tell others/i);
    }
  });

  it("states the real number of patients ahead", () => {
    const at = (ahead: number) => renderMessage("turn_three_ahead", { clinic: "C", patient: "Asha", token: "A-04", ahead });
    expect(at(1)).toContain("1 patient is ahead of you");
    expect(at(2)).toContain("2 patients are ahead of you");
    expect(at(3)).toContain("3 patients are ahead of you");
  });

  it("gives every service message the link to the message choices", () => {
    const m = renderMessage("token_issued", { clinic: "C", patient: "Asha", token: "A-04", optOutLink: "https://x/m/abc" });
    expect(m).toContain("Message choices: https://x/m/abc");
  });

  it("blocks offers and medical claims in notices", () => {
    expect(noticeProblems("Free eye check-up camp this Sunday 10 am to 1 pm at the clinic.")).toEqual([]);
    expect(noticeProblems("20% off all consultations this week")).toContain("Clinic notices cannot advertise discounts or offers on medical services");
    expect(noticeProblems("This tablet will cure your diabetes guaranteed").length).toBeGreaterThan(0);
  });

  it("blocks a notice that asks for a public review, not one that mentions a report review", () => {
    for (const text of ["Please review us on Google this week", "Rate us five stars if you liked the visit", "Kindly leave a review for the doctor", "Send your testimonial to the clinic"]) {
      expect(noticeProblems(text)).toContain("Clinic notices cannot ask patients for public reviews");
    }
    expect(noticeProblems("Report review clinic on Saturday, 10 am to 1 pm.")).toEqual([]);
  });

  it("builds wa.me links", () => {
    expect(waMeLink("+919876543210", "hi there")).toBe("https://wa.me/919876543210?text=hi%20there");
  });
});
