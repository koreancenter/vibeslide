import React, { useEffect, useState } from "react";
import { Check, Palette, UserCheck } from "lucide-react";
import { PresentationTheme } from "../types";
import { PRESENTATION_THEMES } from "../data/themes";
import { useModalContext } from "../context/ModalContext";
import { useSlideContext } from "../context/SlideContext";
import { useAuthContext } from "../context/AuthContext";
import { loadGoogleFont } from "../utils/googleFonts";
import { PopoverSurface } from "./ui/PopoverSurface";
import { SegmentedControl } from "./ui/FormControls";

const ORDERED_THEME_IDS = [
  "korean-spring",
  "korean-summer",
  "korean-autumn",
  "korean-winter",
  "black-and-white",
  "elegant-dark",
  "navy-executive",
  "emerald-partnership",
  "slate-minimal",
  "dark-luxury",
];

function getCompactThemeName(theme: PresentationTheme, isKo: boolean): string {
  switch (theme.id) {
    case "korean-spring":
      return isKo ? "봄 · 벚꽃" : "Spring · Blossom";
    case "korean-summer":
      return isKo ? "여름 · 동해" : "Summer · Sea";
    case "korean-autumn":
      return isKo ? "가을 · 단풍" : "Autumn · Maple";
    case "korean-winter":
      return isKo ? "겨울 · 설야" : "Winter · Snow";
    case "black-and-white":
      return isKo ? "수묵 · 흑백" : "Black & White";
    default:
      return theme.name;
  }
}

interface ThemeDropdownProps {
  onClose: () => void;
}

