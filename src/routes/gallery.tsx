import { smallPhoto } from "@/lib/school-photos";
import { createFileRoute } from "@tanstack/react-router";
import { usePhotoStrip } from "@/hooks/use-photo-strip";
import { PhotoStrip } from "@/components/PhotoStrip";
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
type Selection = { index: number; trigger: HTMLButtonElement };

function Gallery() {
  const [selected, setSelected] = useState<Selection | null>(null);
  const [open, setOpen] = useState(false);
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
            key={p.caption}
            aria-haspopup="dialog"
            onClick={(event) => {
              setSelected({ index: i, trigger: event.currentTarget });
              setOpen(true);
            }}
          >
            <span className="gallery-frame">
              <img
                src={smallPhoto(p.src)}
                alt={p.alt}
                loading={i > 2 ? "lazy" : "eager"}
              />
            </span>
            <span className="gallery-caption">
              {p.caption}
              <Expand size={18} />
            </span>
          </button>
        ))}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        {selected && <PhotoViewer {...selected} onClosed={() => setSelected(null)} />}
      </Dialog>
      <AdmissionsCTA />
    </SiteLayout>
  );
}

function PhotoViewer({ index, trigger, onClosed }: Selection & { onClosed: () => void }) {
  const strip = usePhotoStrip(index);
  return (
    <DialogContent
      className="public-site lightbox"
      aria-describedby={undefined}
      onKeyDown={strip.arrowKeys}
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        trigger.focus({ preventScroll: true });
        onClosed();
      }}
    >
      <DialogTitle>{images[strip.current]?.caption}</DialogTitle>
      <PhotoStrip strip={strip} photos={images} />
      <div className="gallery-controls">
        <button type="button" aria-label="Previous image" onClick={() => strip.api?.scrollPrev()}>
          <ArrowLeft />
        </button>
        <span aria-live="polite" aria-atomic="true">
          {strip.current + 1} / {images.length}
        </span>
        <button type="button" aria-label="Next image" onClick={() => strip.api?.scrollNext()}>
          <ArrowRight />
        </button>
      </div>
    </DialogContent>
  );
}
