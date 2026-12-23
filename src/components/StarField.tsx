"use client";

import { useEffect, useRef } from "react";
import { SKY_TRAVEL_EVENT, type SkyDirection } from "@/lib/sky";

type Star = {
  x: number;
  y: number;
  /** Distance from the viewer: `NEAR` (big, fast) to `FAR` (small, slow). */
  z: number;
  /** Radius of the bright core in px at `FAR`. */
  size: number;
  brightness: number;
  phase: number;
  /** Radians per second. */
  twinkle: number;
  color: number;
};

type Meteor = {
  start: number;
  duration: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  distance: number;
  tail: number;
};

const NEAR = 0.3;
const FAR = 1;
const MAX_DPR = 2;
/** At rest the sky only twinkles, so it can run at a lower frame rate. */
const IDLE_FRAME_MS = 1000 / 30;
/** Cap for very fast screens (120 fps is plenty for moving stars). */
const ACTIVE_FRAME_MS = 1000 / 120;
const PARALLAX_PX = 8;
const DRIFT_SPEED = 0.002;
/** Depth per second at the start of a trip, and how it eases in and out (1/s). */
const TRAVEL_SPEED = 0.5;
const TRAVEL_ATTACK = 16;
const TRAVEL_DECAY = 3.6;
/** Streaks show this many seconds of movement, whatever the frame rate. */
const STREAK_SECONDS = 0.07;

/** Star tints as RGB: mostly white, some blue-white, a few warm. */
const TINTS = ["255,255,255", "205,219,255", "255,234,210"] as const;
const TINT_WEIGHTS = [0, 0, 0, 1, 1, 2];
const SPRITE_PX = 96;
/** Sprite half-size relative to the star's core radius. */
const SPRITE_SCALE = 7;

const between = (min: number, max: number) => min + Math.random() * (max - min);

/** A bright core with a soft halo, drawn once and reused for every star. */
function createGlow(rgb: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = SPRITE_PX;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;
  const c = SPRITE_PX / 2;
  const glow = ctx.createRadialGradient(c, c, 0, c, c, c);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.1, `rgba(${rgb},0.95)`);
  glow.addColorStop(0.18, `rgba(${rgb},0.3)`);
  glow.addColorStop(0.42, `rgba(${rgb},0.07)`);
  glow.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SPRITE_PX, SPRITE_PX);
  return sprite;
}

function createStars(width: number, height: number): Star[] {
  const count = Math.round(
    Math.min(1100, Math.max(260, (width * height) / 1900)),
  );
  return Array.from({ length: count }, () => {
    // Like a real sky: many faint stars and only a handful of bright ones.
    const magnitude = Math.random() ** 5;
    return {
      x: Math.random() * 2 - 1,
      y: Math.random() * 2 - 1,
      z: between(NEAR, FAR),
      size: 0.45 + magnitude * 0.85,
      brightness: 0.4 + Math.random() * 0.35 + magnitude * 0.25,
      phase: Math.random() * Math.PI * 2,
      twinkle: between(0.4, 1.7),
      color: TINT_WEIGHTS[Math.floor(Math.random() * TINT_WEIGHTS.length)],
    };
  });
}

function createMeteor(now: number, width: number, height: number): Meteor {
  const rightward = Math.random() < 0.5;
  const angle = between(0.32, 0.62);
  const distance = between(0.3, 0.5) * Math.max(width, 700);
  return {
    start: now,
    duration: between(750, 1150),
    x: width * (rightward ? between(0.05, 0.55) : between(0.45, 0.95)),
    y: height * between(0.03, 0.35),
    dx: Math.cos(angle) * (rightward ? 1 : -1),
    dy: Math.sin(angle),
    distance,
    tail: distance * between(0.38, 0.5),
  };
}

/** Triangle from a point at the tail to `radius` wide at the head. */
function taperedPath(
  ctx: CanvasRenderingContext2D,
  tailX: number,
  tailY: number,
  headX: number,
  headY: number,
  radius: number,
) {
  const length = Math.hypot(headX - tailX, headY - tailY) || 1;
  const nx = (-(headY - tailY) / length) * radius;
  const ny = ((headX - tailX) / length) * radius;
  ctx.beginPath();
  ctx.moveTo(tailX, tailY);
  ctx.lineTo(headX + nx, headY + ny);
  ctx.lineTo(headX - nx, headY - ny);
  ctx.fill();
}

function drawMeteor(
  ctx: CanvasRenderingContext2D,
  meteor: Meteor,
  glow: HTMLCanvasElement,
  now: number,
) {
  const progress = (now - meteor.start) / meteor.duration;
  const travelled = meteor.distance * (1 - (1 - progress) ** 1.6);
  const tail = Math.min(travelled, meteor.tail * (1 - progress * 0.55));
  const headX = meteor.x + meteor.dx * travelled;
  const headY = meteor.y + meteor.dy * travelled;
  const tailX = headX - meteor.dx * tail;
  const tailY = headY - meteor.dy * tail;

  ctx.globalAlpha =
    Math.min(1, progress / 0.12) * Math.min(1, (1 - progress) / 0.5);
  const trail = ctx.createLinearGradient(tailX, tailY, headX, headY);
  trail.addColorStop(0, "rgba(150,175,255,0)");
  trail.addColorStop(0.6, "rgba(190,208,255,0.22)");
  trail.addColorStop(1, "rgba(255,255,255,0.95)");
  ctx.fillStyle = trail;
  taperedPath(ctx, tailX, tailY, headX, headY, 1.15);
  ctx.drawImage(glow, headX - 11, headY - 11, 22, 22);
}

