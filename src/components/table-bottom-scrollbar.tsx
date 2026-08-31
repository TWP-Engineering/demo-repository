"use client";

import { useEffect, useRef, useState } from "react";

// A proxy horizontal scrollbar rendered directly below the table (not fixed
// to the viewport), kept in sync with the table's own native scrollbar - see
// ui/table.tsx's rotateX flip trick, which renders that one above the header.
export function TableBottomScrollbar({
  wrapperRef,
}: {
  wrapperRef: React.RefObject<HTMLDivElement | null>;
}) {
  const scrollbarRef = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState<{ width: number; scrollWidth: number } | null>(null);

  useEffect(() => {
    const container = wrapperRef.current?.querySelector<HTMLDivElement>('[data-slot="table-container"]');
    const table = wrapperRef.current?.querySelector<HTMLTableElement>('[data-slot="table"]');
    if (!container || !table) return;

    function measure() {
      setMetrics({ width: container!.clientWidth, scrollWidth: container!.scrollWidth });
    }
    measure();

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(container);
    resizeObserver.observe(table);

    function syncFromContainer() {
      if (scrollbarRef.current) scrollbarRef.current.scrollLeft = container!.scrollLeft;
    }
    container.addEventListener("scroll", syncFromContainer);

    return () => {
      resizeObserver.disconnect();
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
      className="fleet-bottom-scrollbar h-[22px] w-full overflow-x-auto overflow-y-hidden"
    >
      <div style={{ width: metrics.scrollWidth, height: 1 }} />
    </div>
  );
}
