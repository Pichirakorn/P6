"use client";

import { useTheme } from "@/hooks/use-theme";
import { Icon } from "./icon";

// Moon button for pages outside the admin shell (login, respondent page).
// It shares its state with the sidebar and top bar through useTheme.
export function ThemeToggle() {
  const { dark, toggleTheme } = useTheme();
  return (
    <button
      aria-label={dark ? "สลับเป็นโหมดสว่าง" : "สลับเป็นโหมดมืด"}
      className="icon-btn theme-btn"
      onClick={(event) => toggleTheme(event.currentTarget)}
      type="button"
    >
      {/* Keyed on the theme so the icon turns in again after each change */}
      <Icon key={dark ? "dark" : "light"} name="moon" />
    </button>
  );
}
