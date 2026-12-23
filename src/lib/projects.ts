/** One item in a demo strip: a looping clip or a still. Paths are under `/public`. */
export type DemoMedia =
  | { kind: "video"; mp4: string; webm?: string; poster: string }
  | { kind: "image"; src: string };

/**
 * A recorded walkthrough of (part of) a project, shown in the detail view.
 * Captions and the tab label live in `messages/*.json` →
 * `Project.<id>.demos.<key>.{label,captions[]}` (captions index-aligned with `media`).
 */
export type ProjectDemo = {
  key: string;
  /**
   * `browser` = desktop window chrome, `phone` = device frame for mobile apps,
   * `bare` = plain glass card for recordings that bring their own framing.
   */
  frame: "browser" | "phone" | "bare";
  /** Text in the fake address bar (browser frame only). Defaults to the project title. */
  address?: string;
  /** Native capture size in CSS px; sets the aspect ratio. */
  width: number;
  height: number;
  media: readonly DemoMedia[];
};

/** Conventional demo folder layout: `/demos/<dir>/hero.{mp4,webm}`, `hero.webp`, `NN.webp`. */
function recordedDemo(
  dir: string,
  opts: Omit<ProjectDemo, "media" | "key"> & { key?: string; stills: number },
): ProjectDemo {
  const base = `/demos/${dir}`;
  return {
    key: opts.key ?? "app",
    frame: opts.frame,
    address: opts.address,
    width: opts.width,
    height: opts.height,
    media: [
      {
        kind: "video",
        mp4: `${base}/hero.mp4`,
        webm: `${base}/hero.webm`,
        poster: `${base}/hero.webp`,
      },
      ...Array.from({ length: opts.stills }, (_, i) => ({
        kind: "image" as const,
        src: `${base}/${String(i + 1).padStart(2, "0")}.webp`,
      })),
    ],
  };
}

export type Project = {
  id: ProjectId;
  /** Public repository or primary project URL. */
  href: string;
  /** Optional public live site / app URL (separate from source). */
  liveUrl?: string;
  /** Tech labels shown in stack card + detail (full detail view). */
  tags: readonly string[];
  /** Public path under `/public`, e.g. `/amori-icon.avif` */
  iconSrc?: string;
  /** `contain` avoids cropping logos with padding or square artwork (default `cover`). */
  iconObjectFit?: "cover" | "contain";
  /**
   * Icon chip behind `iconSrc`. Default `dark` (zinc). Use `light` for dark-on-light
   * artwork so it stays readable on stack cards and the carousel.
   */
  iconTileVariant?: "dark" | "light";
  /** Optional per-project image scaling for assets with transparent padding. */
  iconScale?: number;
  /** Optional emoji fallback if `iconSrc` is missing */
  icon?: string;
  /** Full CSS `background` for the projects stack card (e.g. linear-gradient). */
  stackTheme: {
    gradient: string;
    /**
     * `onLight`: reference-style black/zinc text on pale gradients.
     * `onDark` (default): light text for darker / saturated cards.
     */
    textTone?: "onLight" | "onDark";
  };
  /** Stable semantic status used for UI styling (locale-agnostic). */
  status: ProjectStatus;
  /** Recorded demos; more than one renders as tabs (e.g. web app + companion). */
  demos?: readonly ProjectDemo[];
};

export const PROJECT_IDS = [
  "amori",
  "quartermark",
  "yeetcraft",
  "lineup",
  "bookspace",
] as const;

export type ProjectId = (typeof PROJECT_IDS)[number];
/** Shown with their demo clips on the front page, in this order. */
export const FEATURED_PROJECT_IDS: readonly ProjectId[] = [
  "yeetcraft",
  "amori",
  "quartermark",
];

export type ProjectStatus = "deployed" | "wip" | "notDeployed" | "paused";

