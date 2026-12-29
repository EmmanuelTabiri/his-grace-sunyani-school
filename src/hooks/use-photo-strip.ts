import useEmblaCarousel from "embla-carousel-react";
import { useEffect, useState, type KeyboardEvent } from "react";

export function usePhotoStrip(startIndex = 0) {
  const [viewport, api] = useEmblaCarousel({
    align: "start",
    loop: true,
    duration: 18,
    startIndex,
    breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
  });
  const [current, setCurrent] = useState(startIndex);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!api) return;
    const sync = () => setCurrent(api.selectedScrollSnap());
    const down = () => setDragging(true);
    const up = () => setDragging(false);
    sync();
    api.on("select", sync).on("reInit", sync).on("pointerDown", down).on("pointerUp", up);
    return () => {
      api.off("select", sync).off("reInit", sync).off("pointerDown", down).off("pointerUp", up);
    };
  }, [api]);

  function arrowKeys(event: KeyboardEvent) {
    if (event.altKey || event.metaKey || event.ctrlKey || !api) return;
    if (event.key === "ArrowLeft") api.scrollPrev();
    else if (event.key === "ArrowRight") api.scrollNext();
    else return;
    event.preventDefault();
  }
  return { viewport, api, current, dragging, arrowKeys };
}
