import type { ReactNode } from "react";
import { Spotlight } from "@/components/Spotlight";

type BlockProps = {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  /** `bento` = home grid; `bentoAvatar` = same with a clearer right edge for the split avatar. */
  variant?: "default" | "bento" | "bentoAvatar";
  /** Section this card morphs into when opened (see useViewNavigation). */
  viewCard?: string;
};

export function Block({
  children,
  className,
  onClick,
  variant = "default",
  viewCard,
}: BlockProps) {
  const extra = className ? ` ${className}` : "";
  const surface =
    variant === "bentoAvatar"
      ? "surface-glass-bento-avatar"
      : variant === "bento"
        ? "surface-glass-bento"
        : "surface-glass";

  if (onClick) {
    return (
      <button
        type="button"
        data-view-card={viewCard}
        onClick={onClick}
        className={`${surface} surface-glass-hover block w-full p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 motion-reduce:transition-none sm:p-6 dark:focus-visible:ring-zinc-500${extra}`}
      >
        {children}
        <Spotlight />
      </button>
    );
  }

  return (
    <section className={`${surface} p-6 sm:p-8${extra}`}>{children}</section>
  );
}
