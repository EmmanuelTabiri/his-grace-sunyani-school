import { classroomUrl, schoolPhotos } from "@/lib/school-photos";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SiteLayout, PageHeader, AdmissionsCTA, meta } from "@/components/SiteLayout";
import { galleryImages } from "@/lib/gallery-images";
export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  head: () => meta("Our school", "Meet the community at His Grace Academy in Penkwase, Sunyani."),
  component: About,
});
function About() {
  return (
    <SiteLayout>
      <PageHeader
        eyebrow="Our school"
        title="At home in Penkwase."
        intro="His Grace Academy is a school in Sunyani, in Ghana’s Bono Region. Our crest carries a simple statement of faith, “Jesus is Lord.”"
      />
      <section className="wrap feature">
        <img src={schoolPhotos[8].large} alt={galleryImages[4]!.alt} />
        <div>
          <h2>The school we share</h2>
          <p>
            A pupil steps forward to receive a certificate. A group of friends practises a dance.
            Parents gather along the edge of the courtyard. These are some of the moments our
            families have shared at His Grace.
          </p>
          <Link to="/gallery" className="line-link">
            Our gallery <ArrowRight />
          </Link>
        </div>
      </section>
      <section className="wrap feature reverse">
        <img loading="lazy" src={classroomUrl} alt="Pupils in their classroom" />
        <div>
          <h2>From school to home</h2>
          <p>
            Ask us what a school day looks like for your child. Once you join us, your linked family
            account gives you the class diary, homework, attendance and feedback from teachers.
          </p>
          <Link to="/academics" className="line-link">
            Explore classes <ArrowRight />
          </Link>
        </div>
      </section>
      <AdmissionsCTA />
    </SiteLayout>
  );
}
