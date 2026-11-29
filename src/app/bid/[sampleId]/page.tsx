import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReplayRoom } from "@/components/war-room/replay-room";
import { clientEvents, summarize } from "@/lib/recordings";
import { getSample, SAMPLE_RFPS } from "@/lib/samples";

export function generateStaticParams() {
  return SAMPLE_RFPS.map((s) => ({ sampleId: s.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/bid/[sampleId]">): Promise<Metadata> {
  const sample = getSample((await params).sampleId);
  return { title: sample ? `${sample.title} · BidRoom` : "BidRoom" };
}

export default async function SampleBidPage({ params }: PageProps<"/bid/[sampleId]">) {
  const { sampleId } = await params;
  const sample = getSample(sampleId);
  const events = clientEvents(sampleId);
  const summary = summarize(sampleId);
  if (!sample || !events || !summary) notFound();

  return (
    <ReplayRoom
      title={sample.title}
      subtitle={`${sample.issuer} · ${sample.sector} · fictional organisation`}
      events={events}
      recorded={{ durationSec: summary.durationSec, costUsd: summary.costUsd }}
    />
  );
}
