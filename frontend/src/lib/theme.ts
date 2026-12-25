const THEME_KEY = "bop_theme_v1";

export type BopTheme = "dark" | "light";

export function getTheme(): BopTheme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function applyTheme(theme: BopTheme): void {
  if (typeof document === "undefined") return;
  if (theme === "dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function toggleTheme(): BopTheme {
  const next: BopTheme = getTheme() === "dark" ? "light" : "dark";
  applyTheme(next);
  return next;
}
