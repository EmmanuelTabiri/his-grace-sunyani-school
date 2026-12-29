import { photoSet } from "@/lib/public-content";
import type { usePhotoStrip } from "@/hooks/use-photo-strip";

type Photo = { src: string; alt: string; caption: string; y?: string };

export function PhotoStrip({
  strip,
  photos,
  cover = false,
}: {
  strip: ReturnType<typeof usePhotoStrip>;
  photos: Photo[];
  cover?: boolean;
}) {
  return (
    <div className="photo-window" ref={strip.viewport}>
      <div className="photo-track">
        {photos.map((p, i) => {
          const current = i === strip.current;
          const distance = Math.abs(i - strip.current);
          const nearby = distance <= 1 || distance === photos.length - 1;
          return (
            <div
              key={p.caption}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${photos.length}`}
              aria-hidden={!current}
              className="photo-slide"
            >
              {(cover || nearby) && (
                <img
                  src={p.src}
                  alt={p.alt}
                  srcSet={cover ? photoSet(p.src) : undefined}
                  sizes={cover ? "(max-width:760px) 100vw, 57vw" : undefined}
                  style={p.y ? { objectPosition: "50% " + p.y } : undefined}
                  fetchPriority={current ? "high" : "low"}
                  decoding={current ? "auto" : "async"}
                  draggable={false}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
