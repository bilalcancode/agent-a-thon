import type { SampleRfp } from "./types";

export const meridianHealth: SampleRfp = {
  id: "meridian-patient-access",
  title: "Digital Patient Access Platform",
  issuer: "Meridian Health Partners",
  sector: "Healthcare",
  blurb:
    "Online scheduling, digital intake and FHIR integration for a 9-hospital network under HIPAA.",
  facts: { budget: "Not disclosed", timeline: "24 + 20 weeks", standards: "HIPAA · FHIR R4" },
  text: `REQUEST FOR PROPOSAL: DIGITAL PATIENT ACCESS PLATFORM
Meridian Health Partners (fictional organisation for demonstration)
RFP reference: MHP-IT-27-003

1 ABOUT MERIDIAN
Meridian Health Partners is a not-for-profit health system operating 9 hospitals and 64 outpatient clinics, with 1.3 million patient visits a year. Our electronic health record (EHR) is Epic. Today, 78% of appointments are booked by phone through a central call centre with an average hold time of 11 minutes, and 23% of new patients arrive without completed intake forms, delaying clinic schedules.

2 PURPOSE
Meridian invites proposals for a Digital Patient Access Platform that allows patients to find care, self-schedule, complete intake and check in digitally, integrated with our EHR.

3 REQUIREMENTS
3.1 Find care. Patients must be able to search providers by specialty, location, language and insurance accepted, and see real-time availability.
3.2 Self-scheduling. Patients must be able to book, reschedule and cancel appointments for eligible visit types, with rules set by each department (for example, new-patient visits requiring referral).
3.3 Digital intake. Pre-visit questionnaires, consent forms with e-signature, insurance card capture by photo, and medical history updates, written back to the patient's chart.
3.4 Check-in and wayfinding. Mobile check-in on arrival with a waiting-list notification and links to campus maps.
3.5 Reminders. SMS and email reminders with confirm/cancel replies; target a 20% reduction in no-shows.
3.6 Languages. English and Spanish at launch; architecture must support adding further languages.
3.7 Staff console. Schedulers must see digital bookings, override rules and manage waitlists.

4 INTEGRATION AND STANDARDS
4.1 Integration with Epic must use HL7 FHIR R4 APIs (Scheduling, Patient, Coverage, QuestionnaireResponse) and SMART on FHIR where applicable.
4.2 The solution shall comply with HIPAA and HITECH. The vendor shall sign a Business Associate Agreement.
4.3 The solution shall hold SOC 2 Type II attestation or achieve it within 12 months of contract.
4.4 Patient-facing interfaces shall conform to WCAG 2.2 AA and Section 1557 language-access requirements.
4.5 Patient identity verification shall support MFA and identity proofing for new accounts.

5 DELIVERY
Phase 1 (scheduling, reminders, find care) is to go live at 3 pilot hospitals within 24 weeks of contract signature. Phase 2 (digital intake, check-in) and system-wide rollout to follow within a further 20 weeks. The vendor must support a 90-day hypercare period after each go-live.

6 COMMERCIALS
Meridian prefers a time-and-materials contract with a not-to-exceed amount for Phases 1 and 2, plus a 3-year managed service option. No budget figure is disclosed; respondents should propose their best value.

7 EVALUATION
- Patient and staff experience (including accessibility): 30%
- Integration approach and technical architecture: 25%
- Security, privacy and compliance: 20%
- Delivery plan and team: 15%
- Total cost of ownership: 10%

8 KEY DATES
- Vendor questions due: December 4, 2026
- Proposals due: January 8, 2027
- Finalist demonstrations: week of February 1, 2027
- Contract signature target: March 15, 2027

9 TERMS
Meridian will own all patient data and configuration. Source code for custom components must be placed in escrow. Service credits apply below 99.5% monthly availability.`,
};
