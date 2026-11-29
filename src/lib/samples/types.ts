/** A built-in, fictional RFP that judges can run with one click. */
export interface SampleRfp {
  id: string;
  title: string;
  issuer: string;
  sector: string;
  /** One line shown on the sample card. */
  blurb: string;
  /** Headline facts for the card: budget, timeline, standards. */
  facts: { budget: string; timeline: string; standards: string };
  text: string;
}
