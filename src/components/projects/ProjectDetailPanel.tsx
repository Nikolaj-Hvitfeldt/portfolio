"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { useMessages, useTranslations } from "next-intl";
import type { RefObject, ReactNode } from "react";
import { Spotlight } from "@/components/Spotlight";
import { CopyIcon } from "@/components/CopyIcon";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { fontDisplay, fontSans } from "@/lib/fonts";
import { projectFeatureListFromMessages, projectStatusBadgeClass } from "@/lib/projectContent";
import type { Project } from "@/lib/projects";
import { ProjectShowcase } from "@/components/projects/ProjectShowcase";
import { techTagIconForLabel } from "@/lib/techTagIcons";

function LinkIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" fill="none" className={className}>
      <path
        d="M12.292 2.25h3.5a.75.75 0 01.75.75v3.5m-8.5-3.5L17.5 10.5M8.5 2.25H3.75A1.5 1.5 0 002.25 3.75v12.5A1.5 1.5 0 003.75 18h12.5a1.5 1.5 0 001.5-1.5V11.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" fill="none" className={className}>
      <rect
        x="2.5"
        y="4.5"
        width="15"
        height="12.5"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M2.5 7.5h15M6.5 2.5v2M13.5 2.5v2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TechPill({ tag }: { tag: string }) {
  return (
    <span
      className={`${fontSans.className} inline-flex items-center gap-1.5 rounded-full border border-black/8 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:border-white/10 dark:bg-white dark:text-zinc-900`}
    >
      {techTagIconForLabel(tag)}
      <span>{tag}</span>
    </span>
  );
}

const EASE = [0.22, 1, 0.36, 1] as const;

