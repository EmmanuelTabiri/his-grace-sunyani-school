import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import { SiteLayout, PageHeader, AdmissionsCTA, meta } from "@/components/SiteLayout";
import { PublicEvents } from "@/components/PublicEvents";
import { PublicNews } from "@/components/PublicNews";
export const Route = createFileRoute("/news")({
  staticData: { sitemap: true },
  head: () =>
    meta(
      "News & Events",
      "Confirmed upcoming events and updates from His Grace Academy, Penkwase, Sunyani.",
    ),
  component: News,
});
function News() {
  return (
    <SiteLayout>
      <PageHeader
        eyebrow="News & Events"
        title="News & events"
        intro="Messages from the school office and dates for your family calendar."
      />
      <section className="wrap updates news-list">
        <div>
          <h2 className="mb-7 text-3xl">From the office</h2>
          <Suspense fallback={<p role="status">Loading school news…</p>}>
            <PublicNews />
          </Suspense>
        </div>
        <div>
          <h2 className="mb-7 text-3xl">Upcoming events</h2>
          <Suspense fallback={<p role="status">Loading school events…</p>}>
            <PublicEvents />
          </Suspense>
        </div>
      </section>
      <AdmissionsCTA />
    </SiteLayout>
  );
}
