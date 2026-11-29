import type { SampleRfp } from "./types";

export const crestlineCu: SampleRfp = {
  id: "crestline-loan-origination",
  title: "Digital Loan Origination",
  issuer: "Crestline Federal Credit Union",
  sector: "Financial services",
  blurb:
    "End-to-end digital lending for auto and personal loans, on a tight budget and a 14-week deadline.",
  facts: { budget: "$320k cap", timeline: "14 weeks", standards: "TILA · ECOA · GLBA" },
  text: `REQUEST FOR PROPOSAL
DIGITAL LOAN ORIGINATION FOR CONSUMER LENDING
Crestline Federal Credit Union (fictional organisation for demonstration)

1. INTRODUCTION
Crestline Federal Credit Union serves 96,000 members through 11 branches. We originate about 7,500 auto and personal loans a year, almost all in branch. Applications take a member an average of 52 minutes and decisions take up to 3 business days. Competing fintech lenders decide in minutes, and our loan growth fell 9% last year.

2. SCOPE
Crestline seeks a partner to deliver a digital loan origination experience for auto loans and unsecured personal loans:
2.1 Mobile-first online application completed in under 10 minutes, with save-and-resume.
2.2 Identity verification and KYC/AML checks, including OFAC screening.
2.3 Credit bureau pull (soft pull for pre-qualification, hard pull on application) via our existing bureau contract.
2.4 Automated decisioning using Crestline's credit policy rules, with instant decisions for at least 60% of applications and a manual review queue for the remainder.
2.5 Electronic disclosures and e-signature compliant with the E-SIGN Act, TILA/Regulation Z and ECOA/Regulation B (including adverse action notices).
2.6 Loan booking into our core banking system (Symitar) and funding to the member's share account.
2.7 Loan officer dashboard for the review queue, document requests and pipeline reporting.
2.8 Integration with our online banking for single sign-on by existing members.

3. NON-FUNCTIONAL REQUIREMENTS
3.1 Hosting in a SOC 2 Type II environment; data residency in the United States.
3.2 Compliance with GLBA safeguards and NCUA cybersecurity guidance; annual penetration testing.
3.3 WCAG 2.2 AA accessibility.
3.4 Fair lending: decision rules must be explainable and auditable.

4. TIMELINE
The solution must be live for auto loans by March 31, 2027, which is 14 weeks after the planned contract start of December 21, 2026, to capture the spring car-buying season. Personal loans may follow by June 30, 2027.

5. BUDGET
The Board has approved a maximum of $320,000 for implementation of both loan products, including integrations, testing and training. Proposals above this amount will not be considered.

6. EVALUATION
Proposals will be evaluated on:
- Member experience and speed to decision (30%)
- Compliance and risk management (25%)
- Ability to meet the March 31 deadline (25%)
- Cost (20%)

7. PROPOSAL DUE DATE
Proposals are due by December 7, 2026. Crestline will select a partner by December 14, 2026.

8. TERMS
Fixed price only. The vendor is liable for regulatory fines resulting from defects in delivered compliance functionality, without limit. Crestline will own all intellectual property developed under the contract, including reusable components.`,
};
