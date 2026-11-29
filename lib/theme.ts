export const THEME_STORAGE_KEY = "blank:theme:v1";
export const THEME_EVENT = "blank:themechange";

export type Theme = "light" | "dark";

/**
 * Виконується до першого малювання, тому неправильної теми ніколи не видно.
 * Ручний вибір у сховищі має пріоритет над системним.
 */
export const THEME_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var s=localStorage.getItem(k);var d=s==="dark"||(s!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var e=document.documentElement;if(d){e.classList.add("dark")}else{e.classList.remove("dark")}e.style.colorScheme=d?"dark":"light"}catch(e){}})();`;

export function readTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function applyTheme(theme: Theme, persist = true): void {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Приватний режим: тема діє до перезавантаження, це краще за помилку.
    }
  }
  window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: theme }));
}

export function hasManualTheme(): boolean {
  try {
    return Boolean(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return false;
  }
}