export const ThemeDropdown: React.FC<ThemeDropdownProps> = ({ onClose }) => {
  const modalCtx = useModalContext();
  const {
    slides,
    activeSlide,
    activeSlideIndex,
    currentTheme,
    setCurrentTheme,
    setPreviewTheme,
    setSlidesWithHistory,
    triggerToast,
    language,
  } = useSlideContext();
  const { user, isAuthenticated, updateProfile } = useAuthContext();

  const isKo = language === "ko";
  const [applyScope, setApplyScope] = useState<"all" | "current">("all");

  useEffect(() => {
    for (const t of PRESENTATION_THEMES) {
      if (t.headingFont) loadGoogleFont(t.headingFont);
      if (t.bodyFont) loadGoogleFont(t.bodyFont);
    }
    return () => {
      setPreviewTheme(null);
    };
  }, [setPreviewTheme]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setPreviewTheme(null);
        onClose();
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose, setPreviewTheme]);

  const orderedThemes = [
    ...ORDERED_THEME_IDS.map((id) => PRESENTATION_THEMES.find((t) => t.id === id)).filter(
      (t): t is PresentationTheme => Boolean(t)
    ),
    ...PRESENTATION_THEMES.filter((t) => !ORDERED_THEME_IDS.includes(t.id)),
  ];

  const activeEffectiveThemeId = activeSlide?.themeOverride || currentTheme.id;
  const activeEffectiveTheme =
    PRESENTATION_THEMES.find((t) => t.id === activeEffectiveThemeId) || currentTheme;

  const handleApplyTheme = (themeToApply: PresentationTheme) => {
    setPreviewTheme(null);

    if (applyScope === "current" && activeSlide) {
      const updated = slides.map((s, idx) =>
        idx === activeSlideIndex
          ? {
              ...s,
              themeOverride: themeToApply.id,
              customBg: undefined,
              customAccentColor: undefined,
              customAccentSecondary: undefined,
              customBadgeBg: undefined,
              customBadgeText: undefined,
            }
          : s
      );
      setSlidesWithHistory(
        updated,
        `슬라이드 ${activeSlideIndex + 1} 테마 변경: ${themeToApply.name}`,
        activeSlideIndex,
        true
      );
      triggerToast(
        isKo
          ? `슬라이드 #${activeSlideIndex + 1}에 "${getCompactThemeName(themeToApply, true)}" 적용됨`
          : `Applied "${getCompactThemeName(themeToApply, false)}" to slide #${activeSlideIndex + 1}.`
      );
      return;
    }

    setCurrentTheme(themeToApply);
    const hasPerSlideOverrides = slides.some(
      (s) => s.themeOverride || s.customBg || s.customAccentColor
    );
    if (hasPerSlideOverrides) {
      const cleaned = slides.map((s) => ({
        ...s,
        themeOverride: undefined,
        customBg: undefined,
        customAccentColor: undefined,
        customAccentSecondary: undefined,
        customBadgeBg: undefined,
        customBadgeText: undefined,
      }));
      setSlidesWithHistory(
        cleaned,
        `테마 적용: ${themeToApply.name}`,
        activeSlideIndex,
        true
      );
    }

    triggerToast(
      isKo
        ? `전체 슬라이드에 "${getCompactThemeName(themeToApply, true)}" 적용됨`
        : `Applied "${getCompactThemeName(themeToApply, false)}" to all slides.`
    );
  };

  const handleSavePreferredToAccount = async () => {
    if (!isAuthenticated) {
      setPreviewTheme(null);
      onClose();
      modalCtx.openModal("auth");
      return;
    }
    const updated = await updateProfile({ preferredThemeId: activeEffectiveTheme.id });
    if (updated) {
      triggerToast(
        isKo
          ? `"${getCompactThemeName(activeEffectiveTheme, true)}" 테마를 기본값으로 저장했습니다.`
          : `Saved "${getCompactThemeName(activeEffectiveTheme, false)}" as default theme.`
      );
    }
  };

  return (
    <PopoverSurface
      id="theme-dropdown-popover"
      role="dialog"
      aria-label={isKo ? "슬라이드 테마" : "Slide Theme"}
      padding="none"
      className="absolute top-full right-0 mt-1.5 w-[292px] sm:w-[312px] overflow-hidden"
    >
      {/* Compact Header & Scope Toggle */}
      <div className="px-3 py-2 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap">
            {isKo ? "테마" : "Theme"}
          </span>
          {activeSlide?.themeOverride && (
            <span className="text-[10px] text-[var(--accent-ink)] font-mono tabular-nums truncate">
              · #{activeSlideIndex + 1}
            </span>
          )}
        </div>

        <SegmentedControl
          size="xs"
          value={applyScope}
          onChange={setApplyScope}
          options={[
            {
              id: "theme-scope-all",
              value: "all",
              label: isKo ? "전체 슬라이드" : "All Slides",
            },
            {
              id: "theme-scope-current",
              value: "current",
              label: isKo ? "현재만" : "This Slide",
            },
          ]}
        />
      </div>

      {/* Unified Visual Theme Swatch Grid (No text labels, no 2-tier split) */}
      <div className="p-3">
        <div className="grid grid-cols-5 gap-2">
          {orderedThemes.map((theme) => {
            const isActive = activeEffectiveThemeId === theme.id;
            const label = getCompactThemeName(theme, isKo);

            return (
              <button
                key={theme.id}
                type="button"
                onMouseEnter={() => setPreviewTheme(theme)}
                onMouseLeave={() => setPreviewTheme(null)}
                onFocus={() => setPreviewTheme(theme)}
                onBlur={() => setPreviewTheme(null)}
                onClick={() => handleApplyTheme(theme)}
                title={label}
                aria-label={label}
                aria-pressed={isActive}
                className={`group relative aspect-[16/11] w-full rounded-md border overflow-hidden flex flex-col justify-between p-1.5 transition-transform duration-150 cursor-pointer hover:scale-[1.04] ${
                  isActive
                    ? "ring-2 ring-[var(--accent-solid)] ring-offset-1 ring-offset-[var(--bg-surface)]"
                    : "hover:ring-1 hover:ring-[var(--border-strong)]"
                }`}
                style={{
                  backgroundColor: theme.canvasBg,
                  borderColor: theme.borderColor,
                }}
              >
                <span
                  className="absolute top-0 left-0 right-0 h-[3px]"
                  style={{
                    background: `linear-gradient(90deg, ${theme.accentColor}, ${theme.accentSecondary})`,
                  }}
                />
                <span className="flex flex-col gap-1 mt-1" aria-hidden="true">
                  <span
                    className="block h-[2.5px] w-4/5 rounded-full"
                    style={{ backgroundColor: theme.textColor, opacity: 0.85 }}
                  />
                  <span
                    className="block h-[2px] w-1/2 rounded-full"
                    style={{ backgroundColor: theme.accentColor }}
                  />
                </span>
                <span className="flex items-center gap-1 mt-auto" aria-hidden="true">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: theme.accentColor }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: theme.accentSecondary }}
                  />
                </span>
                {isActive && (
                  <span className="absolute bottom-1 right-1 w-3.5 h-3.5 rounded-full bg-[var(--accent-solid)] text-white flex items-center justify-center shadow-xs">
                    <Check className="w-2.5 h-2.5" strokeWidth={2.5} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quiet Compact Footer */}
      <div className="px-3 py-2 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] flex items-center justify-between gap-2">
        <button
          type="button"
          id="theme-dropdown-brandkit"
          onClick={() => {
            setPreviewTheme(null);
            onClose();
            modalCtx.openModal("brandKit");
          }}
          className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
        >
          <Palette className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          <span>{isKo ? "브랜드 키트..." : "Brand Kit..."}</span>
        </button>

        <button
          type="button"
          id="theme-dropdown-save-default"
          onClick={handleSavePreferredToAccount}
          className="text-[11px] font-medium text-[var(--accent-ink)] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <UserCheck className="w-3 h-3" />
          <span>
            {isAuthenticated && user
              ? isKo
                ? "기본 테마로 저장"
                : "Save as Default"
              : isKo
              ? "로그인 후 저장"
              : "Sign In to Save"}
          </span>
        </button>
      </div>
    </PopoverSurface>
  );
};
