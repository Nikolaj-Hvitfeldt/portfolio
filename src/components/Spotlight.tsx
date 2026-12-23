"use client";

import { useEffect, useRef } from "react";

/**
 * Soft light that follows the mouse across the parent card, which must be
 * positioned and clip its overflow. Only `transform` and `opacity` change, so
 * nothing is repainted while the mouse moves.
 */
export function Spotlight() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const light = ref.current;
    const card = light?.parentElement;
    if (!light || !card) return;

    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = card.getBoundingClientRect();
      light.style.transform = `translate(${event.clientX - rect.left}px, ${event.clientY - rect.top}px)`;
      light.style.opacity = "1";
    };
    const leave = () => {
      light.style.opacity = "0";
    };
    card.addEventListener("pointermove", move, { passive: true });
    card.addEventListener("pointerleave", leave);
    return () => {
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <span ref={ref} aria-hidden className="card-spotlight" />;
}
