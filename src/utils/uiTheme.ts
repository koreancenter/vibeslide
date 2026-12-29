import { useEffect, useState, useCallback } from "react";

export type UiThemeMode = "light" | "dark" | "system";
export type ResolvedUiTheme = "light" | "dark";

const STORAGE_KEY = "ai_slide_ui_theme_v2";
const THEME_CHANGE_EVENT = "ai-slide-ui-theme-change";

export function getStoredUiTheme(): UiThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === "light" || val === "dark" || val === "system") {
      return val;
    }
  } catch {
    // Ignore storage error
  }
  return "light"; // Crisp Light default
}

export function resolveUiTheme(mode: UiThemeMode): ResolvedUiTheme {
  if (mode === "light" || mode === "dark") return mode;
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

export function applyUiThemeToDocument(mode: UiThemeMode): ResolvedUiTheme {
  const resolved = resolveUiTheme(mode);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    if (resolved === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    root.dataset.uiTheme = resolved;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", resolved === "dark" ? "#0a0c10" : "#fafafa");
    }
  }
  return resolved;
}

export function setStoredUiTheme(mode: UiThemeMode): ResolvedUiTheme {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore storage error
    }
  }
  const resolved = applyUiThemeToDocument(mode);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: { mode, resolved } }));
  }
  return resolved;
}

export function useUiTheme() {
  const [mode, setModeState] = useState<UiThemeMode>(() => getStoredUiTheme());
  const [resolved, setResolved] = useState<ResolvedUiTheme>(() =>
    applyUiThemeToDocument(getStoredUiTheme())
  );

  useEffect(() => {
    setResolved(applyUiThemeToDocument(mode));
  }, [mode]);

  useEffect(() => {
    const onCustomChange = () => {
      const nextMode = getStoredUiTheme();
      setModeState(nextMode);
      setResolved(applyUiThemeToDocument(nextMode));
    };

    const media =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;

    const onMediaChange = () => {
      if (getStoredUiTheme() === "system") {
        setResolved(applyUiThemeToDocument("system"));
      }
    };

    window.addEventListener(THEME_CHANGE_EVENT, onCustomChange);
    media?.addEventListener?.("change", onMediaChange);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, onCustomChange);
      media?.removeEventListener?.("change", onMediaChange);
    };
  }, []);

  const setUiTheme = useCallback((nextMode: UiThemeMode) => {
    setModeState(nextMode);
    setResolved(setStoredUiTheme(nextMode));
  }, []);

  const toggleUiTheme = useCallback(() => {
    const next: UiThemeMode = resolved === "dark" ? "light" : "dark";
    setModeState(next);
    setResolved(setStoredUiTheme(next));
  }, [resolved]);

  return {
    mode,
    resolved,
    isDark: resolved === "dark",
    setUiTheme,
    toggleUiTheme,
  };
}