/** One bento field. Fields fade in one after the other while the card lands. */
function Tile({
  title,
  order,
  visible,
  entering,
  reduceMotion,
  className = "",
  children,
}: {
  title?: string;
  order: number;
  visible: boolean;
  /** Opened from the stack (not a direct link), so the field animates in. */
  entering: boolean;
  reduceMotion: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <motion.section
      className={`bento-tile surface-glass-bento relative min-w-0 overflow-hidden p-4 ${className}`}
      initial={entering && !reduceMotion ? { opacity: 0, y: 12 } : false}
      animate={{ opacity: visible ? 1 : 0, y: visible || reduceMotion ? 0 : 12 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : visible
            ? { duration: 0.38, delay: 0.16 + order * 0.045, ease: EASE }
            : { duration: 0.12 }
      }
    >
      {title ? (
        <h2
          className={`${fontDisplay.className} mb-1.5 text-base font-bold tracking-tight text-zinc-50`}
        >
          {title}
        </h2>
      ) : null}
      {children}
      <Spotlight />
    </motion.section>
  );
}

function isExternalHref(href: string) {
  return href.startsWith("http://") || href.startsWith("https://");
}

export function ProjectDetailPanel({
  project,
  onBack,
  backButtonRef,
  reduceMotion,
  showDetails,
  heroTargetRef,
  showHeroCard,
  entering = false,
  heroCard,
}: {
  project: Project;
  onBack: () => void;
  backButtonRef: RefObject<HTMLButtonElement | null>;
  reduceMotion: boolean;
  showDetails: boolean;
  /** Where the clicked stack card lands. */
  heroTargetRef?: RefObject<HTMLDivElement | null>;
  showHeroCard?: boolean;
  entering?: boolean;
  heroCard: ReactNode;
}) {
  const tProject = useTranslations("Project");
  const { copied, copy } = useCopyToClipboard();
  const messages = useMessages() as { Project?: Record<string, { features?: unknown }> };
  const id = project.id;
  const title = tProject(`${id}.title`);
  const about = tProject(`${id}.longAbout`);
  const features = projectFeatureListFromMessages(messages.Project, id);
  const infoYear = tProject(`${id}.infoYear`);
  const infoStatus = tProject(`${id}.infoStatus`);
  const infoNext = tProject(`${id}.infoNext`);
  const hasInfoStatus = infoStatus.trim().length > 0;
  const hasInfoNext = infoNext.trim().length > 0;
  const canSource = isExternalHref(project.href);
  const canLive = Boolean(project.liveUrl && isExternalHref(project.liveUrl));

  const visible = showDetails;
  const tile = { visible, entering, reduceMotion };
  const phone = project.demos?.[0]?.frame === "phone";

  const heroTile = (
    <div
      ref={heroTargetRef}
      className={`bento-hero order-1 h-[7.25rem] w-full min-w-0 shrink-0 ${phone ? "lg:col-span-2" : ""}`}
    >
      {showHeroCard ? heroCard : null}
    </div>
  );
  const demoTile = project.demos?.length ? (
    <Tile
      {...tile}
      order={0}
      className={`order-2 lg:flex lg:min-h-0 lg:flex-col ${phone ? "lg:w-[21rem] lg:shrink-0" : "lg:flex-1"}`}
    >
      <ProjectShowcase project={project} title={title} />
    </Tile>
  ) : null;
  const aboutTile = (
    <Tile {...tile} order={1} title={tProject("ui.about")} className="order-3 lg:grow">
      <p
        className={`${fontSans.className} bento-copy whitespace-pre-line text-[13px] leading-5 text-zinc-300/95`}
      >
        {about}
      </p>
    </Tile>
  );
  const featuresTile =
    features.length > 0 ? (
      <Tile {...tile} order={2} title={tProject("ui.keyFeatures")} className="order-4 lg:grow">
        <ul className="bento-list space-y-1">
          {features.map((feature) => (
            <li
              key={feature}
              className={`${fontSans.className} bento-copy flex items-start gap-2 text-[13px] leading-5 text-zinc-200/95`}
            >
              <span
                aria-hidden
                className="mt-[0.5em] h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-500"
              />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </Tile>
    ) : null;
  const infoTile = (
    <Tile {...tile} order={3} className="order-6">
      <div
        className={`${fontSans.className} flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-zinc-200/95`}
      >
        <span className="inline-flex items-center gap-1.5">
          <CalendarIcon className="h-4 w-4 shrink-0 text-zinc-400" />
          {infoYear}
        </span>
        {hasInfoStatus ? (
          <span
            className={`inline-flex items-center rounded-md border px-2 py-[2px] text-[10px] font-semibold tracking-[0.01em] ${projectStatusBadgeClass(project.status)}`}
          >
            <span className="sr-only">{tProject("ui.status")}: </span>
            {infoStatus}
          </span>
        ) : null}
      </div>
      {hasInfoNext ? (
        <p className={`${fontSans.className} mt-2 text-[12.5px] leading-[1.15rem] text-zinc-400`}>
          <span className="text-zinc-200/90">{tProject("ui.next")}:</span> {infoNext}
        </p>
      ) : null}
      <div className="relative z-10 mt-3 flex flex-wrap gap-2">
        {canSource ? (
          <ProjectLink href={project.href} label={tProject("ui.viewSource")}>
            <Image
              src="/tech-icons/github-logo.svg"
              alt=""
              aria-hidden
              width={16}
              height={16}
              className="h-3.5 w-3.5 shrink-0 object-contain"
            />
          </ProjectLink>
        ) : null}
        {canLive && project.liveUrl ? (
          <ProjectLink href={project.liveUrl} label={tProject("ui.openLive")}>
            <LinkIcon className="h-3.5 w-3.5 shrink-0 text-zinc-300" />
          </ProjectLink>
        ) : null}
      </div>
    </Tile>
  );
  const techTile = (
    <Tile {...tile} order={4} title={tProject("ui.tech")} className="order-5">
      <ul className="flex flex-wrap gap-1.5">
        {project.tags.map((tag) => (
          <li key={tag}>
            <TechPill tag={tag} />
          </li>
        ))}
      </ul>
    </Tile>
  );

  // Below `lg` the columns dissolve (`contents`) into one list, sorted by `order-*`.
  const column = "contents lg:flex lg:min-w-0 lg:flex-col lg:gap-3";

  return (
    <div className="project-details-root mx-auto flex w-full min-w-0 max-w-[84rem] flex-1 flex-col pb-24 pr-4 sm:pr-6 md:pb-4">
      <div className="mb-2 flex w-full items-center justify-between gap-3">
        <button
          ref={backButtonRef}
          type="button"
          onClick={onBack}
          className={`project-details-back group inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-[#cfb69e] transition-colors hover:text-[#dfc9b3] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#cfb69e]/45 dark:text-[#cfb69e] dark:hover:text-[#dfc9b3] ${fontSans.className}`}
          aria-label={tProject("ui.back")}
        >
          <span
            aria-hidden
            className="inline-block -translate-y-px transition-transform duration-200 group-hover:-translate-x-0.5"
          >
            <svg
              viewBox="0 0 20 20"
              width="16"
              height="16"
              fill="currentColor"
              className="opacity-80 transition group-hover:opacity-100"
              aria-hidden
            >
              <path
                fillRule="evenodd"
                d="M12.79 3.2a.75.75 0 010 1.06L7.12 9.93a.2.2 0 000 .28l5.67 5.66a.75.75 0 11-1.06 1.06L5.3 10.4a.75.75 0 010-1.12l5.44-5.5a.75.75 0 011.05-.09z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <span className="underline-offset-2 group-hover:underline">
            {tProject("ui.back")}
          </span>
        </button>
        <button
          type="button"
          onClick={() => void copy(window.location.href)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-[#cfb69e] transition-colors hover:text-[#dfc9b3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cfb69e]/45 ${fontSans.className}`}
        >
          <CopyIcon copied={copied} className="h-3.5 w-3.5" />
          <span aria-live="polite">
            {copied ? tProject("ui.linkCopied") : tProject("ui.copyLink")}
          </span>
        </button>
      </div>
      <div
        role="region"
        aria-label={title}
        aria-hidden={visible ? undefined : true}
        className={`project-bento flex flex-col gap-3 lg:flex-row ${visible ? "" : "pointer-events-none"}`}
      >
        {phone ? (
          <>
            {demoTile}
            <div className="contents lg:order-3 lg:grid lg:min-w-0 lg:flex-1 lg:grid-cols-2 lg:grid-rows-[auto_1fr_auto] lg:gap-3">
              {heroTile}
              {aboutTile}
              {featuresTile}
              {infoTile}
              {techTile}
            </div>
          </>
        ) : (
          <>
            <div className={`${column} lg:flex-[1.38]`}>
              {demoTile}
              <div className="contents lg:order-3 lg:grid lg:grid-cols-[1fr_1.25fr] lg:gap-3">
                {infoTile}
                {techTile}
              </div>
            </div>
            <div className={`${column} lg:flex-1`}>
              {heroTile}
              {aboutTile}
              {featuresTile}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ProjectLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${fontSans.className} inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.06] px-2.5 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/60`}
    >
      {children}
      {label}
    </a>
  );
}
