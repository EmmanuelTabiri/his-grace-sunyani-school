import { schoolPhotos } from "@/lib/school-photos";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, ArrowLeft } from "lucide-react";
import { SiteLayout, meta } from "@/components/SiteLayout";
import { PublicNews } from "@/components/PublicNews";
import { Engraving } from "@/components/Engraving";
import { galleryImages } from "@/lib/gallery-images";
import { classroomPhoto, photoSet } from "@/lib/public-content";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () =>
    meta(
      "Penkwase, Sunyani",
      "Meet the His Grace Academy community in Sunyani, Ghana. Explore classes, enquire about admissions or visit the school portal.",
    ),
  component: Home,
});
const slides = [
  { ...galleryImages[8]!, caption: "A dance in the courtyard", y: "26%" },
  { ...classroomPhoto, caption: "Inside the classroom", y: "58%" },
  { ...galleryImages[1]!, caption: "A proud moment", y: "39%" },
  { ...galleryImages[4]!, caption: "Together in rhythm", y: "50%" },
];
function Album() {
  const [active, setActive] = useState(0);
  const slide = slides[active]!;
  return (
    <figure className="opening-photo" aria-label="Photographs from His Grace Academy">
      <img
        key={slide.src}
        src={slide.src}
        alt={slide.alt}
        srcSet={photoSet(slide.src)}
        sizes="(max-width:760px) 100vw, 57vw"
        style={{ objectPosition: "50% " + slide.y }}
        fetchPriority="high"
      />
      <figcaption>
        <span aria-live="polite">{slide.caption}</span>
        <div>
          <button
            aria-label="Previous photograph"
            onClick={() => setActive((active + slides.length - 1) % slides.length)}
          >
            <ArrowLeft />
          </button>
          <button
            aria-label="Next photograph"
            onClick={() => setActive((active + 1) % slides.length)}
          >
            <ArrowRight />
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
const paths = [
  { to: "/academics", icon: "book", title: "Academics", text: "Explore our classes" },
  { to: "/news", icon: "calendar", title: "News & events", text: "Read the latest from school" },
  { to: "/contact", icon: "place", title: "Visit us", text: "Directions and office hours" },
] as const;
function Home() {
  return (
    <SiteLayout>
      <section className="opening">
        <div className="wrap">
          <div className="welcome">
            <div className="origin">
              <Engraving kind="lamp" />
              Penkwase, Sunyani <i /> Ghana
            </div>
            <h1>
              Welcome to
              <br />
              <em>His Grace.</em>
            </h1>
            <p>
              Explore our classes from nursery to junior high, meet our school community and plan a
              visit with your family.
            </p>
            <div className="actions">
              <Link to="/admissions" className="action gold">
                Admissions <ArrowRight />
              </Link>
              <Link to="/about" className="line-link">
                Our school <ArrowUpRight />
              </Link>
            </div>
          </div>
        </div>
        <Album />
      </section>
      <div className="quick">
        <nav className="wrap" aria-label="Quick links">
          {paths.map((p) => (
            <Link key={p.to} to={p.to}>
              <Engraving kind={p.icon} />
              <span>
                <b>{p.title}</b>
                <small>{p.text}</small>
              </span>
              <ArrowUpRight />
            </Link>
          ))}
        </nav>
      </div>
      <div className="wrap story-band">
        <div className="story-images">
          <img src={classroomPhoto.src} alt={classroomPhoto.alt} loading="lazy" />
          <img src={schoolPhotos[0].small} alt={galleryImages[0]!.alt} loading="lazy" />
        </div>
        <section>
          <h2>
            In the classroom,
            <br />
            <em>in the courtyard.</em>
          </h2>
          <p>
            On a school day, you’ll find pupils working at their desks. On a celebration day, those
            same children take the floor and the courtyard fills with families.
          </p>
          <Link className="line-link" to="/gallery">
            See our school in pictures <ArrowRight />
          </Link>
        </section>
      </div>
      <div className="wrap updates">
        <section>
          <h2>School news</h2>
          <PublicNews compact />
        </section>
        <section className="family-space">
          <h2>Already at His Grace?</h2>
          <p>
            Open your school portal for homework, class diaries, published results and fee receipts.
          </p>
          <Link className="action" to="/portal">
            School portal <ArrowUpRight />
          </Link>
        </section>
      </div>
    </SiteLayout>
  );
}
