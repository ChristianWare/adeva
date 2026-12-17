"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** The section's header, which stays at the top of the screen while the
 *  service cards stack under it. It shares its height with the cards as
 *  --headH, so each card stops just below it. */
export default function StackHeader({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    const share = () =>
      host.style.setProperty("--headH", `${el.offsetHeight}px`);
    share();
    const watcher = new ResizeObserver(share);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);

  return (
    <header ref={ref} className={className}>
      {children}
    </header>
  );
}
