import type { Metadata } from "next";
import { MarketingPage } from "../../components/marketing/MarketingSite";
import { marketingPages } from "../../lib/copy/pages";

export const metadata: Metadata = {
  title: marketingPages.apply.title,
  description: marketingPages.apply.description,
};

export default function ApplyPage() {
  return <MarketingPage pageKey="apply" />;
}
