"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { Spotlight } from "@/components/Spotlight";
import { usePlayWhileVisible } from "@/hooks/usePlayWhileVisible";
import { fontDisplay, fontSans } from "@/lib/fonts";
import {
  FEATURED_PROJECT_IDS,
  getProjectById,
  type DemoMedia,
  type Project,
} from "@/lib/projects";

type Clip = Extract<DemoMedia, { kind: "video" }>;

/** Demo clips on the front page, each linking straight to its project. */
export function FeaturedProjects({ reduceMotion }: { reduceMotion: boolean }) {
  const t = useTranslations("Projects");

  return (
    <section aria-labelledby="featured-title" className="home-featured mt-8 sm:mt-10">
      <h2
        id="featured-title"
        className={`${fontSans.className} mb-3 px-1 text-[13px] font-semibold uppercase tracking-[0.08em] text-zinc-400`}
      >
        {t("featured")}
      </h2>
      <ul className="grid gap-3 md:grid-cols-3">
        {FEATURED_PROJECT_IDS.map((id) => {
          const project = getProjectById(id);
          return project ? (
            <li key={id}>
              <FeaturedTile project={project} reduceMotion={reduceMotion} />
            </li>
          ) : null;
        })}
      </ul>
    </section>
  );
}

function FeaturedTile({
  project,
  reduceMotion,
}: {
  project: Project;
  reduceMotion: boolean;
}) {
  const t = useTranslations("Project");
  const demo = project.demos?.[0];
  const clip = demo?.media.find((m): m is Clip => m.kind === "video");
  if (!demo || !clip) return null;

  return (
    <a
      href={`#projects/${project.id}`}
      data-view-card={`projects/${project.id}`}
      className="surface-glass-bento group/featured relative block overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
    >
      <div
        className="relative aspect-[16/10] overflow-hidden"
        style={{ background: project.stackTheme.gradient }}
      >
        {demo.frame === "phone" ? (
          <div className="absolute left-1/2 top-[9%] w-[36%] -translate-x-1/2 overflow-hidden rounded-[1.1rem] border-[3px] border-[#05071a] shadow-[0_18px_40px_rgba(0,0,0,0.45)] transition-transform duration-500 ease-out group-hover/featured:-translate-y-1.5 motion-reduce:transition-none">
            <FeaturedClip
              clip={clip}
              width={demo.width}
              height={demo.height}
              reduceMotion={reduceMotion}
            />
          </div>
        ) : (
          <FeaturedClip
            clip={clip}
            width={demo.width}
            height={demo.height}
            reduceMotion={reduceMotion}
          />
        )}
      </div>
      <div className="px-4 py-3.5 sm:px-5">
        <h3
          className={`font-bento-serif ${fontDisplay.className} text-lg font-bold tracking-tight text-white transition-colors duration-300 group-hover/featured:text-[#fff1e2]`}
        >
          {t(`${project.id}.title`)}
        </h3>
        <p className={`${fontSans.className} mt-0.5 line-clamp-2 text-sm text-zinc-400`}>
          {t(`${project.id}.description`)}
        </p>
      </div>
      <Spotlight />
    </a>
  );
}

function FeaturedClip({
  clip,
  width,
  height,
  reduceMotion,
}: {
  clip: Clip;
  width: number;
  height: number;
  reduceMotion: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  usePlayWhileVisible(ref, { enabled: !reduceMotion, delayMs: 900 });

  return (
    <div className="relative w-full" style={{ aspectRatio: `${width} / ${height}` }}>
      {/* An optimised, lazy poster: the clip itself is not fetched until it plays. */}
      <Image
        src={clip.poster}
        alt=""
        fill
        sizes="(max-width: 768px) 100vw, 380px"
        className="object-cover object-top"
      />
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden
        tabIndex={-1}
        className="absolute inset-0 h-full w-full object-cover object-top"
      >
        {clip.webm ? <source src={clip.webm} type="video/webm" /> : null}
        <source src={clip.mp4} type="video/mp4" />
      </video>
    </div>
  );
}
