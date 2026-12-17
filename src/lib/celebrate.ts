// The confetti burst after a booking goes through. Skipped for anyone who
// prefers reduced motion.

import confetti from "canvas-confetti";

/** Pine green, the brown, the tan and the cream from the site. */
const COLORS = ["#24442f", "#633b2c", "#c2a58b", "#986a3e", "#f3eade"];

export function celebrate() {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  // One burst from the middle, then two seconds of streams from each side.
  confetti({
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 },
    colors: COLORS,
  });

  const end = Date.now() + 2000;
  const frame = () => {
    confetti({
      particleCount: 3,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
      colors: COLORS,
    });
    confetti({
      particleCount: 3,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
      colors: COLORS,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}
