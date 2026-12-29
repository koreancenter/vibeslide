import React, { useState } from "react";
import { SlideData, SlideTransition, PresentationTheme } from "../types";
import {
  LayoutOptionItem,
  SLIDE_LAYOUT_OPTIONS,
  TransitionOptionItem,
  SLIDE_TRANSITION_OPTIONS,
  renderLayoutMiniWireframe,
  renderTemplateMiniWireframe,
} from "./editor/wireframeHelpers";
import { MarkdownPane } from "./editor/MarkdownPane";
import { OutlinePane } from "./editor/OutlinePane";
import { NotesPane } from "./editor/NotesPane";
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

type StudioTab = "outline" | "script" | "notes";

export const SlideEditor: React.FC<SlideEditorProps> = ({
  language,
  onUpdateSlide,
  onUpdateAllSlides,
  onSyncMarkdownToSlides,
  slides,
  activeSlideIndex,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlide,
  width,
  highlightedField,
  onHighlightedFieldChange,
  onCloseDrawer,
}) => {
  const isKo = language === "ko";
  const [activeTab, setActiveTab] = useState<StudioTab>("outline");

  const tabs: { id: StudioTab; labelKo: string; labelEn: string }[] = [
    { id: "outline", labelKo: "개요", labelEn: "Outline" },
    { id: "script", labelKo: "원고", labelEn: "Script" },
    { id: "notes", labelKo: "발표 노트", labelEn: "Notes" },
  ];

  return (
    <aside
      aria-label={isKo ? "슬라이드 스토리 & 스크립트 스튜디오" : "Slide Story & Script Studio"}
      className="h-full bg-[var(--bg-surface)] text-[var(--text-secondary)] border-r border-[var(--border-hairline)] flex flex-col shrink-0 overflow-hidden select-none font-sans transition-colors duration-150"
      style={{ width: width !== undefined ? `${width}px` : "380px" }}
    >
      {/* Drawer Header */}
      <div className="flex items-center justify-between px-4 h-10 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] shrink-0 select-none">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="font-sans text-xs font-semibold text-[var(--text-primary)] tracking-tight truncate">
            {isKo ? "스토리 스튜디오" : "Story Studio"}
          </span>
          <span
            className="text-[11px] font-mono tnum text-[var(--text-muted)]"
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

      {/* Clean Underline 3-Tab Switcher */}
      <div
        role="tablist"
        aria-label={isKo ? "스튜디오 탭" : "Studio Tabs"}
        className="flex items-center px-3 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] shrink-0 gap-1"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`relative px-2.5 h-8 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              {isKo ? tab.labelKo : tab.labelEn}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-1.5 bottom-0 h-[1.5px] bg-[var(--accent-solid)] rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Studio Pane */}
      {activeTab === "outline" && (
        <OutlinePane
          slides={slides}
          activeSlideIndex={activeSlideIndex}
          language={language}
          onSelectSlide={onSelectSlide}
          onUpdateSlide={onUpdateSlide}
          onAddSlide={onAddSlide}
          onDuplicateSlide={onDuplicateSlide}
          onDeleteSlide={onDeleteSlide}
          onMoveSlide={onMoveSlide}
          onOpenNotesTab={() => setActiveTab("notes")}
        />
      )}

      {activeTab === "script" && (
        <MarkdownPane
          slides={slides}
          activeSlideIndex={activeSlideIndex}
          onSelectSlide={onSelectSlide}
          onUpdateSlide={onUpdateSlide}
          onUpdateAllSlides={onUpdateAllSlides}
          onSyncMarkdownToSlides={onSyncMarkdownToSlides}
          highlightedField={highlightedField}
          onHighlightedFieldChange={onHighlightedFieldChange}
          onOpenNotesTab={() => setActiveTab("notes")}
        />
      )}

      {activeTab === "notes" && (
        <NotesPane
          slides={slides}
          activeSlideIndex={activeSlideIndex}
          language={language}
          onUpdateSlide={onUpdateSlide}
          onUpdateAllSlides={onUpdateAllSlides}
        />
      )}
    </aside>
  );
};
