import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Menu, ArrowRight, ArrowUpRight, MessageCircle, MapPin } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { schoolWhatsAppUrl } from "@/lib/whatsapp";
import { school } from "@/lib/school";
const nav = [
  { to: "/about", label: "Our school" },
  { to: "/academics", label: "Academics" },
  { to: "/admissions", label: "Admissions" },
  { to: "/gallery", label: "Gallery" },
  { to: "/news", label: "News & events" },
  { to: "/contact", label: "Contact" },
] as const;
export const mapLink =
  "https://www.google.com/maps/search/?api=1&query=8MQW%2B2M9%2C%20Sunyani%2C%20Ghana";
export function Crest({ className = "h-16 w-16" }: { className?: string; rounded?: string }) {
  return <img width="256" height="256" className={className} src="/school/crest.png" alt="" />;
}
export function Brand() {
  return (
    <Link className="school-brand" aria-label="His Grace Academy home" to="/">
      <Crest className="crest" />
      <span>
        His Grace <em>Academy</em>
      </span>
    </Link>
  );
}
export function SiteLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!main.current || typeof IntersectionObserver === "undefined") return;
    // Leave content visible in server HTML and when scripting or motion is disabled.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("arrived");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -24px" },
    );
    main.current
      .querySelectorAll(
        ".story-band, .updates>section, .feature, .levels section, .faq, .visit .wrap, .gallery-list button, .news-list>section",
      )
      .forEach((el) => {
        if (el.getBoundingClientRect().top >= window.innerHeight) observer.observe(el);
      });
    return () => observer.disconnect();
  }, [pathname]);
  const auth = ["/auth", "/reset-password"].includes(pathname);
  return (
    <div className="public-site">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className="mast">
        <div className="wrap mast-inner">
          <Brand />
          <nav aria-label="Main navigation">
            {nav.map((n) => (
              <Link key={n.to} to={n.to}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="mast-tools">
            {auth ? (
              <Link className="portal-link" to="/">
                Home <ArrowUpRight />
              </Link>
            ) : (
              <Link className="portal-link" to="/portal">
                <span>
                  <span className="optional">School </span>portal
                </span>{" "}
                <ArrowUpRight />
              </Link>
            )}
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <button aria-label="Open menu" className="menu-toggle">
                  <Menu />
                </button>
              </SheetTrigger>
              <SheetContent className="public-site menu-sheet" aria-describedby={undefined}>
                <SheetTitle>His Grace Academy</SheetTitle>
                <nav aria-label="Mobile navigation">
                  {(
                    [
                      { to: "/", label: "Home" },
                      ...nav,
                      { to: "/portal", label: "School portal" },
                    ] as const
                  ).map((n) => (
                    <SheetClose key={n.to} asChild>
                      <Link to={n.to}>
                        {n.label}
                        <ArrowRight />
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
                <a href="tel:+233244652220">{school.phone}</a>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <main ref={main} id="main-content" tabIndex={-1}>
        {children}
      </main>
      <footer className="ink-foot">
        <div className="wrap">
          <div className="foot-columns">
            <div>
              <Brand />
              <p>
                Penkwase, Sunyani
                <br />
                Bono Region, Ghana
              </p>
              <a href={mapLink} target="_blank" rel="noopener noreferrer">
                Get directions <ArrowUpRight />
              </a>
            </div>
            <div>
              <h2>Explore</h2>
              {nav.slice(0, 4).map((n) => (
                <Link key={n.to} to={n.to}>
                  {n.label}
                </Link>
              ))}
            </div>
            <div>
              <h2>School community</h2>
              <Link to="/portal">
                School portal <ArrowUpRight />
              </Link>
              <Link to="/news">News &amp; events</Link>
              <Link to="/contact">Contact the office</Link>
              <Link to="/auth">Account help</Link>
            </div>
            <div>
              <h2>School office</h2>
              <p>8 am – 3 pm</p>
              <a href="tel:+233244652220">{school.phone}</a>
              <a href={`mailto:${school.email}`}>{school.email}</a>
              {!auth && (
                <a href={schoolWhatsAppUrl} target="_blank" rel="noopener noreferrer">
                  <MessageCircle /> WhatsApp
                </a>
              )}
            </div>
          </div>
          <div className="foot-end">
            <span>© {new Date().getFullYear()} His Grace Academy</span>
            <span>Jesus is Lord</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
export function PageHeader({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
}) {
  return (
    <div className="wrap page-head">
      <div>
        <Link to="/" className="crumb">
          His Grace Academy
        </Link>
        <span className="crumb"> / {eyebrow}</span>
        <h1>{title}</h1>
      </div>
      {intro && <p>{intro}</p>}
    </div>
  );
}
export function AdmissionsCTA() {
  return (
    <section className="visit">
      <div className="wrap">
        <div>
          <h2>Come and see us.</h2>
          <p>
            <MapPin size={18} /> Penkwase, Sunyani &nbsp;·&nbsp; Office hours 8 am – 3 pm
          </p>
        </div>
        <Link className="action" to="/contact" search={{ topic: "School visit" }}>
          Plan a visit <ArrowRight />
        </Link>
      </div>
    </section>
  );
}
export function meta(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | His Grace Academy` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | His Grace Academy` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
