import { CallToAction, SiteFooter } from "@/components/landing/closing";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Samples } from "@/components/landing/samples";
import { SiteHeader } from "@/components/landing/site-header";
import { Team } from "@/components/landing/team";
import { heroFeed, overallStats, summarize } from "@/lib/recordings";
import { SAMPLE_RFPS } from "@/lib/samples";

export default function Home() {
  const featured = SAMPLE_RFPS[0];
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Hero feedTitle={featured.title} feed={heroFeed(featured.id)} stats={overallStats()} />
        <Samples
          samples={SAMPLE_RFPS.map((sample) => ({ sample, summary: summarize(sample.id) }))}
        />
        <Team />
        <HowItWorks />
        <CallToAction />
      </main>
      <SiteFooter />
    </>
  );
}
