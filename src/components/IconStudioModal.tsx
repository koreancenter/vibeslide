import React, { useMemo, useState } from "react";
import { Search, Sparkles, X } from "lucide-react";
import {
  ICON_REGISTRY,
  IconRegistryEntry,
} from "../data/iconRegistry";
import { useSlideContext } from "../context/SlideContext";
import { CanvasElement } from "../types";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalShell } from "./ui/ModalShell";
import { Input } from "./ui/FormControls";

interface IconStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SIZE_PRESETS = [
  { id: "sm", label: "Small", labelKo: "소", widthPct: 6, heightPct: 10.67 },
  { id: "md", label: "Medium", labelKo: "중", widthPct: 9, heightPct: 16 },
  { id: "lg", label: "Large", labelKo: "대", widthPct: 13, heightPct: 23.11 },
] as const;

export const IconStudioModal: React.FC<IconStudioModalProps> = ({ isOpen, onClose }) => {
  const {
    activeSlide,
    displayedTheme,
    handleUpdateSlide,
    setSelectedOverlayId,
    triggerToast,
    language,
  } = useSlideContext();

  const isKo = language === "ko";
  const [searchQuery, setSearchQuery] = useState("");
  const [iconColor, setIconColor] = useState<string>(displayedTheme.accentColor || "#3b82f6");
  const [strokeWidth, setStrokeWidth] = useState<number>(2);
  const [selectedSize, setSelectedSize] = useState<"sm" | "md" | "lg">("md");

  const colorSwatches = useMemo(() => {
    const base = [
      displayedTheme.accentColor || "#3b82f6",
      displayedTheme.accentSecondary || "#10b981",
      "#ffffff",
      "#0f172a",
      "#3b82f6",
      "#10b981",
      "#f59e0b",
      "#ef4444",
      "#8b5cf6",
    ];
    return Array.from(new Set(base.map((c) => c.toLowerCase())));
  }, [displayedTheme.accentColor, displayedTheme.accentSecondary]);

  const filteredIcons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ICON_REGISTRY.filter((entry) => {
      if (!q) return true;
      return (
        entry.id.toLowerCase().includes(q) ||
        entry.label.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.keywords.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [searchQuery]);

  if (!isOpen || !activeSlide) return null;

  const handleInsertIcon = (entry: IconRegistryEntry) => {
    const existing = activeSlide.overlayElements || [];
    const maxZ = existing.reduce((m, el) => Math.max(m, el.zIndex), 0);
    const sizeSpec = SIZE_PRESETS.find((s) => s.id === selectedSize) || SIZE_PRESETS[1];
    const offset = (existing.length % 5) * 2.5;

    const newIconEl: CanvasElement = {
      id: `ov_ico_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type: "icon",
      x: 45 + offset,
      y: 40 + offset,
      width: sizeSpec.widthPct,
      height: sizeSpec.heightPct,
      rotation: 0,
      zIndex: maxZ + 1,
      content: entry.id,
      style: {
        backgroundColor: "transparent",
        borderColor: "transparent",
        borderWidth: 0,
        borderRadius: 12,
        color: iconColor,
        strokeWidth,
        iconName: entry.id,
        opacity: 1,
      },
    };

    handleUpdateSlide(
      {
        ...activeSlide,
        overlayElements: [...existing, newIconEl],
      },
      true,
      isKo ? `아이콘 추가 (${entry.label})` : `Insert Icon (${entry.label})`
    );
    setSelectedOverlayId(newIconEl.id);
    triggerToast(
      isKo ? `"${entry.label}" 아이콘이 캔버스에 추가되었습니다.` : `Inserted "${entry.label}" icon.`
    );
    onClose();
  };

  return (
    <ModalShell
      isOpen={isOpen && Boolean(activeSlide)}
      onClose={onClose}
      size="2xl"
      height="lg"
      overlayClassName="select-none"
      ariaLabel={isKo ? "아이콘 에셋 스튜디오" : "Vector Icon Studio"}
    >
        <ModalHeader
          icon={Sparkles}
          title={isKo ? "아이콘 에셋 스튜디오" : "Vector Icon Studio"}
          helpText={
            isKo
              ? "색상, 선 두께, 크기를 설정한 뒤 원하는 벡터 아이콘을 클릭하면 현재 슬라이드 캔버스에 즉시 추가됩니다."
              : "Customize vector color, stroke width, and size, then click any icon to insert it onto the current slide."
          }
          helpAriaLabel={isKo ? "도움말" : "Help"}
          closeAriaLabel={isKo ? "아이콘 스튜디오 닫기" : "Close Icon Studio"}
          onClose={onClose}
        />

        {/* Consolidated 2-Row Editorial Control Strip */}
        <div className="px-5 py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2.5 shrink-0">
          {/* Row 1: Search + Tabular Count */}
          <div className="flex items-center gap-3">
            <Input
              uiSize="sm"
              surface="canvas"
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isKo
                  ? "아이콘 검색 (예: target, revenue, cloud, workflow...)"
                  : "Search icons (e.g. target, revenue, cloud, workflow...)"
              }
              leadingIcon={<Search className="w-4 h-4" />}
              trailingElement={
                searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer flex items-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : undefined
              }
              wrapperClassName="flex-1 min-w-0"
            />

            <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums whitespace-nowrap shrink-0">
              {filteredIcons.length} {isKo ? "개" : filteredIcons.length === 1 ? "icon" : "icons"}
            </span>
          </div>

          {/* Row 2: Inline Vector Customization (Color, Stroke, Size) without boxed pills */}
          <div className="pt-1 flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Color Swatches */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                {isKo ? "색상" : "Color"}
              </span>
              <div className="flex items-center gap-1.5">
                {colorSwatches.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setIconColor(hex)}
                    className={`w-4 h-4 rounded-sm border transition hover:scale-110 cursor-pointer ${
                      iconColor.toLowerCase() === hex
                        ? "border-[var(--text-primary)] ring-2 ring-[var(--accent-solid)]"
                        : "border-[var(--border-strong)]"
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
                <label
                  className="w-4 h-4 rounded-sm border border-[var(--border-strong)] overflow-hidden cursor-pointer flex items-center justify-center bg-gradient-to-tr from-rose-500 via-amber-400 to-blue-500"
                  title={isKo ? "사용자 지정 색상" : "Custom Color"}
                >
                  <input
                    type="color"
                    value={iconColor.startsWith("#") ? iconColor : "#3b82f6"}
                    onChange={(e) => setIconColor(e.target.value)}
                    className="opacity-0 w-full h-full cursor-pointer"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {/* Stroke Width */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                  {isKo ? "선 두께" : "Stroke"}
                </span>
                <div className="flex items-center gap-0.5">
                  {[1.25, 1.75, 2, 2.75].map((sw) => (
                    <button
                      key={sw}
                      type="button"
                      onClick={() => setStrokeWidth(sw)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono tabular-nums cursor-pointer transition whitespace-nowrap ${
                        strokeWidth === sw
                          ? "bg-[var(--accent-tint)] text-[var(--accent-ink)] font-semibold"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
                      }`}
                    >
                      {sw}px
                    </button>
                  ))}
                </div>
              </div>

              {/* Default Size */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                  {isKo ? "크기" : "Size"}
                </span>
                <div className="flex items-center gap-0.5">
                  {SIZE_PRESETS.map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => setSelectedSize(sz.id)}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition whitespace-nowrap ${
                        selectedSize === sz.id
                          ? "bg-[var(--accent-tint)] text-[var(--accent-ink)] font-semibold"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
                      }`}
                    >
                      {isKo ? sz.labelKo : sz.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Flattened Editorial Icon Grid (Zero Card-in-Card Nesting) */}
        <ModalBody className="p-5" padded={false}>
          {filteredIcons.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-[var(--text-muted)] text-xs">
              <Search className="w-7 h-7 mb-2 opacity-40" />
              <p>{isKo ? "일치하는 아이콘이 없습니다." : "No matching icons found."}</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
              {filteredIcons.map((entry) => {
                const IconComp = entry.component;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    id={`btn-icon-${entry.id}`}
                    onClick={() => handleInsertIcon(entry)}
                    className="group flex flex-col items-center justify-center gap-2 py-3.5 px-2.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--hover-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-solid)]/45 transition cursor-pointer"
                    title={entry.label}
                  >
                    <IconComp
                      className="w-6 h-6 group-hover:scale-110 transition-transform"
                      style={{ color: iconColor }}
                      strokeWidth={strokeWidth}
                    />
                    <span className="text-[11px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate max-w-full">
                      {entry.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </ModalBody>
    </ModalShell>
  );
};
