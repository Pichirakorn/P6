"use client";

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

// The theme lives on <html data-theme>, so every component that uses this hook
// (sidebar, top bar, the toggle on public pages) reads the same value.
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const readDark = () => document.documentElement.dataset.theme === "dark";

function applyTheme(dark: boolean) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  listeners.forEach((listener) => listener());
}

// Switches the theme. With `from` (the button that was pressed) the new theme spreads
// out in a circle from the middle of that button. Browsers without view transitions,
// and people who ask for less motion, get the change at once.
function setDark(dark: boolean, from?: HTMLElement) {
  const root = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (dark === readDark() || typeof document.startViewTransition !== "function" || calm) {
    applyTheme(dark);
    return;
  }

  const box = from?.getBoundingClientRect() ?? { left: window.innerWidth / 2, top: 0, width: 0, height: 0 };
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  try {
    // The page is captured before and after the callback, so React must finish
    // drawing the new theme inside it: flushSync makes the update synchronous.
    const transition = document.startViewTransition(() => {
      flushSync(() => applyTheme(dark));
    });
    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 560, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => {});
  } catch {
    applyTheme(dark);
  }
}

export function useTheme() {
  const dark = useSyncExternalStore(subscribe, readDark, () => false);
  return {
    dark,
    setDark,
    toggleTheme: (from?: HTMLElement) => setDark(!readDark(), from),
  };
}
