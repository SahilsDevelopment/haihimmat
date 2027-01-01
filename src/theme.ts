export type ThemeChoice = "light" | "dark";

const KEY = "haihimmat.theme";

export function systemTheme(): ThemeChoice {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function readStoredTheme(): ThemeChoice | null {
  const value = localStorage.getItem(KEY);
  return value === "light" || value === "dark" ? value : null;
}

export function resolveTheme(): ThemeChoice {
  return readStoredTheme() ?? systemTheme();
}

export function applyTheme(theme: ThemeChoice) {
  document.documentElement.dataset.theme = theme;
}

export function saveTheme(theme: ThemeChoice) {
  localStorage.setItem(KEY, theme);
  applyTheme(theme);
}