/**
 * The live sky on top of the still background image: twinkling stars with real
 * depth and an occasional shooting star. Stars follow the mouse slightly and
 * stream past on `SKY_TRAVEL_EVENT`. With reduced motion one still frame is drawn.
 */
export function StarField({ still = false }: { still?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const glows = TINTS.map(createGlow);
    const trailColors = TINTS.map((rgb) => `rgb(${rgb})`);
    let width = 0;
    let height = 0;
    let stars: Star[] = [];
    let raf = 0;
    let last = 0;
    let boost = 0;
    let speed = 0;
    let meteor: Meteor | null = null;
    let nextMeteorAt = 0;
    const pointer = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const streak = speed * STREAK_SECONDS;

      for (const star of stars) {
        const x = cx + (star.x * cx + eased.x) / star.z;
        const y = cy + (star.y * cy + eased.y) / star.z;
        if (x < -20 || x > width + 20 || y < -20 || y > height + 20) continue;

        // Fade at both depth limits so recycled stars never pop.
        const fade = Math.min(1, (FAR - star.z) / 0.12, (star.z - NEAR) / 0.08);
        const pulse = still
          ? 1
          : 0.8 + 0.2 * Math.sin(now * 0.001 * star.twinkle + star.phase);
        const alpha = Math.max(0, fade) * pulse * star.brightness;
        if (alpha < 0.02) continue;
        const radius = star.size / Math.sqrt(star.z);

        if (Math.abs(streak) > 0.002) {
          const fromZ = star.z + streak;
          const fromX = cx + (star.x * cx + eased.x) / fromZ;
          const fromY = cy + (star.y * cy + eased.y) / fromZ;
          if (Math.hypot(x - fromX, y - fromY) > radius * 2) {
            ctx.globalAlpha = alpha * 0.4;
            ctx.fillStyle = trailColors[star.color];
            taperedPath(ctx, fromX, fromY, x, y, radius);
          }
        }
        ctx.globalAlpha = alpha;
        const half = radius * SPRITE_SCALE;
        ctx.drawImage(glows[star.color], x - half, y - half, half * 2, half * 2);
      }
      if (meteor) drawMeteor(ctx, meteor, glows[0], now);
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      const nextWidth = canvas.clientWidth;
      const nextHeight = canvas.clientHeight;
      if (nextWidth === 0 || nextHeight === 0) return;
      // Mobile browsers resize when the address bar slides: keep the same stars.
      if (stars.length === 0 || Math.abs(nextWidth - width) > 80) {
        stars = createStars(nextWidth, nextHeight);
      }
      width = nextWidth;
      height = nextHeight;
      const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(last);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    if (still) return () => observer.disconnect();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const active =
        meteor !== null ||
        Math.abs(boost) + Math.abs(speed) > 0.01 ||
        Math.abs(pointer.x - eased.x) + Math.abs(pointer.y - eased.y) > 0.05;
      // The 2 ms slack keeps 60 and 120 Hz screens from skipping every other frame.
      if (now - last < (active ? ACTIVE_FRAME_MS : IDLE_FRAME_MS) - 2) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const follow = 1 - Math.exp(-dt * 5);
      eased.x += (pointer.x - eased.x) * follow;
      eased.y += (pointer.y - eased.y) * follow;
      speed += (boost - speed) * (1 - Math.exp(-dt * TRAVEL_ATTACK));
      boost *= Math.exp(-dt * TRAVEL_DECAY);

      const step = (DRIFT_SPEED + speed) * dt;
      for (const star of stars) {
        star.z -= step;
        if (star.z < NEAR) star.z += FAR - NEAR;
        else if (star.z > FAR) star.z -= FAR - NEAR;
      }

      if (meteor && now - meteor.start >= meteor.duration) {
        meteor = null;
        nextMeteorAt = now + between(3500, 9000);
      } else if (!meteor && now >= nextMeteorAt) {
        meteor = createMeteor(now, width, height);
      }
      draw(now);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (document.hidden) return;
      last = performance.now();
      meteor = null;
      nextMeteorAt = last + between(1500, 3500);
      raf = requestAnimationFrame(frame);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.x = (0.5 - event.clientX / window.innerWidth) * PARALLAX_PX;
      pointer.y = (0.5 - event.clientY / window.innerHeight) * PARALLAX_PX;
    };
    const onTravel = (event: Event) => {
      boost = (event as CustomEvent<SkyDirection>).detail * TRAVEL_SPEED;
    };

    start();
    document.addEventListener("visibilitychange", start);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener(SKY_TRAVEL_EVENT, onTravel);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", start);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener(SKY_TRAVEL_EVENT, onTravel);
    };
  }, [still]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}
