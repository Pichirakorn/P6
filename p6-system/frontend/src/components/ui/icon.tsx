import type { CSSProperties } from "react";

// Icons exported from the Figma design (public/icons). Each size is the SVG's own size.
const icons = {
  bell: 20,
  bolt: 18,
  chevron: 16,
  eye: 20,
  link: 20,
  logout: 18,
  moon: 20,
  "moon-sm": 18,
  "nav-dashboard": 20,
  "nav-import": 20,
  "nav-issues": 20,
  "nav-reports": 20,
  "nav-surveys": 20,
  plus: 18,
  "plus-sm": 16,
  results: 20,
  rounds: 20,
  search: 18,
  sliders: 20,
  sun: 18,
  tick: 21,
  "trend-down": 15,
  user: 18,
  "user-sm": 16,
} as const;

export type IconName = keyof typeof icons;

// The SVG is used as a mask, so the icon takes the text colour (currentColor).
// That lets one file work for active/inactive menu items and for light/dark mode.
export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  const size = icons[name];
  const style = {
    "--icon-src": `url(/icons/${name}.svg)`,
    width: size,
    height: size,
  } as CSSProperties;

  return <span aria-hidden="true" className={`icon ${className}`} style={style} />;
}
