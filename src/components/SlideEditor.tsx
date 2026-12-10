import React from "react";
import { SlideData, SlideLayout, SlideTransition, PresentationTheme } from "../types";
import {
  LayoutOptionItem,
  SLIDE_LAYOUT_OPTIONS,
  TransitionOptionItem,
  SLIDE_TRANSITION_OPTIONS,
  renderLayoutMiniWireframe,
  renderTemplateMiniWireframe,
} from "./editor/wireframeHelpers";
import { MarkdownPane } from "./editor/MarkdownPane";
import { X } from "lucide-react";
import { IconButton } from "./ui/Button";

export type { LayoutOptionItem, TransitionOptionItem };
export {
  SLIDE_LAYOUT_OPTIONS,
  SLIDE_TRANSITION_OPTIONS,
  renderLayoutMiniWireframe,
  renderTemplateMiniWireframe,
};

export interface SlideEditorProps {
  slide: SlideData;
  language: string;
  onUpdateSlide?: (updated: SlideData, immediate?: boolean, actionDesc?: string) => void;
  onUpdateAllSlides?: (slides: SlideData[]) => void;
  onSyncMarkdownToSlides?: (slides: SlideData[]) => void;
  slides: SlideData[];
  activeSlideIndex: number;
  onSelectSlide: (index: number) => void;
  onAddSlide?: () => void;
  onDuplicateSlide?: (index: number) => void;
  onDeleteSlide?: (index: number) => void;
  onMoveSlide?: (fromIndex: number, toIndex: number) => void;
  onSelectTemplate?: (slides: SlideData[], templateName: string) => void;
  width?: number;
  theme?: PresentationTheme;
  onUpdateTheme?: (theme: PresentationTheme) => void;
  highlightedField?: string | null;
  onHighlightedFieldChange?: (field: string | null) => void;
  onHoverTransition?: (transition: SlideTransition | null) => void;
  onCloseDrawer?: () => void;
}

export const SlideEditor: React.FC<SlideEditorProps> = ({
  language,
  onUpdateAllSlides,
  onSyncMarkdownToSlides,
  slides,
  activeSlideIndex,
  onSelectSlide,
  width,
  highlightedField,
  onHighlightedFieldChange,
  onCloseDrawer,
}) => {
  const isKo = language === "ko";

  return (
    <aside
      aria-label={isKo ? "슬라이드 스크립트 드로어" : "Slide Script Drawer"}
      className="h-full bg-[var(--bg-surface)] text-[var(--text-secondary)] border-r border-[var(--border-hairline)] flex flex-col shrink-0 overflow-hidden select-none font-sans transition-colors duration-150"
      style={{ width: width !== undefined ? `${width}px` : "380px" }}
    >
      {/* Script Drawer Header */}
      <div className="flex items-center justify-between px-4 h-10 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] shrink-0 select-none">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="font-sans text-xs font-semibold text-[var(--text-primary)] tracking-tight truncate">
            {isKo ? "원고 스크립트" : "Script"}
          </span>
          <span
            className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]"
            title={isKo ? "현재 슬라이드 번호" : "Active Slide Index"}
          >
            {String(activeSlideIndex + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          </span>
        </div>

        {onCloseDrawer && (
          <IconButton
            type="button"
            size="xs"
            onClick={onCloseDrawer}
            tooltip={isKo ? "드로어 접기" : "Collapse Drawer"}
            shortcut="⌘\\"
            tooltipSide="bottom"
            aria-label={isKo ? "드로어 접기" : "Collapse Drawer"}
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
          </IconButton>
        )}
      </div>

      {/* Full-Height Content Editor */}
      <MarkdownPane
        slides={slides}
        activeSlideIndex={activeSlideIndex}
        onSelectSlide={onSelectSlide}
        onUpdateAllSlides={onUpdateAllSlides}
        onSyncMarkdownToSlides={onSyncMarkdownToSlides}
        highlightedField={highlightedField}
        onHighlightedFieldChange={onHighlightedFieldChange}
      />
    </aside>
  );
};
