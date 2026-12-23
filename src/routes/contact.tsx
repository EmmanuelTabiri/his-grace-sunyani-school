import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, MessageCircle, Phone } from "lucide-react";
import { SiteLayout, meta, mapLink } from "@/components/SiteLayout";
import { EnquiryForm } from "@/components/EnquiryForm";
import { topics } from "@/lib/public-content";
import { school } from "@/lib/school";
import { schoolWhatsAppUrl } from "@/lib/whatsapp";
export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  validateSearch: (s: Record<string, unknown>): { topic?: string } =>
    typeof s["topic"] === "string" && topics.includes(s["topic"]) ? { topic: s["topic"] } : {},
  head: () =>
    meta(
      "Contact",
      "Contact the school office in Penkwase, Sunyani for class places, visits and portal help.",
    ),
  component: Contact,
});
function Contact() {
  const { topic } = Route.useSearch();
  return (
    <SiteLayout>
      <div className="wrap contact-layout">
        <section>
          <h1>{topic === "School visit" ? "Plan a visit" : "School office"}</h1>
          <p>Call between 8 am and 3 pm, or leave us a message.</p>
          <div className="actions">
            <a className="action" href="tel:+233244652220">
              <Phone />
              {school.phone}
            </a>
            <a
              href={schoolWhatsAppUrl}
              className="line-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle />
              WhatsApp
            </a>
          </div>
          <a className="office-mail" href={"mailto:" + school.email}>
            {school.email}
          </a>
          <address>
            <h2>Find us in Penkwase</h2>Sunyani, Bono Region, Ghana
            <br />
            8MQW+2M9, Sunyani
            <br />
            <a className="line-link" target="_blank" rel="noopener noreferrer" href={mapLink}>
              Open Google Maps <ArrowUpRight />
            </a>
          </address>
        </section>
        <div className="paper">
          <EnquiryForm key={topic} topic={topic ?? "General enquiry"} />
        </div>
      </div>
    </SiteLayout>
  );
}
