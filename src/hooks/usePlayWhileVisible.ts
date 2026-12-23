"use client";

import { useEffect, type RefObject } from "react";

/**
 * Plays a muted video only while it is on screen. `delayMs` keeps clips on the
 * front page from competing with the first load.
 */
export function usePlayWhileVisible(
  ref: RefObject<HTMLVideoElement | null>,
  { enabled, delayMs = 0 }: { enabled: boolean; delayMs?: number },
) {
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (!enabled) {
      video.pause();
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry.isIntersecting) {
          // Rejects when the browser blocks autoplay; the poster stays visible.
          timer = setTimeout(() => void video.play().catch(() => {}), delayMs);
        } else {
          video.pause();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(video);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [ref, enabled, delayMs]);
}
