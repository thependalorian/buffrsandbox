import type { Metadata } from "next";
import { PageIntro } from "../../components/marketing/visuals";

export const metadata: Metadata = { title: "News" };

export default function NewsPage() {
  return (
    <main className="page">
      <PageIntro
        title="News"
        lead="Programme and release updates land here when we have something worth saying. No filler posts."
      />
      <p className="empty-note">No published items yet.</p>
    </main>
  );
}
