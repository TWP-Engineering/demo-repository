"use client";

import { useEffect, useRef, useState } from "react";

// A proxy horizontal scrollbar pinned to the bottom of the viewport, kept in
// sync with the real scrollable table container. The table's own native
// scrollbar (see ui/table.tsx's rotateX flip trick) sits above the header,
// which scrolls out of view on a long list - this stays reachable no matter
// how far down the page the user has scrolled.
export function StickyHorizontalScrollbar({
  wrapperRef,
}: {
  wrapperRef: React.RefObject<HTMLDivElement | null>;
}) {
  const scrollbarRef = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState<{ left: number; width: number; scrollWidth: number } | null>(
    null
  );

  useEffect(() => {
    const container = wrapperRef.current?.querySelector<HTMLDivElement>('[data-slot="table-container"]');
    const table = wrapperRef.current?.querySelector<HTMLTableElement>('[data-slot="table"]');
    if (!container || !table) return;

    function measure() {
      const bounds = container!.getBoundingClientRect();
      setMetrics({ left: bounds.left, width: bounds.width, scrollWidth: container!.scrollWidth });
    }
    measure();

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(container);
    resizeObserver.observe(table);
    window.addEventListener("resize", measure);

    function syncFromContainer() {
      if (scrollbarRef.current) scrollbarRef.current.scrollLeft = container!.scrollLeft;
    }
    container.addEventListener("scroll", syncFromContainer);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", measure);
      container.removeEventListener("scroll", syncFromContainer);
    };
  }, [wrapperRef]);

  function syncToContainer() {
    const container = wrapperRef.current?.querySelector<HTMLDivElement>('[data-slot="table-container"]');
    if (container && scrollbarRef.current) {
      container.scrollLeft = scrollbarRef.current.scrollLeft;
    }
  }

  if (!metrics || metrics.scrollWidth <= metrics.width + 1) return null;

  return (
    <div
      ref={scrollbarRef}
      onScroll={syncToContainer}
      className="fixed bottom-0 z-30 h-12 overflow-x-auto overflow-y-hidden border-t bg-background"
      style={{ left: metrics.left, width: metrics.width }}
    >
      <div style={{ width: metrics.scrollWidth, height: 1 }} />
    </div>
  );
}
