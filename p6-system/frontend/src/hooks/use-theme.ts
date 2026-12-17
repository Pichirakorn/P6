"use client";

import { useEffect, useState } from "react";

// Keep React theme state in sync with the root HTML attribute used by the CSS.
// The selection currently resets to light mode when the page is reloaded.
export function useTheme() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  return {
    dark,
    toggleTheme: () => setDark((current) => !current),
  };
}
