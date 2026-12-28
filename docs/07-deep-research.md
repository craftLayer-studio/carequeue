# CareQueue deep research

Researched 29 December 2026. Every link was accessed 2026-12-29. "(snippet only)" means the claim was seen in a search result and the page was not opened or refused the fetch. **(estimate)** means our reasoning, not a source. Market size and our own list prices are in [04](04-market-research.md) and [05](05-pricing-and-revenue.md).

## What we learned in ten lines

1. The NMC issued binding advertising guidelines on 6 October 2026. A doctor must not request or share patient reviews for professional promotion ([NMC notice, copy](https://medicaldialogues.in/pdf_upload/2026/10/07/nmc-guidelines-on-ethical-advertising-and-public-communication-478642.pdf)). Our review request button must go for medical clinics.
2. A live token link on WhatsApp is no longer rare. OPDly lists it with a waiting-room TV from ₹499 a month ([OPDly](https://opdly.com/)).
3. Patients distrust a live queue when it stops updating or ignores a late doctor ([Go Token reviews](https://play.google.com/store/apps/details?id=com.gotoken.userapp&gl=IN&hl=en)).
4. Our code gives a wait estimate and a "you are next" alert before the doctor has arrived.
5. A booked patient who checks in goes behind every walk-in already waiting.
6. The three-year record rule in the 2002 ethics code is for indoor patients, not OPD ([IJME copy of the regulations](https://ijme.in/articles/the-indian-medical-council-professional-conduct-etiquette-and-ethics-regulations-2002/?galley=html)).
7. The same code requires the doctor's registration number on money receipts. Our receipt message does not show it.
8. Doctors above ₹1.5 lakh gross receipts must keep a daily case register ([CAclubindia on Form 25](https://www.caclubindia.com/news/form-25-under-income-tax-rules-2026-key-rules-for-medical-professionals-26478.asp)). A queue with fees can produce it.
9. Healthcare and veterinary services are exempt from GST ([consolidated Notification 12/2017](https://gstcouncil.gov.in/sites/default/files/2024-02/12-exemption_cgst-01.04.2019-revised.pdf)).
10. Software owners complain most about lost access, data they cannot export, and support that does not answer.

## A day in the business

No primary study of a small private clinic's front desk was found. The table below is a working model **(estimate)**, built from the sources after it. Confirm it in pilot clinics.

| Time | What happens | Who | Paper today |
|---|---|---|---|
| 30 to 60 minutes before OPD | Patients arrive and take numbers or write names | Compounder or receptionist | Token slips, a name list |
| OPD opens, often late | Doctor arrives; first patients go in | Doctor | None |
| Morning session | Walk-ins get the next number; booked patients, known faces and urgent cases are slotted in by hand | Receptionist | OPD register, fee receipts |
| During consultation | Patients sent for a test return and go in again without a new fee | Doctor, receptionist | Note on the slip |
| Break | Cash counted, or not | Receptionist | Daily sheet |
| Evening session | Often the busier one; numbering restarts or continues by clinic habit | Same | Same |
| Close | Leftover patients seen or told to come tomorrow; cash handed to the doctor | Receptionist, owner | Cash book |

What the sources support:

- First come, first served, with no fixed appointment, is common. "Patients simply form a queue in the waiting room hours before the doctor's arrival" and waits of three to four hours "are not unusual" ([IJME essay, 2007](https://ijme.in/articles/waiting-for-the-doctor/?galley=html)). The essay is old and is opinion.
- Mixed queues: booked patients keep a time band and walk-ins take the next spare token ([DocIndia guide](https://www.docindia.org/guides/manage-clinic-waiting-time-queue/), vendor content). It suggests 30-minute bands with 10 minutes of each hour left open.
- A late doctor should be announced to the next hour's patients (same guide). The IJME author says that in clinics abroad, patients usually wait willingly when the delay is explained.
- Consultation length differs by visit type: the guide quotes 10 to 15 minutes new, 5 to 8 follow-up, 15 to 30 procedure. One rolling average across all types will be wrong.
- Money: the guide's daily routine is a collection report by mode, a cash count and a written reason for any difference, with numbered receipts ([DocIndia billing guide](https://www.docindia.org/guides/clinic-billing-and-gst/)).

Where money leaks **(estimate)**: fees taken without a receipt; "free follow-up" given to people outside the window; procedures done and not billed; dues remembered and not written; follow-up patients who never return. No source gives a rupee figure for any of these. Do not quote one.

Peak season: no reliable source for small clinics was found. Fever and monsoon months are the usual claim **(estimate)**. Measure it from token counts.

Cases a real queue must handle:

| Case | What clinics do **(estimate)** | What a queue must offer |
|---|---|---|
| Emergency at the door | Sent in at once, or sent to hospital | Staff-set urgent flag. The software never decides |
| Elderly, infant, pregnant patient | Moved up, not always to the front | A move rule that does not starve everyone else |
| Doctor late or called away | Receptionist answers "kitna time lagega" | Doctor status with an expected time, shown to patients |
| Two doctors | Separate queues; patients sometimes switch | Transfer a token without losing its place |
| Morning and evening sessions | Separate lists | Session on each token; close leftovers |
| Patient steps out or goes for a test | Held aside | "Away" state and re-entry near the front |
| Patient with no phone | Paper slip | Token by name only, printed or spoken |

## Competitors

A small owner in 2026 meets three kinds: queue-first tools (OPDly, MedPrax), doctor EMRs that added a queue (Eka, HealthPlix, DocOn), and the government's light HMIS. Prices below exclude 18% GST where the vendor says so.

| Product | What it does | Price seen | Free tier or trial | Gap for a small clinic |
|---|---|---|---|---|
| OPDly | Per-doctor tokens, live queue link, TV, billing, pharmacy, lab, IPD | ₹499, ₹799, ₹1,199 a month, billed yearly, plus GST ([site](https://opdly.com/)) | 30 days, no card. Old data moved free | WhatsApp link listed from the ₹799 plan; broad suite, not queue-first |
| MedPrax OPD | Token queue, e-prescription, billing, TV | Free to 150 visits a month; ₹399; ₹999 for 5 doctors ([Capterra](https://www.capterra.in/software/1327366/MedPrax-OPD), snippet only) | Free plan | Very cheap; no reviews found |
| Eka Care | EMR, ABDM, AI scribe, practice management | Pro ₹706 a month billed yearly (₹8,474) or ₹999 monthly; Max ₹1,695; plus GST. WhatsApp integration ₹10,169 one-time ([pricing](https://product.eka.care/practice-management/plan-pricing)) | Trial | Doctor-first; WhatsApp costs extra |
| Healthray | Clinic and hospital software | Clinic ₹499 and ₹699, practice ₹699 and ₹1,299 per user per month, billed yearly ([pricing](https://healthray.com/pricing/)). The same page shows ₹30,000 to ₹54,000 a year per care centre | Trial | Unclear total price; many modules |
| eSushrut@Clinic | Government light HMIS | ₹499 a month for 5 users, ₹299 after discount, ₹50 per extra user ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2278996)) | First 3 months free | Records, not patient waiting |
| Practo Ray | Clinic software beside the Practo marketplace | ₹999 to ₹1,999 a month by term ([04](04-market-research.md), November 2026). [DocIndia](https://www.docindia.org/guides/clinic-management-software-cost-india/) quotes that range plus a 2% payment fee for an unnamed marketplace vendor. Official page refused the fetch | Trial (snippet only) | Price not published; support complaints |
| HealthPlix | Doctor EMR and prescription writer | No current published price found. Reviews report a free plan turning paid | Unclear | See quotes below |
| Drlogy | Clinic and lab software | ₹14,999 a year ([SoftwareSuggest](https://www.softwaresuggest.com/clinic-saas-drlogy)); ₹19,999 elsewhere (snippet only) | Trial disputed between directories | Listings disagree |
| DocOn | Doctor EMR | From ₹6,000 per user a year ([SoftwareSuggest](https://www.softwaresuggest.com/docon/pricing)) | Trial listed | Doctor-only focus |
| Dentee | Dental practice software | Not confirmed | Not checked | Export and support complaints below |

Setup time: only OPDly makes a claim, that reception can start the same day ([OPDly](https://opdly.com/)). No vendor publishes a measured setup time.

Physiotherapy software in India is often priced at ₹800 to ₹2,500 per clinician a month, and flat clinic plans at ₹5,000 to ₹25,000 ([Physitrack](https://www.physitrack.com/insights/physiotherapy-software-pricing-india), a vendor's own guide). For vets, no rupee price list was found.

## What owners say

Quotes are copied from Google Play, lightly cut, with spelling as written. Each app link opens the listing that holds the review. Store pages rotate which reviews they show.

Doctors and clinic staff:

| Quote | Source, date |
|---|---|
| "they suddenly drop pop up message saying your account will be deactivated in 3 days untill you pay ... All the patient data ... is suddenly gone." | [HealthPlix EMR](https://play.google.com/store/apps/details?id=com.healthplix.spot&gl=IN&hl=en), 2 stars, May 2024 |
| "My account access is blocked. This poses a challenge in managing follow up patients." | Same app, 2 stars, January 2025 |
| "am not able to print because of the clumsy and misaligned format" | Same app, 1 star, May 2024 |
| "Age only in years by default, difficulty with infants." | Same app, 2 stars, December 2021 |
| "I have asked them multiple times to export my clinic and patient related data ... they just keep on calling for renewal" | [Dentee](https://play.google.com/store/apps/details?id=com.dentalhub.dentee&gl=IN&hl=en), 1 star, May 2025 |
| "they don't send the data when we need and don't reply" | Same app, 1 star, October 2026 |
| "our staff requires direct onsite assistance from a representative fluent in Kannada" | [Healthray DR](https://play.google.com/store/apps/details?id=com.healthray.doctor&gl=IN&hl=en), 1 star, October 2025 |
| "ABHA linkage is a sham. you will get zero payment" | [EkaDoc](https://play.google.com/store/apps/details?id=eka.care.doctor&gl=IN&hl=en), 3 stars, April 2025 |
| "He is always available and gives solutions to all the problems" (praise for a support person) | Same app, 5 stars, July 2024 |
| "no dedicated helpline number for onboarded doctors, they say just mail and they never reply to that mail" | [Practo Pro](https://play.google.com/store/apps/details?id=com.practo.droid&gl=IN&hl=en), 1 star, October 2026 |
| "SUPPORT STAFF KNOWS MY LOCAL LANGUAGE MY STAFF COULD CLEAR SMALL DOUBTS" (praise) | [Techjockey, HealthPlix](https://www.techjockey.com/reviews/healthplix), undated |

Patients:

| Quote | Source, date |
|---|---|
| "I COULD SEE WAITING TOKENS BUT IT DOESN'T UPDATE COMPLETED TOKEN" | [Go Token](https://play.google.com/store/apps/details?id=com.gotoken.userapp&gl=IN&hl=en), 1 star, August 2025 |
| "my token number is 26 with an expected appointment time of 12:40 PM, but token number 17 is still going on at 1:00 PM" | Same app, 2 stars, August 2025 |
| "ADD NOTIFICATION FOR TIME CHANGE IN EMERGENCY CASES ... UPDATE LIVE STATUS" | Same app, 1 star, November 2025 |
| "My granddaughter's age is 7 months. But the app shows 22Years" | Same app, 5 stars, October 2025 |
| "Very good to avoid bee type que that's prevalent in our hospitals reception counter." | Same app, 5 stars, October 2024 |
| "I reached the clinic on time and saw a closed door" | [Practo](https://play.google.com/store/apps/details?id=com.practo.fabric&gl=IN&hl=en), 1 star, October 2026 |
| "I can't even clearly see the counter and opd token number after booking." | [Eka patient app](https://play.google.com/store/apps/details?id=eka.care&gl=IN&hl=en), 1 star, December 2026 |

Why patients distrust waiting times, from these and the essay above: the number does not move; the estimate is a booking time, not a live one; the doctor is absent and nobody says so; others go in first with no visible reason. The last point is **(estimate)**.

A [Team-BHP thread](https://www.team-bhp.com/forum/shifting-gears/97612-why-do-doctors-make-us-wait-hours-post2268517.html) describes a doctor arriving about 90 minutes late despite appointments (snippet only; the site refused the fetch).

## Rules and tax

### Advertising and reviews (new, blocks a built feature)

From the [NMC guidelines of 6 October 2026](https://medicaldialogues.in/pdf_upload/2026/10/07/nmc-guidelines-on-ethical-advertising-and-public-communication-478642.pdf) (copy of the public notice R-13014/01/2024-Ethics):

- "An RMP shall not request or share patient testimonials, recommendations, endorsements or reviews for professional promotion on social media." Clinics and hospitals also must not solicit fake, paid or misleading reviews.
- WhatsApp and online healthcare platforms are named as advertising media.
- Discounts, coupons, free procedures and similar inducements are barred where they encourage unnecessary care or amount to solicitation. Charges may be stated factually.
- No "best", "No.1" or "top" claims. A clinic may state name, address, services, timings, doctors with qualifications and registration numbers, and fees.
- Penalties run from a warning to removal from the register.

Our reading: the platform must not offer review requests to clinics run by registered medical practitioners. Whether dentists, physiotherapists and vets are covered is a question for counsel; they have their own councils. Google separately bans asking only happy customers and bans incentives ([Maps policy](https://support.google.com/contributionpolicy/answer/7400114?hl=en)). Follow-up reminders to a clinic's own patient are service messages, not advertising **(estimate)**.

### Safety: what we must not do

We do not triage, diagnose, suggest tests or medicines, rank patients by symptoms, or answer medical questions. "Urgent" is a flag a staff member sets; the software never derives it. Do not add a symptom question to any form.

Suggested wording:

| Where | English | Hindi |
|---|---|---|
| Registration and token page | "This is a queue system. It does not give medical advice and does not check how serious a problem is. If this is an emergency, tell the reception now or call 112." | "यह केवल कतार प्रणाली है। यह चिकित्सा सलाह नहीं देती और यह नहीं जाँचती कि समस्या कितनी गंभीर है। आपात स्थिति हो तो तुरंत रिसेप्शन को बताएँ या 112 पर कॉल करें।" |
| Wait estimate | "Estimate only. The doctor may take longer with some patients." | "यह केवल अनुमान है।" |
| Priority on staff screen | "Front-desk order, set by staff. Not a medical assessment." | "स्टाफ़ द्वारा तय क्रम। चिकित्सा आकलन नहीं।" |

### Health data under the DPDP Act

- Notice must be available in English or any Eighth Schedule language (section 5(3), [DPDP Act](https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf)). Ours is English only.
- A clinical establishment or healthcare professional may process a child's data without the usual parental-consent rule, only as far as needed to give health services to the child ([Fourth Schedule](https://www.dpdpa.com/schedule/schedule4.html)). Review messages and clinic news to children fall outside that.
- Security duties include access logs kept one year (Rule 6, [copy](https://dpdpa.com/dpdparules/rule6.html)); in force 13 May 2027. Rule 8(3) also sets a one-year minimum for data and processing logs, for the Seventh Schedule purposes ([Rule 8](https://dpdpa.com/dpdparules/rule8.html)).
- Penalties reach ₹250 crore for failing reasonable security ([PIB](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf)).
- The clinic is the data fiduciary and CareQueue the processor. A written contract is needed (shared foundation).

### Record retention

| Record | Rule | Source |
|---|---|---|
| Indoor patient records | 3 years from start of treatment | Regulation 1.3.1, [2002 code](https://ijme.in/articles/the-indian-medical-council-professional-conduct-etiquette-and-ethics-regulations-2002/?galley=html) |
| Records requested by patient | Issue within 72 hours | Regulation 1.3.2, same |
| Medical certificates issued | Keep a register | Regulation 1.3.3, same |
| Registration number | On the clinic wall, prescriptions, certificates and money receipts | Regulation 1.4.1, same |
| Consultation-only clinic, central minimum standard | Keep medical records; records and statistics "for at least 3 or 5 years or in accordance with CEA act rules" | [CEA/Clinic-008](https://clinicalestablishments.mohfw.gov.in/sites/default/files/2022-06/9361.pdf) |

The 2023 NMC conduct regulations were put in abeyance in August 2023, so the 2002 code applies ([Medical Dialogues](https://medicaldialogues.in/health-news/nmc/breaking-news-nmc-puts-its-controversial-registered-medical-practitioner-professional-conduct-regulations-2023-put-on-hold-116314), snippet only). Default for the product: keep visit and payment records at least 3 years and let the owner choose longer **(estimate)**; confirm by state.

### Clinical Establishments Act registers

The Act applies only in states that have it or adopted it; counts differ between official documents, and many states have their own law ([rules page](https://clinicalestablishments.mohfw.gov.in/en/rules-central-state-and-uts-combine-), snippet only). The central minimum standards require patient records and periodic health statistics to district authorities. We found no mandated OPD register column format. Offer a plain register export and let the clinic check its state rule.

### Income tax daily case register

Form 25 under the Income-tax Rules 2026 replaces Form 3C. Medical practitioners with gross receipts above ₹1.5 lakh in any of the three preceding years must keep it daily ([CAclubindia](https://www.caclubindia.com/news/form-25-under-income-tax-rules-2026-key-rules-for-medical-professionals-26478.asp)). Draft columns cover patient name, service, fee received and date ([draft form](https://incometaxindia.gov.in/Documents/Draft-Income-tax-Forms-2026/Draft%20Form%20No.%2025.pdf), snippet only). Read the notified form before building the export.

### GST

- Entry 74 of Notification 12/2017: health care services by a clinical establishment, authorised medical practitioner or para-medics, nil rate.
- Entry 46: services by a veterinary clinic for health care of animals or birds, nil rate.
- Both in the [consolidated notification](https://gstcouncil.gov.in/sites/default/files/2024-02/12-exemption_cgst-01.04.2019-revised.pdf) (the copy is consolidated to 2019; check later amendments).
- Pharmacy sales and cosmetic procedures can be taxable ([DocIndia](https://www.docindia.org/guides/clinic-billing-and-gst/), secondary). We do not compute GST. We label a receipt line as "healthcare, exempt" only when the clinic says so.

### ABDM and ABHA

- Joining is open to public and private facilities; we found no mandate for small private clinics ([PIB, July 2026](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/jul/doc202676912801.pdf)).
- ABDM's Scan and Share already issues a queue token from a QR scan; over 23.21 crore tokens had been issued by 18 June 2026 (same document). This is mostly a public hospital flow **(estimate)**.
- Digital Solution Companies had been paid over ₹26 crore under the incentive scheme (same document). One owner calls the promised payment a sham (quote above).
- A small clinic does not need ABHA to run a queue. Keep it optional and later.

### Telemedicine Practice Guidelines 2020

The registration number must show on prescriptions, electronic communication including WhatsApp, and receipts (section 3.2.5, [guidelines](https://esanjeevani.mohfw.gov.in/assets/guidelines/Telemedicine_Practice_Guidelines.pdf)). Teleconsultation also needs age checks, consent and record keeping. We do not build teleconsultation.

### WhatsApp cost change

From 1 October 2026 Meta charges ₹0.115 per utility message in India, including inside the 24-hour window, and service replies beyond 1,000 a month per number ([Business Standard](https://www.business-standard.com/world-news/whatsapp-business-pricing-changes-from-today-what-indian-firms-should-know-126100100165_1.html)). One reseller shows ₹0.145 (snippet only). The free interim path is a `wa.me/91XXXXXXXXXX?text=` link the receptionist taps ([WhatsApp help](https://faq.whatsapp.com/5913398998672934/)). It sends from the clinic's phone, one at a time.

## The first hour

What a new owner must do **(estimate)**:

1. Add doctors: name, registration number, fee, sessions, weekly off.
2. Add the receptionist's login on the clinic phone.
3. Enter the UPI ID and test a ₹1 payment to see the payee name.
4. Print the QR standee on an ordinary A4 printer.
5. Run five test tokens with the receptionist, then delete them.
6. Import old patients, or skip.

Why they drop out, with the evidence:

| Reason | Evidence |
|---|---|
| Cannot get old data in or their own data out | Dentee export complaints; OPDly offers free data moving, so buyers ask for it |
| Printing does not match their paper | HealthPlix print complaint |
| Staff cannot get help in their language | Healthray Kannada request; Techjockey praise for local-language support |
| Repeated logins on the staff phone | "need to login several times" ([Healthray DR](https://play.google.com/store/apps/details?id=com.healthray.doctor&gl=IN&hl=en), October 2026) |
| Fear of a surprise paywall | HealthPlix reviews |
| Receptionist keeps paper in parallel | [03 risks](03-pros-cons-risks.md) **(estimate)** |

Patient import: no public export template for Practo Ray or other Indian clinic software was found. We need our own CSV with column mapping: name, mobile, age or date of birth, gender, last visit date, external ID, doctor. Expect missing mobiles, shared family mobiles, ages typed once years ago, and text such as "7m". Imported patients have given us no consent, so they get no messages until they tick at their next visit **(estimate)**.

## What this means for the first release

| Finding | Product consequence |
|---|---|
| Review requests barred | Remove before any clinic signs up |
| Queue tools are cheap and common | Compete on truth of the wait and fairness of the order, not on having a token |
| Doctor lateness is invisible | Doctor status comes before any new module |
| Owners fear lockout | Export and no sudden block are selling points |
| No provider account yet | `wa.me` sends and staff-confirmed UPI must work end to end |
| Records and tax duties are real | Receipts with registration number and a daily register export |

Open questions for pilot clinics:

1. How many tokens a day are walk-ins, bookings and urgent cases?
2. Who calls the next patient: the doctor, the compounder or the receptionist?
3. What is the free follow-up window, and who decides an exception?
4. Does the morning numbering continue into the evening?
5. Will the receptionist tap "send" for each WhatsApp message, or only for turn alerts?

## Where we can win

1. **An honest queue.** Show "doctor not yet arrived", "running late, expected 6:30", breaks and the last update time. Give a range, not one number. The complaints above are about stale or false status, and we found no listing that leads on this **(estimate)**.
2. **A visible fair-order rule.** Walk-ins, bookings, urgent and elderly patients merged by one rule the clinic can print on a board. Patients see why their position changed. No competitor page we opened describes its ordering rule.
3. **The evening close.** Cash and UPI against receipts, dues, and a daily case register export. It uses data the queue already has and answers a legal duty.
4. **No lock-in.** One-tap CSV export of everything, on every plan, including after a trial ends. This answers the strongest complaints found.

Recall in dental and physiotherapy: the practitioner sets the interval or the session count; we only count, remind and show who has stopped coming. No reliable Indian dropout rate for physiotherapy or dental sessions was found, so make no claim about one.

## What changed since docs/04 (corrections)

| Earlier statement | Correction |
|---|---|
| Review requests are a P0 feature, "configurable per speciality" (docs 01, 02, 05, 06) | Barred for registered medical practitioners since 6 October 2026. Remove the pitch and the "10 to 20 reviews" line |
| OPD records: 3 years under the 2002 regulations (docs 04, AGENTS.md) | 1.3.1 covers indoor patients. A central minimum standard says 3 or 5 years |
| WhatsApp service replies within 24 hours are free (docs 04, 05) | Ended 1 October 2026, beyond 1,000 a month; utility messages are now charged inside the window too |
| Competitor band starts at ₹499 and our queue is distinct | OPDly (₹499) and MedPrax (free, ₹399) sell token queues. Our ₹699 Token tier has no price edge |
| Eka Care Plus ₹9,999, Pro ₹14,999 a year | Current page: Pro ₹8,474, Max ₹20,338 a year |
| Healthray from ₹499 per user (₹30,000 a year) | Still shown; practice plans are ₹699 and ₹1,299 |
| DocOn about $67 per user a year | Same directory now shows ₹6,000 |
| eSushrut ₹299 effective | Confirmed |
| Children's data exemption "verify scope" | Fourth Schedule read: limited to health services for the child |
| README says every service message carries the no-advice footer | True in code. The "3 patients are ahead" alert is also sent when 1 or 2 are ahead, which is wrong |

## Sources not reachable

- Team-BHP thread, Dawn article, Capterra review pages, SaaSworthy, GoodFirms, SourceForge: refused the fetch.
- practo.com Ray page refused the fetch; FitGap's Ray page is gone.
- NMC's own page for the 2002 regulations returned an error; the IJME and Indian Kanoon copies were used. The 2026 advertising guidelines were read from a Medical Dialogues copy of the notice.
- The notified Income-tax Form 25 did not load.
- No Reddit threads, owner interviews or YouTube reviews were retrieved.
- No verified data on peak season, money leakage, or physiotherapy and dental dropout in India.
