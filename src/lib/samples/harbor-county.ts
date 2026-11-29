import type { SampleRfp } from "./types";

export const harborCounty: SampleRfp = {
  id: "harbor-county-permits",
  title: "Permitting & Licensing Modernization",
  issuer: "Harbor County Department of Development Services",
  sector: "Local government",
  blurb:
    "Replace a 1990s mainframe permit system with a citizen portal and staff workflow, in 9 months.",
  facts: { budget: "$1.45M cap", timeline: "37 weeks", standards: "FedRAMP · WCAG 2.2" },
  text: `REQUEST FOR PROPOSAL No. HC-DDS-2026-014
PERMITTING & LICENSING MODERNIZATION
Issued by: Harbor County Department of Development Services (fictional organisation for demonstration)
Issue date: November 2, 2026

1 BACKGROUND
Harbor County serves approximately 410,000 residents across four coastal municipalities. The Department of Development Services (DDS) issues roughly 38,000 building, electrical, plumbing and business permits each year. Permits are processed in "PermitTrack", a COBOL application on an IBM mainframe installed in 1997. Applicants must submit paper forms or PDF attachments by email; average time from application to issuance is 41 days. The vendor who maintains PermitTrack will end support on December 31, 2027.

2 OBJECTIVES
The County seeks a vendor to design, build and deploy a modern permitting and licensing platform that:
a) lets residents and contractors apply, upload plans, pay fees and track status online;
b) gives DDS staff a configurable review workflow with plan-review routing, inspections scheduling and conditions of approval;
c) reduces average time-to-issue to under 15 days;
d) retires PermitTrack without loss of historical records.

3 SCOPE OF WORK
3.1 Citizen and contractor portal. Responsive web portal for account registration, guided applications for the 12 highest-volume permit types, document upload (plans up to 200 MB), online fee payment and real-time status tracking with email and SMS notifications.
3.2 Staff workflow. Configurable workflow engine allowing DDS administrators to change routing rules, review checklists and fee schedules without vendor involvement. Staff must be able to mark up uploaded plans.
3.3 Inspections. Inspectors must be able to view their daily schedule, record results and photos on a tablet, and work offline in areas with no coverage, syncing when back online.
3.4 Data migration. Migrate 27 years of permit history (approximately 1.1 million records and 4 TB of scanned documents) from PermitTrack DB2 tables and a network file share. Migrated records must be searchable in the new system.
3.5 Integrations. Integrate with the County GIS (Esri ArcGIS) for parcel lookup, the County payment processor (existing card and ACH gateway), and the County's Microsoft Entra ID for staff single sign-on.
3.6 Reporting. Operational dashboards for permit volumes, review times and inspector workload, plus export to the County data warehouse.
3.7 Training and change management. Train approximately 120 staff and provide contractor outreach materials.

4 TECHNICAL REQUIREMENTS
4.1 The solution shall be cloud-hosted in a FedRAMP Moderate or StateRAMP authorized environment.
4.2 The portal shall conform to WCAG 2.2 Level AA and be available in English and Spanish.
4.3 The system shall support 99.9% availability during business hours and 2,000 concurrent portal users.
4.4 All data shall be encrypted in transit and at rest. The County retains ownership of all data.
4.5 The vendor shall provide role-based access control and a complete audit trail of record changes.

5 TIMELINE
Contract award: January 15, 2027. Go-live for the portal and staff workflow: no later than October 1, 2027 (approximately 37 weeks). Data migration must complete before go-live. PermitTrack decommissioning by December 31, 2027.

6 BUDGET
The County has appropriated up to $1,450,000 for implementation, inclusive of migration and training. Recurring hosting and licensing costs must be quoted separately.

7 EVALUATION CRITERIA
Proposals will be scored out of 100 points:
- Technical approach and solution fit: 35 points
- Implementation plan, timeline and data migration approach: 25 points
- Relevant experience and references: 15 points
- Price: 20 points
- Accessibility and resident experience: 5 points

8 SUBMISSION REQUIREMENTS
Proposals are due December 12, 2026 at 3:00 PM local time. Questions must be submitted by November 23, 2026. Proposals must include a project plan, staffing plan with named key personnel, and a fixed-price cost proposal by phase.

9 CONTRACT TERMS
The contract will be fixed price with payments tied to milestone acceptance. Liquidated damages of $2,500 per calendar day apply if go-live is missed. The vendor must carry $5 million cyber liability insurance.`,
};
