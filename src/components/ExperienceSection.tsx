"use client";

import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Container } from "@/components/Container";
import { EXPERIENCE, type ExperienceEntry } from "@/lib/experience";
import { fontDisplay, fontSans } from "@/lib/fonts";

/**
 * Timeline whose line is drawn as you scroll; each entry lights up when the line
 * reaches its dot. It finishes when the end of the list is on screen, so a list
 * that fits without scrolling simply draws itself.
 */
export function ExperienceSection() {
  const t = useTranslations("WorkExperience");
  const reduceMotion = useReducedMotion();
  const listRef = useRef<HTMLOListElement>(null);
  const [litCount, setLitCount] = useState(0);

  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ["start 0.6", "end end"],
  });
  const drawn = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });

  useMotionValueEvent(drawn, "change", (progress) => {
    const list = listRef.current;
    if (!list) return;
    const reached = progress * list.offsetHeight;
    const items = Array.from(list.children) as HTMLElement[];
    // Lit entries stay lit when scrolling back up.
    setLitCount((lit) =>
      Math.max(lit, items.filter((item) => item.offsetTop <= reached).length),
    );
  });

  return (
    <section aria-label={t("title")} className="py-7 sm:py-9 md:py-11">
      <Container>
        <div className="relative mx-auto w-full max-w-3xl">
          <div
            aria-hidden
            className="absolute bottom-0 left-[7px] top-6 w-px bg-white/10"
          >
            <motion.div
              className="timeline-line h-full w-full origin-top"
              style={{ scaleY: reduceMotion ? 1 : drawn }}
            />
          </div>
          <ol ref={listRef} className="relative space-y-5 sm:space-y-6">
            {EXPERIENCE.map((entry, index) => (
              <TimelineEntry
                key={entry.id}
                entry={entry}
                lit={!!reduceMotion || index < litCount}
              />
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}

function TimelineEntry({ entry, lit }: { entry: ExperienceEntry; lit: boolean }) {
  const t = useTranslations("WorkExperience");
  const key = `entries.${entry.id}`;
  const org = t(`${key}.org`);
  const bullets = t.raw(`${key}.bullets`) as string[];

  return (
    <li data-lit={lit} className="timeline-entry relative pl-8 sm:pl-11">
      <span aria-hidden className="timeline-dot absolute left-0 top-6" />
      <div className="timeline-card surface-glass p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <span className="flex h-12 min-w-20 items-center justify-center rounded-lg bg-zinc-50 px-3 py-2">
            {entry.logo ? (
              <Image
                src={entry.logo.src}
                alt=""
                width={entry.logo.width}
                height={entry.logo.height}
                className="h-full w-auto object-contain"
              />
            ) : (
              <span
                aria-hidden
                className={`${fontSans.className} text-sm font-bold tracking-wide text-zinc-900`}
              >
                {org}
              </span>
            )}
          </span>
          <div className="min-w-0 flex-1 basis-56">
            <h3
              className={`font-bento-serif ${fontDisplay.className} text-lg font-bold leading-snug tracking-tight text-white sm:text-xl`}
            >
              {t(`${key}.role`)}
            </h3>
            <p className={`${fontSans.className} mt-0.5 text-sm text-zinc-300`}>
              {org}
              <span className="mx-2 text-zinc-500">·</span>
              <span className="whitespace-nowrap text-zinc-400">
                {t(`${key}.period`)}
              </span>
            </p>
          </div>
        </div>
        {bullets.length > 0 ? (
          <ul
            className={`${fontSans.className} mt-4 list-disc space-y-1.5 pl-5 text-[14px] leading-6 text-zinc-300/95 marker:text-zinc-500 sm:text-[15px]`}
          >
            {bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  );
}
