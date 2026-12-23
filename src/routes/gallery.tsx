import { smallPhoto } from "@/lib/school-photos";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Expand } from "lucide-react";
import { SiteLayout, PageHeader, meta, AdmissionsCTA } from "@/components/SiteLayout";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { galleryImages as images } from "@/lib/gallery-images";
export const Route = createFileRoute("/gallery")({
  staticData: { sitemap: true },
  head: () => meta("Gallery", "Courtyard performances, celebrations and school photographs."),
  component: Gallery,
});
function Gallery() {
  const [at, setAt] = useState<number | null>(null);
  const shift = (d: number) => setAt((i) => ((i ?? 0) + images.length + d) % images.length);
  const photo = at === null ? null : images[at];
  return (
    <SiteLayout>
      <PageHeader
        eyebrow="Gallery"
        title="Our school album"
        intro="From presentation day to performances in the courtyard. Open a photograph to see it in full."
      />
      <div className="wrap gallery-list">
        {images.map((p, i) => (
          <button
            type="button"
            aria-label={"Enlarge " + p.caption}
            key={p.src}
            onClick={() => setAt(i)}
          >
            <img
              src={smallPhoto(p.src)}
              alt={p.alt}
              loading={i > 2 ? "lazy" : "eager"}
            />
            <span>
              {p.caption}
              <Expand size={18} />
            </span>
          </button>
        ))}
      </div>
      <Dialog
        open={photo !== null}
        onOpenChange={(v) => {
          if (!v) setAt(null);
        }}
      >
        <DialogContent
          className="public-site lightbox"
          aria-describedby={undefined}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") shift(1);
            if (e.key === "ArrowLeft") shift(-1);
          }}
        >
          <DialogTitle>{photo?.caption}</DialogTitle>
          {photo && <img src={photo.src} alt={photo.alt} />}
          <div>
            <button aria-label="Previous image" onClick={() => shift(-1)}>
              <ArrowLeft />
            </button>
            <span aria-live="polite">
              {(at ?? 0) + 1} / {images.length}
            </span>
            <button aria-label="Next image" onClick={() => shift(1)}>
              <ArrowRight />
            </button>
          </div>
        </DialogContent>
      </Dialog>
      <AdmissionsCTA />
    </SiteLayout>
  );
}
