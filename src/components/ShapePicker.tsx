import React, { useState } from "react";
import { X } from "lucide-react";
import {
  CanvasShapeStylePreset,
  CanvasShapeVariant,
  PresentationTheme,
} from "../types";
import {
  buildShapePresetStyle,
  SvgVectorShape,
} from "./canvas/shapeRenderUtils";
import { PopoverSurface } from "./ui/PopoverSurface";
import { IconButton } from "./ui/Button";

interface ShapePickerProps {
  theme: PresentationTheme;
  isKo?: boolean;
  onSelectShape: (variant: CanvasShapeVariant, preset: CanvasShapeStylePreset) => void;
  onClose: () => void;
}

const SHAPE_ITEMS: {
  variant: CanvasShapeVariant;
  label: string;
  labelKo: string;
  group: "basic" | "arrows";
}[] = [
  { variant: "rectangle", label: "Rectangle", labelKo: "사각형", group: "basic" },
  { variant: "rounded", label: "Rounded", labelKo: "둥근 사각형", group: "basic" },
  { variant: "circle", label: "Circle / Ellipse", labelKo: "원 / 타원", group: "basic" },
  { variant: "triangle", label: "Triangle", labelKo: "삼각형", group: "basic" },
  { variant: "diamond", label: "Diamond", labelKo: "마름모", group: "basic" },
  { variant: "callout", label: "Callout Bubble", labelKo: "말풍선", group: "basic" },
  { variant: "pill", label: "Badge Pill", labelKo: "캡슐 배지", group: "basic" },
  { variant: "line", label: "Accent Line", labelKo: "구분선", group: "basic" },
  { variant: "arrow-right", label: "Arrow Right", labelKo: "오른쪽 화살표", group: "arrows" },
  { variant: "arrow-left", label: "Arrow Left", labelKo: "왼쪽 화살표", group: "arrows" },
  { variant: "arrow-up", label: "Arrow Up", labelKo: "위쪽 화살표", group: "arrows" },
  { variant: "arrow-down", label: "Arrow Down", labelKo: "아래쪽 화살표", group: "arrows" },
  {
    variant: "arrow-bidirectional",
    label: "Two-Way Arrow",
    labelKo: "양방향 화살표",
    group: "arrows",
  },
];

const PRESETS: { id: CanvasShapeStylePreset; label: string; labelKo: string }[] = [
  { id: "solid", label: "Solid Fill", labelKo: "솔리드" },
  { id: "outline", label: "Outline Only", labelKo: "윤곽선" },
  { id: "glass", label: "Glassmorphism", labelKo: "글래스" },
  { id: "shadow", label: "Soft Shadow", labelKo: "소프트 섀도우" },
];

