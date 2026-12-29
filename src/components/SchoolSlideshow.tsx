import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { galleryImages } from "@/lib/gallery-images";
import { classroomPhoto } from "@/lib/public-content";
import { usePhotoStrip } from "@/hooks/use-photo-strip";
import { PhotoStrip } from "./PhotoStrip";

const slides = [
  { ...galleryImages[8]!, caption: "A dance in the courtyard", y: "26%" },
  { ...classroomPhoto, caption: "Inside the classroom", y: "58%" },
  { ...galleryImages[1]!, caption: "A proud moment", y: "39%" },
  { ...galleryImages[4]!, caption: "Together in rhythm", y: "50%" },
];
const slideInterval = 2000;

export function SchoolSlideshow() {
  const strip = usePhotoStrip();
  const { api, current, dragging } = strip;
  const frame = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(false);
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const active = playing && visible && inView && !dragging && !hovering && !!api;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const visibility = () => setVisible(!document.hidden);
    const preference = () => {
      if (motion.matches) setPlaying(false);
    };
    setPlaying(!motion.matches);
    visibility();
    motion.addEventListener("change", preference);
    document.addEventListener("visibilitychange", visibility);
    let observer: IntersectionObserver | undefined;
    if (frame.current && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => setInView(!!entry?.isIntersecting && entry.intersectionRatio >= 0.15),
        { threshold: 0.15 },
      );
      observer.observe(frame.current);
    } else setInView(true);
    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", preference);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  // Restart the full reading interval after a slide change, drag or return to the tab.
  useEffect(() => {
    if (!active || !api) return;
    // On slow connections, keep the current photograph until the next one has loaded.
    const next = api.slideNodes()[(current + 1) % slides.length]?.querySelector("img");
    const advance = () => api.scrollNext();
    const timer = window.setTimeout(() => {
      if (!next || next.complete) advance();
      else {
        next.addEventListener("load", advance, { once: true });
        next.addEventListener("error", advance, { once: true });
      }
    }, slideInterval);
    return () => {
      window.clearTimeout(timer);
      next?.removeEventListener("load", advance);
      next?.removeEventListener("error", advance);
    };
  }, [active, api, current]);

  return (
    <figure
      ref={frame}
      role="group"
      aria-roledescription="carousel"
      className="opening-photo"
      aria-label="Photographs from His Grace Academy"
      style={{ "--slide-interval": slideInterval + "ms" } as CSSProperties}
      onKeyDown={strip.arrowKeys}
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) setPlaying(false);
      }}
      onPointerMove={(event) => {
        if (event.pointerType === "mouse" && event.buttons === 0)
          setHovering((event.target as Element).closest(".photo-window") !== null);
      }}
      onPointerLeave={() => setHovering(false)}
    >
      <PhotoStrip strip={strip} photos={slides} cover />
      <figcaption>
        <span className="photo-caption" aria-live={playing ? "off" : "polite"} aria-atomic="true">
          <em key={current}>{slides[current]!.caption}</em>
        </span>
        <div className="photo-controls">
          <button
            type="button"
            className="photo-play"
            aria-label={playing ? "Pause slideshow" : "Play slideshow"}
            onClick={() => {
              setHovering(false);
              setPlaying((v) => !v);
            }}
          >
            {playing ? (
              <Pause size={15} fill="currentColor" />
            ) : (
              <Play size={16} fill="currentColor" />
            )}
            {active && (
              <svg className="photo-clock" key={current} viewBox="0 0 48 48" aria-hidden="true">
                <circle
                  cx="24"
                  cy="24"
                  r="22.8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  pathLength="1"
                />
              </svg>
            )}
          </button>
          <button type="button" aria-label="Previous photograph" onClick={() => api?.scrollPrev()}>
            <ArrowLeft />
          </button>
          <button type="button" aria-label="Next photograph" onClick={() => api?.scrollNext()}>
            <ArrowRight />
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
