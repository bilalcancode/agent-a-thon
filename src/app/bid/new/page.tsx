import type { Metadata } from "next";
import { LiveRoom } from "@/components/war-room/live-room";
import { SAMPLE_RFPS } from "@/lib/samples";

export const metadata: Metadata = { title: "Run the agents live · BidRoom" };

export default function NewBidPage() {
  return <LiveRoom examples={SAMPLE_RFPS.map(({ id, title, text }) => ({ id, title, text }))} />;
}
