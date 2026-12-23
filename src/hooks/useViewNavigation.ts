"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import type { View } from "@/components/SideNav";
import { getProjectById, type ProjectId } from "@/lib/projects";
import { travelThroughSky } from "@/lib/sky";

type Route = { view: View; projectId: ProjectId | null };

/** `#about`, `#projects`, … and `#projects/<id>` for a single project. */
function parseHash(hash: string): Route {
  const [value, id] = hash.replace("#", "").toLowerCase().split("/");
  if (value === "projects") {
    return { view: value, projectId: getProjectById(id ?? "")?.id ?? null };
  }
  if (
    value === "about" ||
    value === "experience" ||
    value === "contact"
  ) {
    return { view: value, projectId: null };
  }
  return { view: "home", projectId: null };
}

const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const EXIT_MS = 110;
const ENTER_MS = 340;
const MORPH_MS = 460;

const currentView = () =>
  document.querySelector<HTMLElement>(".view-home, .view-panel");

const homeCard = (name: string) =>
  document.querySelector<HTMLElement>(`[data-view-card="${name}"]`);

/**
 * Moves the glass panel between a home card and the full screen. It is laid out at
 * full size (`.view-morph`) and only transformed, so the GPU can run it alone. It
 * turns see-through as it grows, to keep the stars streaming past in view.
 */
function morphPanel(panel: HTMLElement, card: DOMRect, opening: boolean) {
  const atCard =
    `translate(${card.left}px, ${card.top}px) ` +
    `scale(${card.width / panel.offsetWidth}, ${card.height / panel.offsetHeight})`;
  return [
    panel.animate(
      { transform: opening ? [atCard, "none"] : ["none", atCard] },
      { duration: MORPH_MS, easing: EASE_OUT },
    ),
    panel.animate(
      opening
        ? [{ opacity: 0.9 }, { opacity: 0.45, offset: 0.35 }, { opacity: 0 }]
        : [{ opacity: 0 }, { opacity: 0.7, offset: 0.3 }, { opacity: 0 }],
      { duration: MORPH_MS },
    ),
  ];
}

/**
 * Hash-driven views. The old view fades out, then the new one fades in while a
 * glass panel (`panelRef`) grows out of the clicked home card (`data-view-card`),
 * or shrinks back into it. Only `transform` and `opacity` are animated: the
 * View Transitions API looked the same but ran layout on every frame.
 */
export function useViewNavigation(
  reduceMotion: boolean,
  panelRef: RefObject<HTMLElement | null>,
) {
  const [view, setView] = useState<View>("home");
  const [projectId, setProjectId] = useState<ProjectId | null>(null);
  /** The project to show once `projects` is on screen. */
  const projectRef = useRef<ProjectId | null>(null);
  /** The view on screen, and the one we are heading for. */
  const viewRef = useRef<View>("home");
  const targetRef = useRef<View>("home");
  const running = useRef<Animation[]>([]);

  const show = useCallback(
    ({ view: next, projectId: nextProject }: Route) => {
      projectRef.current = nextProject;
      // Already there: ProjectsStack animates between the list and a project.
      if (viewRef.current === next) setProjectId(nextProject);
      if (targetRef.current === next) return;
      targetRef.current = next;
      delete document.documentElement.dataset.intro;

      // A newer navigation takes over from whatever is still moving, and fades on
      // from the current opacity so quick clicks never flash.
      const outgoing = currentView();
      const opacity = outgoing ? Number(getComputedStyle(outgoing).opacity) : 1;
      running.current.forEach((animation) => animation.cancel());
      running.current = [];
      const from = viewRef.current;
      if (from === next) return;

      const commit = () => {
        viewRef.current = next;
        flushSync(() => {
          setView(next);
          setProjectId(projectRef.current);
        });
        window.scrollTo({ top: 0, behavior: "instant" });
      };

      if (reduceMotion || !outgoing) {
        commit();
        return;
      }

      travelThroughSky(next === "home" ? -1 : 1);
      const panel = panelRef.current;
      const openedCard = from === "home"
          ? ((nextProject && homeCard(`${next}/${nextProject}`)) ?? homeCard(next))
          : null;
      if (panel && openedCard) {
        const card = openedCard.getBoundingClientRect();
        running.current.push(...morphPanel(panel, card, true));
      }

      const exit = outgoing.animate(
        { opacity: [opacity, 0] },
        { duration: EXIT_MS, easing: "ease-out", fill: "forwards" },
      );
      running.current.push(exit);
      exit.onfinish = () => {
        commit();
        const enter = currentView()?.animate(
          {
            opacity: [0, 1],
            transform: [`translateY(${next === "home" ? 0 : 14}px)`, "none"],
          },
          { duration: ENTER_MS, easing: EASE_OUT },
        );
        if (enter) running.current.push(enter);
        const closedCard = next === "home" ? homeCard(from) : null;
        if (panel && closedCard) {
          const card = closedCard.getBoundingClientRect();
          running.current.push(...morphPanel(panel, card, false));
        }
      };
    },
    [panelRef, reduceMotion],
  );

  // Deep links open directly on their section, without a transition.
  useEffect(() => {
    const openInitial = () => {
      const initial = parseHash(window.location.hash);
      viewRef.current = initial.view;
      targetRef.current = initial.view;
      projectRef.current = initial.projectId;
      setView(initial.view);
      setProjectId(initial.projectId);
    };
    openInitial();
  }, []);

  // Unhide home (see PRE_PAINT_SCRIPT) only once the section has replaced it.
  useEffect(() => {
    if (view !== "home") delete document.documentElement.dataset.deepLink;
  }, [view]);

  useEffect(() => {
    const onHashChange = () => show(parseHash(window.location.hash));
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [show]);

  const navigateTo = useCallback(
    (next: View) => {
      if (next === "home") {
        if (targetRef.current !== "home") {
          window.history.pushState(
            null,
            "",
            `${window.location.pathname}${window.location.search}`,
          );
        }
        show({ view: "home", projectId: null });
        return;
      }
      window.location.hash = next;
    },
    [show],
  );

  /** Keeps the address in step when ProjectsStack opens or closes a project. */
  const onProjectChange = useCallback((id: ProjectId | null) => {
    projectRef.current = id;
    setProjectId(id);
    window.history.pushState(null, "", id ? `#projects/${id}` : "#projects");
  }, []);

  return { view, projectId, navigateTo, onProjectChange };
}
