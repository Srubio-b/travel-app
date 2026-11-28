import { ViewTransition, type ReactNode } from "react";

type PageTransitionProps = {
  children: ReactNode;
  transitionKey?: string;
};

/**
 * Native React 19 / Next.js 16 View Transition boundary for public pages.
 * Must wrap the outermost DOM container directly (zero DOM nodes above it) so
 * enter/exit snapshots fire reliably on route transitions with a clean 220ms
 * crossfade while GSAP choreographs per-page element entrances.
 */
export function PageTransition({ children, transitionKey }: PageTransitionProps) {
  return (
    <ViewTransition
      key={transitionKey}
      enter={{
        "nav-forward": "page-enter-forward",
        "nav-back": "page-enter-back",
        default: "page-enter-forward",
      }}
      exit={{
        "nav-forward": "page-exit-forward",
        "nav-back": "page-exit-back",
        default: "page-exit-forward",
      }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
