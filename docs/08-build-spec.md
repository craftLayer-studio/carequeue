# CareQueue build spec

Written 29 December 2026 from [07 deep research](07-deep-research.md) and the code as it stands. Schema changes are additive. Numbers marked (estimate) are defaults to tune in pilots.

## Gap table

| Need | Evidence in 07 | What the code does today | Gap | Priority |
|---|---|---|---|---|
| No review requests for medical clinics | [Advertising](07-deep-research.md#advertising-and-reviews-new-blocks-a-built-feature) | `sendReviewRequests` in `src/server/store/followups.ts` sends to opted-in patients | Barred by NMC | Must |
| Doctor late, break, gone | [Quotes](07-deep-research.md#what-owners-say) | `positionOf` in `src/domain/queue.ts` returns 0 minutes for the first token with nobody inside; `dueAlerts` then sends "you are next" at issue | No doctor status; false alert | Must |
| Tokens only when the clinic is taking them | [A day](07-deep-research.md#a-day-in-the-business) | `issueToken` checks only `doctor.active`; sessions and weekly off are ignored for walk-ins and QR | A saved QR link gives a token at any hour, from home | Must |
| Fair merge of bookings and walk-ins | [Where we can win](07-deep-research.md#where-we-can-win) | Check-in sets `queuedAt` to now; order is priority then `queuedAt` | Booked patient goes behind all walk-ins; every elderly token jumps all normal ones | Must |
| Honest alert text | [Corrections](07-deep-research.md#what-changed-since-docs04-corrections) | `turn_three_ahead` says 3 ahead when 1 to 3 are ahead | Wrong text | Must |
| Patient out for a test, report review | [Cases](07-deep-research.md#a-day-in-the-business) | "Call next" marks the current token done; done cannot be undone | New token and second fee needed | Must |
| Patient without a mobile; infants; pets | [First hour](07-deep-research.md#the-first-hour) | `validateRegistration` requires an Indian mobile and whole years, letters-only name | Cannot issue a token | Must |
| Two QR joins at once | Code | `issueToken` uses max+1; `joinFromQr` does not retry a unique clash | Second patient gets an error | Must |
| Receipt with registration number, free follow-up, dues | [Rules](07-deep-research.md#record-retention) | One payment per token, fixed doctor fee, no receipt number, no document | No discount, waiver, part payment, procedure or print | Must |
| Daily close and case register | [Form 25](07-deep-research.md#income-tax-daily-case-register) | Dashboard totals for 7 days only | No close, no export | Must |
| Import and export | [First hour](07-deep-research.md#the-first-hour) | None | Both missing | Must |
| Add doctors and staff, weekly off | [First hour](07-deep-research.md#the-first-hour) | `updateDoctor` edits fee, timing and active only | Cannot set up a new clinic | Must |
| Transfer between doctors; bulk handling when a doctor leaves | [Cases](07-deep-research.md#a-day-in-the-business) | Cancel one at a time | No transfer | Should |
| Follow-up "returned" is correct | Code | `issueToken` marks every open follow-up of the patient returned, any doctor, any date | Return figure is inflated | Should |
| Reason field must not collect symptoms | [Safety](07-deep-research.md#safety-what-we-must-not-do) | Free text shown to staff including assistant; seed has "Fever since 2 days" | Replace with fixed visit types | Should |
| Hindi notice and patient pages | [DPDP](07-deep-research.md#health-data-under-the-dpdp-act) | English only | Legal option and usability | Should |
| Message sending without a provider | [WhatsApp](07-deep-research.md#whatsapp-cost-change) | Outbox only; `waMeLink` exists and is unused | Nothing reaches a patient | Must |
| Dental and physio session plans | [Where we can win](07-deep-research.md#where-we-can-win) | Single follow-up date | No session count or lapsed list | Should |
| e-prescription, lab report delivery, ABDM, TV | [Competitors](07-deep-research.md#competitors) | Not built | See not now | Later |

## Build next

Do this first, as a small fix before the features: remove the review request action, `review_request` template use and the review link setting for `kind` of `opd`, `dental`, `lab`; reword the marketing consent to drop "review the clinic" and bump `NOTICE_VERSION`. Keep it off for `physio` and `vet` too until counsel answers. Fix the "3 ahead" text to use the real count. Check: a test shows no role and no clinic kind can queue a `review_request`.

Status, 29 December 2026: this fix is done, without a schema change. Also done: no time and no turn alert until a patient has been called or while the queue stands still, QR tokens only around session hours (demo clinic excepted), and numbering under a lock on the doctor row. The gap table above describes the code before that. Doctor status, late and away are still open.

### 1. Honest queue: sessions, doctor status, late and away

Story: as a patient I see whether the doctor is in and a truthful range for my turn.

Rules:

- A doctor-day has a status: `not_arrived` (default), `in`, `break`, `delayed`, `closed`. Staff set it in one tap. "Call next" sets `in`.
- `delayed` and `break` carry an expected time, chosen as 15, 30, 45, 60 minutes or a clock time.
- QR and booking-day tokens open 60 minutes before a session starts and stop at its end (both (estimate), editable per doctor). Staff can issue at any time. No tokens on weekly off or a closed date.
- Optional token cap per session.
- Before `in`, show no minutes. Show "Doctor not yet arrived. You are number N in line."
- When `in`, show a range: low is `ahead x average`, high is low times 1.4, rounded to 5 minutes (estimate).
- No "next" or "3 ahead" alert unless status is `in`. On the change to `in`, send the due alerts once.
- Show "updated N minutes ago". After 20 minutes with no queue action while `in`, say "The estimate may be out of date" (estimate).
- New token state `away`: keeps its number, is not called. On return it is placed after the next 2 waiting patients (estimate).
- `done` can be undone to `waiting` within 10 minutes, by staff, audited.
- Session end: staff screen lists leftovers with "carry to next session" or "cancel and message". Nothing stays `waiting` after the day.
- Token numbering keeps one series per doctor per day. A unique clash retries up to 3 times.

Data: new `doctor_days` (org_id, doctor_id, day, status, expected_at, updated_at, updated_by); `doctors` add `token_open_before_min`, `session_token_cap`; `tokens` add `session_index`, `away_at`, `status_before`; new `closed_dates` (org_id, doctor_id nullable, day).

Screens: status bar on `/staff`; status banner on `/s/[pt]`; closed message with next opening time on `/q/[qr]`.

Acceptance:

1. With no doctor status, the first token shows no estimate and no "next" alert is queued.
2. A QR join outside the window returns a message with the next opening time and writes nothing.
3. Setting delayed 30 minutes changes the patient status response to show the time.
4. An `away` patient who returns is third in line.
5. Twenty parallel joins give twenty distinct numbers and no error.

### 2. One fair calling order

Story: as a receptionist I call the next patient without arguing about who came first.

Rules:

- Three lines: urgent, priority (elderly, infant, pregnant, disability; chosen by staff), normal. Appointments are a fourth.
- Urgent goes next, always.
- A checked-in appointment is due from 10 minutes before its slot. A due appointment goes before walk-ins, at most 2 in a row, then 1 walk-in (estimate).
- A priority patient goes after at most 2 normal patients, so priority tokens alternate 1 in 3 at the most (estimate).
- An appointment more than 15 minutes late loses its slot right and joins the normal line at check-in time (estimate).
- Staff may "call this one" out of order; it is audited with a fixed reason code.
- The rule is one pure function. The position shown to patients comes from the same function.
- Visit type, chosen at token time: new, follow-up, report review, procedure. The average is kept per doctor per type, falling back to the doctor average. It replaces the free-text reason. No symptom field anywhere.
- Text on patient and staff screens: the safety wording in [07](07-deep-research.md#safety-what-we-must-not-do).

Data: `tokens` add `visit_type`, `priority_reason`, `override_reason`; extend the priority values; `doctors` add `appointments_per_walkin`.

Screens: order preview on `/staff`; a printable "how we call patients" sheet on `/owner/qr`.

Acceptance:

1. A 10:00 booking checked in at 09:55 is called before walk-ins who joined at 09:30, subject to the 2-in-a-row limit.
2. With 5 elderly and 5 normal waiting, a normal patient is called at least every third call.
3. The shown "ahead" count equals the number of calls before that token when nothing changes.
4. An override writes an audit row with the reason.

### 3. Walk-ins without a phone, family, children, pets

Story: as a receptionist I give a token to anyone at the counter in under 15 seconds.

Rules:

- Staff may issue a token with name only. Mobile and age are optional for staff; mobile stays required on QR and booking.
- No mobile: no messages, no consent record; the token can be printed (number, doctor, clinic).
- Staff type-ahead by mobile shows family members to pick.
- Age as years or months, or date of birth; months allowed under 2 years.
- Vet clinics: patient is the pet (name, species); the contact is the owner.
- Consent stays three separate unticked boxes. For a child the screen says the adult is consenting as parent or guardian.

Data: `patients.contact_id` becomes nullable; add `dob`, `age_months`, `species`, `external_id`. `tokens` add `source` (qr, staff, booking).

Screens: walk-in form on `/staff`; print slip.

Acceptance:

1. Staff create a token with name only; the outbox gets no row.
2. A 7-month infant saves and shows as 7 months.
3. Two family members on one mobile stay two patients.
4. QR registration without a mobile is rejected.

### 4. Send by hand with wa.me

Story: as a receptionist I send the token or reminder from the clinic phone with one tap, at no cost.

Rules:

- Every outbox row with consent gets a "Send on WhatsApp" link built by `waMeLink`.
- States: `queued`, `opened` (link tapped), `skipped_no_consent`, `expired`. Never show `sent` for a hand send; we cannot know.
- Turn alerts expire when the token is called.
- A "today's messages" list shows oldest first; follow-up reminders one at a time.
- Messages with a registration number: appointment, receipt.
- Full phone numbers only to receptionist and doctor, as today.

Data: `outbox` add `opened_at`, `opened_by`, `expires_at`, `token_id`.

Screens: send button on `/staff` queue rows and `/staff/outbox`.

Acceptance:

1. No consent, no link.
2. Tapping marks `opened` with the staff id.
3. A "3 ahead" row for a called token is not offered.

### 5. Receipts, dues and evening close

Story: as an owner I know each evening what was charged, collected and owed.

Rules:

- A bill has lines: consultation, procedure, other. Price list per clinic. Server computes totals in paise.
- Free follow-up window: days, default 7 (estimate), per doctor; same patient and doctor. The line shows "follow-up, no fee" and needs no payment.
- Discount or waiver needs a reason; only owner or doctor above 20 percent (estimate).
- Several payments per bill (cash, UPI, card). Balance is a due. No negative balance.
- Receipt numbers are sequential per clinic per financial year, never reused. Cancel keeps the number and a reason.
- Receipt shows clinic, doctor, registration number, patient, lines, mode, date. The clinic marks a line "healthcare, exempt" or taxable; we compute no tax.
- UPI stays `upi://pay` plus staff confirmation; store an optional UTR.
- Close day: expected cash by collector, counted cash, difference with a reason. A closed day is read-only except by the owner, audited.
- Export: daily case register CSV (date, receipt number, patient, service, fee, mode). Label it "check against the notified Form 25".

Data: new `services` (org_id, name, price_paise, active), `bills`, `bill_lines`, `bill_payments`, `day_closes`; `doctors` add `free_followup_days`. Keep the old `payments` table; backfill into bills.

Screens: bill drawer on `/staff`; receipt print page (A4 and 58 mm); `/staff/close`; dues list.

Acceptance:

1. A visit 5 days after a paid consultation is billed at zero; day 8 is billed in full.
2. ₹300 cash on a ₹500 bill leaves a ₹200 due that shows next visit.
3. Parallel receipts never share a number.
4. Every printed receipt contains the registration number.
5. The CSV total equals the close total.

### 6. Import, export and patient requests

Story: as an owner I bring my list in and can always take it out.

Rules:

- CSV up to 5,000 rows and 2 MB (estimate). Columns: name (required), mobile, age or date of birth, gender, last_visit, external_id, doctor.
- Column mapping screen, then a dry run with counts: new, updated, duplicate, rejected with reasons.
- Match on external_id, else mobile plus name. Never overwrite a newer age with an older one.
- No consent is created by import. No message goes to an imported contact until they consent.
- Export all patients, visits, bills and consent as CSV. Owner only, audited, escape cells that start with `=`, `+`, `-` or `@`.
- One patient's records export in one screen, for the 72-hour request rule.
- Export stays available after a plan lapses (ask the shared foundation).

Data: new `import_batches` (org_id, file name, counts, created_by); `patients.import_batch_id`.

Screens: `/owner/data`.

Acceptance:

1. The same file imported twice adds nothing the second time.
2. A bad mobile row is rejected with its row number.
3. An imported contact gets no reminder.
4. A receptionist cannot export.

### 7. Session plans and follow-up list (dental, physio)

Story: as a physiotherapist I see who stopped coming after session 3 of 10.

Rules:

- The practitioner enters total sessions and a gap in days, or a recall date. We suggest neither.
- A completed token linked to the plan counts one session.
- Lapsed: no visit or booking for gap plus 7 days (estimate). The receptionist gets a call or wa.me list; at most 2 reminders.
- "Returned" counts only a visit to the same doctor from 7 days before the due date (estimate). Fix this for plain follow-ups too.
- Messages carry no treatment names or diagnosis.

Data: new `session_plans` (org_id, patient_id, doctor_id, total, done, gap_days, status); `tokens.plan_id`.

Screens: plan box on the patient page; lapsed tab on `/staff/followups`.

Acceptance:

1. The third completed linked token shows 3 of 10.
2. A visit to another doctor does not mark the follow-up returned.
3. A third reminder is not offered.

## First-hour setup for a real business

Steps (target 45 minutes (estimate)):

1. Pick clinic type: opd, dental, physio, lab, vet.
2. Clinic name, address, phone, language (English, Hindi).
3. Each doctor: name, qualification, registration number (required for medical and dental; printed on receipts, per [07](07-deep-research.md#record-retention)), fee, sessions, weekly off.
4. Invite the receptionist (shared foundation). Stay signed in 30 days on the clinic phone (estimate).
5. UPI ID; make a ₹1 test and read the payee name.
6. Print the A4 QR standee and the calling-order sheet.
7. Five practice tokens in a practice mode that is excluded from reports and deleted after.
8. Import patients or skip.

Default data, all (estimate) and editable. Fees are blank: the owner must type them.

| Type | Sessions | Slot | Average minutes | Services | Follow-up default |
|---|---|---|---|---|---|
| opd | 10:00-13:00, 17:00-20:00; Sunday off | 10 min | 7 | Consultation, follow-up, dressing, injection | Free within 7 days |
| dental | 10:00-13:00, 16:00-20:00 | 30 min | 20 | Consultation, cleaning, filling, extraction, root canal sitting | Practitioner sets |
| physio | 09:00-13:00, 16:00-20:00 | 30 min | 30 | Assessment, session, package of 10 | 10 sessions, 2 days apart |
| lab | 07:00-12:00, 16:00-19:00 | 10 min | 5 | Sample collection, report collection | None |
| vet | 10:00-13:00, 17:00-20:00 | 20 min | 15 | Consultation, vaccination, grooming | Vet sets |

Common defaults: token window opens 60 minutes early; priority ratio 1 in 3; bookings 14 days ahead (the current code value); record retention 3 years minimum; patient language follows the clinic.

## Needed from the shared foundation

- A written data processing agreement at sign-up, naming the clinic as data fiduciary.
- Per-clinic "medical practitioner" flag that switches off review and promotional tools everywhere, including shared-core review modules.
- Data export that survives trial end or non-payment, and no sudden lockout.
- Long-lived staff sessions on a shared counter phone, with a quick role switch.
- Audit logs kept at least one year.
- A shared rate limiter. The current one is in memory in `src/server/rate-limit.ts` and does not hold across Workers instances.

## Not now

| Item | Why |
|---|---|
| Review requests, promotional campaigns, offers | Barred for medical practitioners; see 07 |
| Symptom forms, triage, AI scribe, drug suggestions | Safety boundary |
| e-prescription and full EMR | Crowded, and Eka, HealthPlix and DocOn lead with it. Revisit after pilots |
| Lab report upload | Needs file storage, expiry and access design; build with a lab pilot |
| ABDM and ABHA | Not needed to run a queue; certification effort is high |
| Teleconsultation | Separate rules |
| Pharmacy stock, IPD, insurance | Other products; taxable sales need GST work |
| TV display | Competitors have it, so do it soon after item 2; the queue must be honest first |
| Price change | Test ₹699 against ₹399 to ₹499 rivals in pilots before changing anything |
