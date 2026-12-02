import type { Metadata } from "next";
import { IndustryPage, industryMetadata } from "@/components/v2/industry-page";

export const metadata: Metadata = industryMetadata("residential");

export default function Page() {
  return <IndustryPage slug="residential" />;
}