export const ShapePicker: React.FC<ShapePickerProps> = ({
  theme,
  isKo = false,
  onSelectShape,
  onClose,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<CanvasShapeStylePreset>("solid");

  const previewStyle = buildShapePresetStyle(selectedPreset, theme, false);
  const previewFill =
    previewStyle.backgroundColor && previewStyle.backgroundColor !== "transparent"
      ? previewStyle.backgroundColor
      : "transparent";
  const previewStroke = previewStyle.borderColor || theme.accentColor || "#3b82f6";
  const previewStrokeWidth = previewStyle.strokeWidth ?? 2;

  const basicShapes = SHAPE_ITEMS.filter((s) => s.group === "basic");
  const arrowShapes = SHAPE_ITEMS.filter((s) => s.group === "arrows");

  return (
    <PopoverSurface
      padding="panel"
      className="absolute left-0 bottom-full mb-2 w-[340px] space-y-3"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {isKo ? "도형 라이브러리" : "Shape Library"}
          </span>
          <span
            className="w-2.5 h-2.5 rounded-full border border-[var(--border-strong)]"
            style={{ backgroundColor: theme.accentColor }}
            title={isKo ? `테마 강조색: ${theme.name}` : `Theme Accent: ${theme.name}`}
          />
        </div>
        <IconButton
          type="button"
          size="xs"
          onClick={onClose}
          aria-label={isKo ? "도형 라이브러리 닫기" : "Close shape library"}
        >
          <X className="w-3.5 h-3.5" />
        </IconButton>
      </div>

      {/* Theme-Adaptive Style Presets */}
      <div>
        <div className="text-[11px] font-medium text-[var(--text-muted)] mb-1.5">
          {isKo ? "테마 연동 스타일" : "Theme Style Preset"}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {PRESETS.map((preset) => {
            const st = buildShapePresetStyle(preset.id, theme, false);
            const active = selectedPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedPreset(preset.id)}
                className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border text-center transition cursor-pointer ${
                  active
                    ? "bg-[var(--accent-tint)] border-[var(--accent-ink)] text-[var(--text-primary)]"
                    : "bg-[var(--bg-canvas)] hover:bg-[var(--hover-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
                }`}
              >
                <span
                  className="w-6 h-4 rounded-[3px] block"
                  style={{
                    backgroundColor: st.backgroundColor,
                    border: `${st.borderWidth || 1}px solid ${st.borderColor || "transparent"}`,
                    boxShadow: st.boxShadow,
                    backdropFilter: st.backdropFilter,
                  }}
                />
                <span className="text-[10px] font-medium leading-tight whitespace-nowrap">
                  {isKo ? preset.labelKo : preset.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Geometric & Callout Shapes */}
      <div>
        <div className="text-[11px] font-medium text-[var(--text-muted)] mb-1.5">
          {isKo ? "기본 도형" : "Shapes & Callouts"}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {basicShapes.map((item) => (
            <button
              key={item.variant}
              type="button"
              id={`btn-shape-${item.variant}`}
              onClick={() => onSelectShape(item.variant, selectedPreset)}
              className="group flex flex-col items-center justify-center gap-1 p-2 rounded-lg bg-[var(--bg-canvas)] hover:bg-[var(--hover-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition cursor-pointer"
              title={isKo ? item.labelKo : item.label}
            >
              <div className="w-7 h-6 flex items-center justify-center">
                <SvgVectorShape
                  variant={item.variant}
                  fill={previewFill}
                  stroke={previewStroke}
                  strokeWidth={previewStrokeWidth}
                  className="w-full h-full group-hover:scale-105 transition-transform"
                />
              </div>
              <span className="text-[10px] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate max-w-full">
                {isKo ? item.labelKo : item.label.split(" ")[0]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Block Arrows */}
      <div>
        <div className="text-[11px] font-medium text-[var(--text-muted)] mb-1.5">
          {isKo ? "블록 화살표" : "Block Arrows"}
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {arrowShapes.map((item) => (
            <button
              key={item.variant}
              type="button"
              id={`btn-shape-${item.variant}`}
              onClick={() => onSelectShape(item.variant, selectedPreset)}
              className="group flex flex-col items-center justify-center gap-1 p-1.5 rounded-lg bg-[var(--bg-canvas)] hover:bg-[var(--hover-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-ink)] transition cursor-pointer"
              title={isKo ? item.labelKo : item.label}
            >
              <div className="w-6 h-5 flex items-center justify-center">
                <SvgVectorShape
                  variant={item.variant}
                  fill={previewFill}
                  stroke={previewStroke}
                  strokeWidth={previewStrokeWidth}
                  className="w-full h-full group-hover:scale-105 transition-transform"
                />
              </div>
              <span className="text-[9px] text-[var(--text-muted)] group-hover:text-[var(--text-primary)] truncate max-w-full">
                {isKo
                  ? {
                      "arrow-bidirectional": "양방향",
                      "arrow-right": "우",
                      "arrow-left": "좌",
                      "arrow-up": "상",
                      "arrow-down": "하",
                    }[item.variant] || item.labelKo
                  : item.variant === "arrow-bidirectional"
                  ? "2-Way"
                  : item.variant.replace("arrow-", "")}
              </span>
            </button>
          ))}
        </div>
      </div>
    </PopoverSurface>
  );
};
