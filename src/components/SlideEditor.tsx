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
import { FileText } from "lucide-react";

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
}) => {
  const isKo = language === "ko";

  return (
    <aside
      className="h-full bg-[#090b0f] text-slate-300 border-r border-white/[0.08] flex flex-col shrink-0 overflow-hidden select-none font-sans"
      style={{ width: width !== undefined ? `${width}px` : "384px" }}
    >
      {/* Sidebar Header */}
      <div className="flex items-center justify-between bg-[#0e1118] border-b border-white/[0.08] px-3.5 h-9 shrink-0 select-none">
        <div className="flex items-center space-x-2">
          <FileText className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-xs font-semibold text-slate-200 tracking-tight">
            {isKo ? "슬라이드 내용 편집" : "Content Editor"}
          </span>
        </div>

        {/* Unboxed slide count indicator */}
        <span
          className="text-[11px] font-mono tabular-nums text-slate-400"
          title={isKo ? "현재 슬라이드 번호" : "Active Slide Index"}
        >
          {activeSlideIndex + 1} / {slides.length}
        </span>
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
