import { crestlineCu } from "./crestline-cu";
import { harborCounty } from "./harbor-county";
import { meridianHealth } from "./meridian-health";
import type { SampleRfp } from "./types";

export type { SampleRfp };

/** All organisations in the sample RFPs are fictional, per the SSI data rules. */
export const SAMPLE_RFPS: readonly SampleRfp[] = [harborCounty, meridianHealth, crestlineCu];

export function getSample(id: string): SampleRfp | undefined {
  return SAMPLE_RFPS.find((s) => s.id === id);
}
