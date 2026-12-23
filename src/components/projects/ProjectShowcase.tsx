"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  type MotionValue,
} from "framer-motion";
import Image from "next/image";
import { useMessages, useTranslations } from "next-intl";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { usePlayWhileVisible } from "@/hooks/usePlayWhileVisible";
import { fontDisplay, fontSans } from "@/lib/fonts";
import type { DemoMedia, Project, ProjectDemo } from "@/lib/projects";

const EASE = [0.22, 1, 0.36, 1] as const;
const noopSubscribe = () => () => {};

type DemoCopy = { label?: string; captions?: string[] };

function useDemoCopy(projectId: string) {
  const messages = useMessages() as {
    Project?: Record<string, { demos?: Record<string, DemoCopy> }>;
  };
  const demos = messages.Project?.[projectId]?.demos;
  return useCallback(
    (demoKey: string) => {
      const copy = demos?.[demoKey] ?? {};
      return {
        label: typeof copy.label === "string" ? copy.label : demoKey,
        caption: (i: number) =>
          Array.isArray(copy.captions) && typeof copy.captions[i] === "string"
            ? copy.captions[i]
            : "",
      };
    },
    [demos],
  );
}

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduce;
}

/* ------------------------------------------------------------------ */
/* Media                                                               */
/* ------------------------------------------------------------------ */

/**
 * Muted looping demo clip. Only plays while on screen (and never auto-plays
 * for reduced-motion visitors), and reports progress for the hairline bar.
 */
