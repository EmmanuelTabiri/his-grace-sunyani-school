import { classroomUrl } from "@/lib/school-photos";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SiteLayout, PageHeader, AdmissionsCTA, meta } from "@/components/SiteLayout";
import { learningStages } from "@/lib/public-content";
export const Route = createFileRoute("/academics")({
  staticData: { sitemap: true },
  head: () =>
    meta(
      "Academics",
      "Explore learning at His Grace Academy from early years through junior high.",
    ),
  component: Academics,
});
function Academics() {
  return (
    <SiteLayout>
      <PageHeader
        eyebrow="Academics"
        title="Learning at His Grace"
        intro="Choose the stage your child is entering. The office can confirm places, subjects and entry requirements for the term."
      />
      <div className="wrap levels">
        <img src={classroomUrl} alt="Our classroom in Penkwase" />
        <div>
          {learningStages.map((s) => (
            <section key={s.title}>
              <h2>{s.title}</h2>
              <b>{s.range}</b>
              <p>{s.description}</p>
              <Link className="line-link" to="/contact" search={{ topic: s.title }}>
                Ask about {s.title.toLowerCase()} <ArrowRight />
              </Link>
            </section>
          ))}
        </div>
      </div>
      <AdmissionsCTA />
    </SiteLayout>
  );
}
