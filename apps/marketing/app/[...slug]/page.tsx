import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketingPage } from "../../components/marketing/MarketingSite";
import { marketingPages } from "../../lib/copy/pages";

type PageProps = {
  params: Promise<{
    slug: string[];
  }>;
};

/** Paths served by dedicated app routes (not the catch-all). */
const DEDICATED_PATHS = new Set(["/apply"]);

export function generateStaticParams() {
  return Object.values(marketingPages)
    .filter((page) => page.path !== "/" && !DEDICATED_PATHS.has(page.path))
    .map((page) => ({
      slug: page.path.split("/").filter(Boolean),
    }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const path = `/${slug.join("/")}`;

  const page = Object.values(marketingPages).find(
    (item) => item.path === path,
  );

  if (!page) {
    return {
      title: "Page not found",
    };
  }

  return {
    title: page.title,
    description: page.description,
  };
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;
  const path = `/${slug.join("/")}`;

  const entry = Object.entries(marketingPages).find(
    ([, page]) => page.path === path,
  );

  if (!entry) {
    notFound();
  }

  const [pageKey] = entry;

  return <MarketingPage pageKey={pageKey} />;
}
