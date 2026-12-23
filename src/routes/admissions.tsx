import { schoolPhotos } from "@/lib/school-photos";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Plus } from "lucide-react";
import { SiteLayout, PageHeader, meta } from "@/components/SiteLayout";
import { learningStages } from "@/lib/public-content";
export const Route = createFileRoute("/admissions")({
  staticData: { sitemap: true },
  head: () => meta("Admissions", "Enquire about a place at His Grace Academy or arrange to visit."),
  component: Admissions,
});
const questions = [
  [
    "What documents will I need?",
    "Tell the office the class you are applying for and whether your child is transferring. Ask for the current checklist before preparing documents.",
  ],
  [
    "How much are the fees?",
    "Request the fee schedule for your child’s class and intended term. The office can also explain payment arrangements.",
  ],
  [
    "Can we visit first?",
    "Yes. Call +233 24 465 2220 between 8 am and 3 pm to arrange a time with the office.",
  ],
  [
    "When can my child start?",
    "Include your preferred start date in your enquiry. The school will confirm availability and explain what happens next.",
  ],
];
function Admissions() {
  return (
    <SiteLayout>
      <PageHeader
        eyebrow="Admissions"
        title="Joining His Grace"
        intro="Choose a class to ask about a place. Include your preferred start term so the office can help with fees, documents and dates."
      />
      <div className="wrap admission-layout">
        <section>
          {learningStages.map((s) => (
            <Link className="stage" key={s.title} to="/contact" search={{ topic: s.title }}>
              <div>
                <h2>{s.title}</h2>
                <p>{s.range}</p>
              </div>
              <ArrowRight />
            </Link>
          ))}
          <Link className="line-link" to="/contact" search={{ topic: "Admissions" }}>
            Help me choose a class <ArrowRight />
          </Link>
        </section>
        <figure>
          <img src={schoolPhotos[3].large} alt="A young pupil at a certificate presentation" />
        </figure>
      </div>
      <section className="wrap faq">
        <div>
          <h2>Before you apply</h2>
          <Link className="action" to="/contact" search={{ topic: "School visit" }}>
            Arrange a visit <ArrowRight />
          </Link>
        </div>
        <div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
