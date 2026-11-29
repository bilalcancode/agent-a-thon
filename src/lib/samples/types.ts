/** A built-in, fictional RFP that judges can run with one click. */
export interface SampleRfp {
  id: string;
  title: string;
  issuer: string;
  sector: string;
  /** One line shown on the sample card. */
  blurb: string;
  text: string;
}