export const PROJECTS: readonly Project[] = [
  {
    id: "amori",
    href: "https://github.com/Nikolaj-Hvitfeldt/amori",
    tags: [
      "Expo",
      "React Native",
      "TypeScript",
      "NestJS",
      "Supabase",
      "PostgreSQL",
      "Reanimated",
    ],
    iconSrc: "/amori-icon.avif",
    icon: "💞",
    stackTheme: {
      textTone: "onDark",
      gradient:
        "linear-gradient(102deg, #1b1310 0%, #3a2a22 34%, #7a4e2e 70%, #e7a660 90%, #f1e4d1 104%)",
    },
    status: "deployed",
    demos: [
      recordedDemo("amori", { frame: "phone", width: 390, height: 844, stills: 4 }),
    ],
  },
  {
    id: "quartermark",
    href: "https://github.com/Nikolaj-Hvitfeldt/quartermark",
    tags: [
      "React",
      "TypeScript",
      "Vite",
      "C#",
      ".NET",
      "SignalR",
      "Zustand",
      "TanStack",
      "i18next",
    ],
    iconSrc: "/quartermark-icon.avif",
    icon: "🎉",
    stackTheme: {
      textTone: "onDark",
      gradient:
        "linear-gradient(102deg, #1e1b4b 0%, #3b1f7a 25%, #5b21b6 50%, #7041f4 74%, #c4b5fd 92%, #faf5ff 104%)",
    },
    status: "deployed",
    demos: [
      recordedDemo("quartermark", { frame: "bare", width: 1280, height: 800, stills: 4 }),
    ],
  },
  {
    id: "yeetcraft",
    href: "https://github.com/Nikolaj-Hvitfeldt/Yeetcraft",
    tags: [
      "Go",
      "React",
      "TypeScript",
      "Vite",
      "PostgreSQL",
      "Supabase",
      "Tailwind",
      "Wails",
      "SQLite",
    ],
    iconSrc: "/yeetcraft-icon.avif",
    icon: "🎮",
    stackTheme: {
      textTone: "onLight",
      gradient:
        "linear-gradient(102deg, #365314 0%, #4d7c0f 22%, #84cc16 44%, #c9dc7b 64%, #f7fee7 100%)",
    },
    status: "wip",
    demos: [
      recordedDemo("yeetcraft", {
        key: "web",
        frame: "browser",
        address: "yeetcraft · Hall of Shame",
        width: 1280,
        height: 800,
        stills: 4,
      }),
      recordedDemo("yeetcraft-companion", {
        key: "companion",
        frame: "bare",
        width: 1280,
        height: 800,
        stills: 3,
      }),
    ],
  },
  {
    id: "lineup",
    href: "https://github.com/andreasbbusk/lineup",
    tags: [
      "TypeScript",
      "Next.js",
      "Node.js",
      "Express",
      "PostgreSQL",
      "Tailwind",
      "Supabase",
      "TanStack",
      "Zustand",
      "Zod",
    ],
    iconSrc: "/lineup-icon.avif",
    icon: "🎵",
    stackTheme: {
      textTone: "onLight",
      gradient:
        "linear-gradient(102deg, #3b0764 0%, #6d28d9 26%, #7c3aed 42%, #9f52f2 58%, #ede9fe 88%, #faf5ff 100%)",
    },
    status: "notDeployed",
    demos: [
      recordedDemo("lineup", { frame: "phone", width: 390, height: 844, stills: 4 }),
    ],
  },
  {
    id: "bookspace",
    href: "https://github.com/Nikolaj-Hvitfeldt/bookSpace",
    tags: [
      "React Router",
      "React",
      "TypeScript",
      "MongoDB",
      "Tailwind CSS",
      "Vitest",
      "Playwright",
    ],
    iconSrc: "/bookspace-logo.avif",
    iconObjectFit: "contain",
    iconTileVariant: "light",
    icon: "📚",
    stackTheme: {
      textTone: "onLight",
      gradient:
        "linear-gradient(102deg, #431407 0%, #9a3412 22%, #c2410c 42%, #fdba74 68%, #fff7ed 100%)",
    },
    status: "notDeployed",
    demos: [
      recordedDemo("bookspace", { frame: "phone", width: 390, height: 844, stills: 4 }),
    ],
  },
] as const;

export function getProjectById(id: ProjectId | string): Project | undefined {
  return PROJECTS.find((p) => p.id === id);
}