function DemoVideo({
  media,
  reduceMotion,
  delayMs = 0,
  onProgress,
  className,
}: {
  media: Extract<DemoMedia, { kind: "video" }>;
  reduceMotion: boolean;
  /** Nothing is fetched or decoded before this; the poster stands in. */
  delayMs?: number;
  onProgress?: (p: number) => void;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(true);
  /** The play button is for clips that did not start, not for the wait before. */
  const [waited, setWaited] = useState(false);

  usePlayWhileVisible(ref, { enabled: !reduceMotion, delayMs });

  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), delayMs + 1200);
    return () => clearTimeout(timer);
  }, [delayMs]);

  useEffect(() => {
    const video = ref.current;
    if (!video || !onProgress) return;
    let raf = 0;
    const tick = () => {
      if (video.duration) onProgress(video.currentTime / video.duration);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onProgress]);

  return (
    <div className="relative h-full w-full">
      <video
        ref={ref}
        className={className}
        poster={media.poster}
        muted
        loop
        playsInline
        preload="none"
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        aria-hidden
      >
        {media.webm ? <source src={media.webm} type="video/webm" /> : null}
        <source src={media.mp4} type="video/mp4" />
      </video>
      <AnimatePresence>
        {paused && (waited || reduceMotion) ? (
          <motion.button
            key="play"
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              e.stopPropagation();
              void ref.current?.play();
            }}
            className="absolute inset-0 grid place-items-center bg-[#05071a]/25"
            aria-label="Play demo"
          >
            <span className="grid h-12 w-12 place-items-center rounded-full border border-white/20 bg-white/10 text-white shadow-[0_8px_30px_rgba(0,0,0,0.45)] backdrop-blur-md">
              <svg viewBox="0 0 20 20" className="ml-0.5 h-5 w-5" fill="currentColor" aria-hidden>
                <path d="M6.5 4.6v10.8a.6.6 0 00.92.5l8.3-5.4a.6.6 0 000-1L7.42 4.1a.6.6 0 00-.92.5z" />
              </svg>
            </span>
          </motion.button>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function MediaView({
  media,
  demo,
  alt,
  reduceMotion,
  onProgress,
  sizes,
  priority,
  videoDelayMs,
}: {
  media: DemoMedia;
  demo: ProjectDemo;
  alt: string;
  reduceMotion: boolean;
  onProgress?: (p: number) => void;
  sizes: string;
  priority?: boolean;
  videoDelayMs?: number;
}) {
  if (media.kind === "video") {
    return (
      <DemoVideo
        media={media}
        reduceMotion={reduceMotion}
        delayMs={videoDelayMs}
        onProgress={onProgress}
        className="h-full w-full object-cover object-top"
      />
    );
  }
  return (
    <Image
      src={media.src}
      alt={alt}
      width={demo.width * 2}
      height={demo.height * 2}
      sizes={sizes}
      priority={priority}
      className="h-full w-full object-cover object-top"
      draggable={false}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Frames                                                              */
/* ------------------------------------------------------------------ */

function BrowserFrame({
  address,
  children,
  progress,
  aspect,
  chrome = true,
}: {
  chrome?: boolean;
  address: string;
  children: React.ReactNode;
  progress: MotionValue<number> | null;
  aspect: string;
}) {
  return (
    <div className="showcase-frame relative overflow-hidden rounded-xl">
      {chrome ? (
      <div className="flex h-7 items-center gap-1.5 border-b border-white/[0.06] bg-white/[0.035] px-3">
        <span className="h-2 w-2 rounded-full bg-[#ff5f57]/80" />
        <span className="h-2 w-2 rounded-full bg-[#febc2e]/80" />
        <span className="h-2 w-2 rounded-full bg-[#28c840]/80" />
        <span
          className={`${fontSans.className} mx-auto flex h-[18px] min-w-0 max-w-[60%] items-center gap-1 truncate rounded-md bg-white/[0.06] px-2.5 text-[10px] font-medium tracking-[0.01em] text-zinc-400`}
        >
          <svg viewBox="0 0 16 16" className="h-2.5 w-2.5 shrink-0 opacity-70" fill="currentColor" aria-hidden>
            <path d="M8 1a3.5 3.5 0 00-3.5 3.5V6H4a1 1 0 00-1 1v6.5a1 1 0 001 1h8a1 1 0 001-1V7a1 1 0 00-1-1h-.5V4.5A3.5 3.5 0 008 1zm2 5H6V4.5a2 2 0 114 0V6z" />
          </svg>
          <span className="truncate">{address}</span>
        </span>
        <span className="w-[34px]" aria-hidden />
      </div>
      ) : null}
      <div className="relative w-full overflow-hidden bg-[#0a0d24]" style={{ aspectRatio: aspect }}>
        {children}
      </div>
      <ProgressHairline progress={progress} />
    </div>
  );
}

function PhoneFrame({
  children,
  progress,
  aspect,
}: {
  children: React.ReactNode;
  progress: MotionValue<number> | null;
  aspect: string;
}) {
  return (
    <div className="showcase-phone relative mx-auto w-[min(100%,236px)] rounded-[2.4rem] p-[7px]">
      <div
        className="relative overflow-hidden rounded-[1.95rem] bg-[#0a0d24]"
        style={{ aspectRatio: aspect }}
      >
        {children}
        <span
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-2 z-10 h-[18px] w-[72px] -translate-x-1/2 rounded-full bg-black"
        />
        <ProgressHairline progress={progress} className="bottom-0" />
      </div>
    </div>
  );
}

function ProgressHairline({
  progress,
  className = "",
}: {
  progress: MotionValue<number> | null;
  className?: string;
}) {
  if (progress === null) return null;
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[2px] bg-white/[0.06] ${className}`}
    >
      <motion.span
        className="block h-full origin-left bg-gradient-to-r from-indigo-300/70 via-sky-200/80 to-white/90"
        style={{ scaleX: progress }}
      />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Lightbox                                                            */
/* ------------------------------------------------------------------ */

function Lightbox({
  demo,
  index,
  onIndex,
  onClose,
  captionFor,
  reduceMotion,
  title,
}: {
  demo: ProjectDemo;
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  captionFor: (i: number) => string;
  reduceMotion: boolean;
  title: string;
}) {
  const t = useTranslations("Project.ui");
  const closeRef = useRef<HTMLButtonElement>(null);
  const count = demo.media.length;
  const go = useCallback(
    (delta: number) => onIndex((index + delta + count) % count),
    [index, count, onIndex],
  );

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [go, onClose]);

  const media = demo.media[index];
  const caption = captionFor(index);
  const isPhone = demo.frame === "phone";

  return (
    <motion.div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#03040f]/85 px-4 py-6 backdrop-blur-xl sm:px-16"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.25 }}
      role="dialog"
      aria-modal="true"
      aria-label={`${title}: ${caption || t("demo")}`}
      onClick={onClose}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/5 text-zinc-200 transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/60"
        aria-label={t("close")}
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
        </svg>
      </button>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={index}
          className={`relative overflow-hidden rounded-2xl border border-white/10 bg-[#0a0d24] shadow-[0_30px_120px_rgba(0,0,0,0.65)] ${
            isPhone ? "h-[min(84vh,844px)]" : "w-[min(100%,1280px)]"
          }`}
          style={{ aspectRatio: `${demo.width} / ${demo.height}` }}
          initial={reduceMotion ? false : { opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0, scale: 0.985 }}
          transition={{ duration: 0.28, ease: EASE }}
          onClick={(e) => e.stopPropagation()}
        >
          <MediaView
            media={media}
            demo={demo}
            alt={caption || title}
            reduceMotion={false}
            sizes="(min-width: 1360px) 1280px, 92vw"
          />
        </motion.div>
      </AnimatePresence>

      <div
        className={`${fontSans.className} mt-4 flex items-center gap-4 text-sm text-zinc-300`}
        onClick={(e) => e.stopPropagation()}
      >
        {count > 1 ? (
          <button
            type="button"
            onClick={() => go(-1)}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/60"
            aria-label={t("previous")}
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M12.5 4.5L7 10l5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : null}
        <p className="min-w-0 text-center">
          <span className="text-zinc-100">{caption}</span>
          <span className="ml-2 tabular-nums text-zinc-500">
            {index + 1} / {count}
          </span>
        </p>
        {count > 1 ? (
          <button
            type="button"
            onClick={() => go(1)}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/60"
            aria-label={t("nextMedia")}
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M7.5 4.5L13 10l-5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : null}
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Showcase                                                            */
/* ------------------------------------------------------------------ */

export function ProjectShowcase({
  project,
  title,
}: {
  project: Project;
  title: string;
}) {
  const t = useTranslations("Project.ui");
  const copyFor = useDemoCopy(project.id);
  const reduceMotion = usePrefersReducedMotion();
  const demos = project.demos ?? [];
  const [demoIndex, setDemoIndex] = useState(0);
  const [mediaIndex, setMediaIndex] = useState(0);
  /** Updated every frame while a clip plays, so it bypasses React renders. */
  const progress = useMotionValue(0);
  const onProgress = useCallback((p: number) => progress.set(p), [progress]);
  const [lightbox, setLightbox] = useState(false);
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const tabsId = useId();

  const demo = demos[demoIndex];
  if (!demo) return null;

  const copy = copyFor(demo.key);
  const media = demo.media[mediaIndex] ?? demo.media[0];
  const caption = copy.caption(mediaIndex);
  const aspect = `${demo.width} / ${demo.height}`;
  const isPhone = demo.frame === "phone";
  const showProgress = media.kind === "video" && !reduceMotion ? progress : null;

  const selectDemo = (i: number) => {
    setDemoIndex(i);
    setMediaIndex(0);
    progress.set(0);
  };

  const stage = (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.div
        key={`${demo.key}-${mediaIndex}`}
        onClick={() => setLightbox(true)}
        className="group absolute inset-0 block h-full w-full cursor-zoom-in"
        initial={reduceMotion ? false : { opacity: 0, scale: 1.015, filter: "blur(6px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        exit={reduceMotion ? undefined : { opacity: 0, filter: "blur(4px)" }}
        transition={{ duration: 0.45, ease: EASE }}
      >
        <MediaView
          media={media}
          demo={demo}
          alt={caption || title}
          reduceMotion={reduceMotion}
          onProgress={media.kind === "video" ? onProgress : undefined}
          sizes={isPhone ? "300px" : "(min-width: 1024px) 720px, 92vw"}
          priority={mediaIndex === 0}
          // Let the page finish opening before the clip loads and plays.
          videoDelayMs={750}
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setLightbox(true);
          }}
          aria-label={`${t("expand")}: ${caption || title}`}
          className={`absolute right-2.5 z-10 grid h-7 w-7 place-items-center rounded-full border border-white/15 bg-[#05071a]/55 text-zinc-100 opacity-0 backdrop-blur-md transition-opacity duration-200 focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-indigo-300/60 group-hover:opacity-100 ${isPhone ? "top-8" : "top-2.5"}`}
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M12 3.5h4.5V8M8 16.5H3.5V12M16.5 3.5L11.5 8.5M3.5 16.5l5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </motion.div>
    </AnimatePresence>
  );

  return (
    <section
      className="project-showcase lg:flex lg:min-h-0 lg:flex-1 lg:flex-col"
      aria-labelledby={`${tabsId}-heading`}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2
          id={`${tabsId}-heading`}
          className={`${fontDisplay.className} text-base font-bold tracking-tight text-zinc-50`}
        >
          {t("demo")}
        </h2>
        {demos.length > 1 ? (
          <div
            role="tablist"
            aria-label={t("demo")}
            className="relative flex rounded-full border border-white/10 bg-white/[0.04] p-0.5"
          >
            {demos.map((d, i) => {
              const active = i === demoIndex;
              return (
                <button
                  key={d.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => selectDemo(i)}
                  className={`${fontSans.className} relative rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/50 ${
                    active ? "text-zinc-900" : "text-zinc-300 hover:text-white"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId={`${tabsId}-pill`}
                      className="absolute inset-0 rounded-full bg-zinc-100"
                      transition={{ duration: reduceMotion ? 0 : 0.35, ease: EASE }}
                    />
                  ) : null}
                  <span className="relative">{copyFor(d.key).label}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="lg:flex lg:min-h-0 lg:flex-1 lg:gap-3">
      <div
        className="showcase-stage relative"
        style={
          {
            "--showcase-glow": project.stackTheme.gradient,
            "--showcase-ratio": demo.width / demo.height,
            "--showcase-chrome": demo.frame === "browser" ? "30px" : "2px",
          } as CSSProperties
        }
      >
        <span aria-hidden className="showcase-glow" />
        {isPhone ? (
          <PhoneFrame aspect={aspect} progress={showProgress}>
            {stage}
          </PhoneFrame>
        ) : (
          <BrowserFrame
            chrome={demo.frame === "browser"}
            address={demo.address ?? title}
            aspect={aspect}
            progress={showProgress}
          >
            {stage}
          </BrowserFrame>
        )}
      </div>

      {demo.media.length > 1 ? (
        <ul
          className={`no-scrollbar mt-3 flex gap-2 overflow-x-auto p-0.5 lg:mt-0 lg:shrink-0 lg:flex-col lg:justify-center lg:overflow-y-auto ${isPhone ? "justify-center" : ""}`}
          aria-label={t("demo")}
        >
          {demo.media.map((m, i) => {
            const active = i === mediaIndex;
            const thumbSrc = m.kind === "video" ? m.poster : m.src;
            return (
              <li key={`${demo.key}-${i}`} className="shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMediaIndex(i);
                    progress.set(0);
                  }}
                  aria-pressed={active}
                  aria-label={copy.caption(i) || `${title} ${i + 1}`}
                  className={`relative block overflow-hidden rounded-lg border transition duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/60 ${
                    isPhone ? "h-[74px]" : "h-[52px] lg:h-[46px]"
                  } ${
                    active
                      ? "border-white/45 opacity-100 shadow-[0_0_0_3px_rgba(165,180,252,0.14)]"
                      : "border-white/10 opacity-55 hover:opacity-90"
                  }`}
                  style={{ aspectRatio: aspect }}
                >
                  <Image
                    src={thumbSrc}
                    alt=""
                    width={Math.round(demo.width / 4)}
                    height={Math.round(demo.height / 4)}
                    sizes={isPhone ? "40px" : "84px"}
                    className="h-full w-full object-cover object-top"
                  />
                  {m.kind === "video" ? (
                    <span className="absolute inset-0 grid place-items-center bg-[#05071a]/30">
                      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-white drop-shadow" fill="currentColor" aria-hidden>
                        <path d="M6.5 4.6v10.8a.6.6 0 00.92.5l8.3-5.4a.6.6 0 000-1L7.42 4.1a.6.6 0 00-.92.5z" />
                      </svg>
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      </div>

      <div className="mt-2.5 flex min-h-5 items-start justify-between gap-3">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={`${demo.key}-${mediaIndex}`}
            className={`${fontSans.className} text-[12.5px] leading-5 text-zinc-300/90`}
            initial={reduceMotion ? false : { opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -3 }}
            transition={{ duration: 0.22 }}
          >
            {caption}
          </motion.p>
        </AnimatePresence>
        <span className={`${fontSans.className} shrink-0 text-[11px] tabular-nums text-zinc-500`}>
          {mediaIndex + 1} / {demo.media.length}
        </span>
      </div>

      {mounted
        ? createPortal(
        <AnimatePresence>
          {lightbox ? (
            <Lightbox
              demo={demo}
              index={mediaIndex}
              onIndex={(i) => {
                setMediaIndex(i);
                progress.set(0);
              }}
              onClose={() => setLightbox(false)}
              captionFor={copy.caption}
              reduceMotion={reduceMotion}
              title={title}
            />
          ) : null}
        </AnimatePresence>,
            document.body,
          )
        : null}
    </section>
  );
}
