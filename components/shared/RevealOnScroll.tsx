import type { ReactNode } from "react";

type RevealOnScrollProps = {
  children: ReactNode;
  className?: string;
  variant?: "rise" | "clip";
  refreshKey?: string | number;
};

/**
 * Pass-through layout wrapper kept for compatibility; scroll-triggered reveal
 * animations have been removed so content renders immediately at full opacity.
 */
export function RevealOnScroll({ children, className }: RevealOnScrollProps) {
  return <div className={className}>{children}</div>;
}
