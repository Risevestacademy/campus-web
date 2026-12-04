import type { Metadata } from "next";

import { buildHomeMetadata, readSiteOrigin } from "@/core/seo";
import {
  CTASection,
  ExploreCampusSection,
  FAQsSection,
  FeaturesSection,
  FooterSection,
  HeroSection,
  HomeStructuredData,
  HowToJoinSection,
} from "@/features/home";

export const metadata: Metadata = buildHomeMetadata(readSiteOrigin());

export default function Home() {
  return (
    <main>
      <HomeStructuredData origin={readSiteOrigin()} />
      <HeroSection />
      <ExploreCampusSection />
      <FeaturesSection />
      <HowToJoinSection />
      <FAQsSection />
      <CTASection />
      <FooterSection />
    </main>
  );
}
