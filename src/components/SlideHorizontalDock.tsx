import React, { useState, useRef, useEffect } from "react";
import { SlideData } from "../types";
import { Plus, Trash2, Copy, GripVertical, ChevronDown, ChevronUp, Layers, BookmarkPlus, ArrowLeft, ArrowRight, Sparkles, ZoomOut, ZoomIn, Maximize } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { renderLayoutMiniWireframe } from "./editor/wireframeHelpers";
import { getJapaneseFallbackText } from "../utils/translationDictionary";
import { useSlideContext } from "../context/SlideContext";

export interface SlideHorizontalDockProps {
  slides: SlideData[];
  activeSlideIndex: number;
  onSelectSlide: (index: number) => void;
  onAddSlide: () => void;
  onDuplicateSlide: (index: number) => void;
  onDeleteSlide: (index: number) => void;
  onMoveSlide?: (fromIndex: number, toIndex: number) => void;
  language?: string;
  onToggleCollapse?: (collapsed: boolean) => void;
}

export const SlideHorizontalDock: React.FC<SlideHorizontalDockProps> = ({
  slides,
  activeSlideIndex,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlide,
  language = "ko",
  onToggleCollapse,
}) => {
  const {
    setSaveTemplateTargetIndex,
    isAnimationTimelineOpen,
    setIsAnimationTimelineOpen,
    canvasZoom,
    setCanvasZoom,
    isAutoFit,
    setIsAutoFit,
    recalculateAutoFit,
    triggerToast,
  } = useSlideContext();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    slideIndex: number;
    x: number;
    y: number;
  } | null>(null);
  const activeThumbRef = useRef<HTMLDivElement | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const isKo = language === "ko";

  useEffect(() => {
    if (!contextMenu) return;
    const handleDismiss = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setContextMenu(null);
    };
    window.addEventListener("mousedown", handleDismiss);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("mousedown", handleDismiss);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [contextMenu]);

  // Automatically scroll active card into view when activeSlideIndex changes
  useEffect(() => {
    if (activeThumbRef.current) {
      activeThumbRef.current.scrollIntoView({
        behavior: "smooth",
        inline: "nearest",
        block: "nearest",
      });
    }
  }, [activeSlideIndex, isCollapsed]);

  const handleToggle = () => {
    const nextState = !isCollapsed;
    setIsCollapsed(nextState);
    if (onToggleCollapse) onToggleCollapse(nextState);
  };

  if (isCollapsed) {
    return (
      <div className="h-9 bg-[#090b0f] border-t border-white/[0.08] px-3.5 flex items-center justify-between text-xs text-slate-400 shrink-0 select-none z-20">
        <button
          type="button"
          onClick={handleToggle}
          className="flex items-center space-x-2 text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <Layers className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-medium text-[11px] tracking-tight">
            {isKo ? "슬라이드 관리" : "Slide Management"}
          </span>
          <span className="text-[10px] font-mono tabular-nums text-slate-400">
            {activeSlideIndex + 1} / {slides.length}
          </span>
        </button>

        <div className="flex items-center space-x-1.5">
          {/* Compact Zoom & Fit Controls */}
          <div className="hidden sm:flex items-center space-x-0.5 bg-[#0e1118] border border-white/[0.08] rounded-md px-1 py-0.5 text-[11px] text-slate-300 font-mono select-none shrink-0">
            <button
              type="button"
              id="btn-zoom-out"
              onClick={() => {
                setIsAutoFit(false);
                setCanvasZoom((z) => Math.max(z - 10, 50));
              }}
              className="w-5 h-5 flex items-center justify-center hover:bg-white/[0.08] text-slate-400 hover:text-white rounded transition-colors cursor-pointer"
              title={isKo ? "축소" : "Zoom Out"}
              aria-label={isKo ? "축소" : "Zoom Out"}
            >
              <ZoomOut className="w-3 h-3" />
            </button>
            <button
              type="button"
              id="btn-zoom-reset"
              onClick={() => {
                setIsAutoFit(false);
                setCanvasZoom(100);
              }}
              className="px-1 py-0.5 hover:bg-white/[0.08] rounded text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer text-center min-w-[36px] tabular-nums"
              title={isKo ? "100%로 초기화" : "Reset to 100%"}
              aria-label={isKo ? "100%로 초기화" : "Reset to 100%"}
            >
              {canvasZoom}%
            </button>
            <button
              type="button"
              id="btn-zoom-in"
              onClick={() => {
                setIsAutoFit(false);
                setCanvasZoom((z) => Math.min(z + 10, 140));
              }}
              className="w-5 h-5 flex items-center justify-center hover:bg-white/[0.08] text-slate-400 hover:text-white rounded transition-colors cursor-pointer"
              title={isKo ? "확대" : "Zoom In"}
              aria-label={isKo ? "확대" : "Zoom In"}
            >
              <ZoomIn className="w-3 h-3" />
            </button>
            <div className="w-px h-3 bg-white/[0.08] mx-0.5" />
            <button
              type="button"
              id="btn-auto-fit"
              onClick={() => {
                setIsAutoFit(true);
                recalculateAutoFit();
                triggerToast(isKo ? "화면 맞춤(Auto Fit) 활성화" : "Fit to Screen Enabled");
              }}
              className={`px-1.5 py-0.5 flex items-center space-x-1 rounded text-[10px] transition-colors cursor-pointer whitespace-nowrap ${
                isAutoFit
                  ? "bg-blue-600/20 text-blue-300 font-medium border border-blue-500/35"
                  : "hover:bg-white/[0.08] text-slate-400 hover:text-white"
              }`}
              title={isKo ? "화면에 맞추기" : "Fit to Screen"}
              aria-label={isKo ? "화면에 맞추기" : "Fit to Screen"}
            >
              <Maximize className="w-3 h-3" />
              <span>{isKo ? "맞춤" : "Fit"}</span>
            </button>
          </div>

          <button
            type="button"
            id="btn-dock-toggle-timeline"
            onClick={() => setIsAnimationTimelineOpen((v) => !v)}
            className={`flex items-center space-x-1 px-2 py-0.5 rounded transition-colors cursor-pointer text-[11px] whitespace-nowrap ${
              isAnimationTimelineOpen
                ? "bg-blue-600/20 text-blue-300"
                : "hover:bg-white/[0.08] text-slate-400 hover:text-white"
            }`}
            title={isKo ? "애니메이션 타임라인 열기/닫기" : "Toggle Animation Timeline"}
          >
            <Sparkles className="w-3 h-3" />
            <span>{isKo ? "타임라인" : "Timeline"}</span>
          </button>
          <button
            type="button"
            onClick={onAddSlide}
            className="p-1 hover:bg-white/[0.08] rounded text-slate-300 hover:text-white transition-colors cursor-pointer"
            title={isKo ? "슬라이드 추가" : "Add Slide"}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleToggle}
            className="flex items-center space-x-1 px-2 py-0.5 rounded hover:bg-white/[0.08] text-slate-400 hover:text-white transition-colors cursor-pointer text-[11px]"
            title={isKo ? "독 펼치기" : "Expand Dock"}
          >
            <span>{isKo ? "펼치기" : "Show"}</span>
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#090b0f] border-t border-white/[0.08] px-3.5 pt-2 pb-2.5 flex flex-col shrink-0 select-none z-20 transition-all">
      {/* Top Header of Dock */}
      <div className="flex items-center justify-between pb-2">
        <div className="flex items-center space-x-2.5">
          <div className="flex items-center space-x-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[11px] font-semibold tracking-tight text-slate-200">
              {isKo ? "슬라이드 관리" : "Slide Management"}
            </span>
          </div>

          <span className="text-[11px] font-mono tabular-nums text-slate-400">
            <span className="text-slate-100 font-semibold">{activeSlideIndex + 1}</span>
            <span className="mx-0.5 text-slate-600">/</span>
            <span>{slides.length}</span>
          </span>

          <span className="text-[10px] text-slate-500 hidden sm:inline">
            {isKo ? "· 드래그하여 순서 변경" : "· Drag to reorder"}
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-1.5">
          {/* Viewport Zoom & Auto-Fit Controls */}
          <div className="flex items-center space-x-0.5 bg-[#0e1118] border border-white/[0.08] rounded-md px-1 py-0.5 text-xs text-slate-300 font-mono select-none shrink-0">
            <button
              type="button"
              id="btn-zoom-out"
              onClick={() => {
                setIsAutoFit(false);
                setCanvasZoom((z) => Math.max(z - 10, 50));
              }}
              className="w-5 h-5 flex items-center justify-center hover:bg-white/[0.08] text-slate-400 hover:text-white rounded transition-colors cursor-pointer"
              title={isKo ? "축소" : "Zoom Out"}
              aria-label={isKo ? "축소" : "Zoom Out"}
            >
              <ZoomOut className="w-3 h-3" />
            </button>

            <button
              type="button"
              id="btn-zoom-reset"
              onClick={() => {
                setIsAutoFit(false);
                setCanvasZoom(100);
              }}
              className="px-1.5 py-0.5 hover:bg-white/[0.08] rounded text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer text-center min-w-[36px] tabular-nums"
              title={isKo ? "100%로 초기화" : "Reset to 100%"}
              aria-label={isKo ? "100%로 초기화" : "Reset to 100%"}
            >
              {canvasZoom}%
            </button>

            <button
              type="button"
              id="btn-zoom-in"
              onClick={() => {
                setIsAutoFit(false);
                setCanvasZoom((z) => Math.min(z + 10, 140));
              }}
              className="w-5 h-5 flex items-center justify-center hover:bg-white/[0.08] text-slate-400 hover:text-white rounded transition-colors cursor-pointer"
              title={isKo ? "확대" : "Zoom In"}
              aria-label={isKo ? "확대" : "Zoom In"}
            >
              <ZoomIn className="w-3 h-3" />
            </button>

            <div className="w-px h-3 bg-white/[0.08] mx-0.5" />

            <button
              type="button"
              id="btn-auto-fit"
              onClick={() => {
                setIsAutoFit(true);
                recalculateAutoFit();
                triggerToast(isKo ? "화면 맞춤(Auto Fit) 활성화" : "Fit to Screen Enabled");
              }}
              className={`px-1.5 py-0.5 flex items-center space-x-1 rounded text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                isAutoFit
                  ? "bg-blue-600/20 text-blue-300 font-medium border border-blue-500/35"
                  : "hover:bg-white/[0.08] text-slate-400 hover:text-white"
              }`}
              title={isKo ? "화면에 맞추기" : "Fit to Screen"}
              aria-label={isKo ? "화면에 맞추기" : "Fit to Screen"}
            >
              <Maximize className="w-3 h-3" />
              <span className="hidden sm:inline">{isKo ? "맞춤" : "Fit"}</span>
            </button>
          </div>

          <div className="w-[1px] h-3.5 bg-white/[0.08] mx-0.5" />

          <button
            type="button"
            id="btn-dock-toggle-timeline"
            onClick={() => setIsAnimationTimelineOpen((v) => !v)}
            className={`px-2 py-1 rounded-md border text-[11px] font-medium flex items-center space-x-1 transition-colors cursor-pointer whitespace-nowrap ${
              isAnimationTimelineOpen
                ? "bg-blue-600/20 border-blue-500/40 text-blue-300"
                : "bg-white/[0.03] hover:bg-white/[0.08] border-white/[0.08] text-slate-300 hover:text-white"
            }`}
            title={isKo ? "애니메이션 타임라인 열기/닫기" : "Toggle Animation Timeline"}
          >
            <Sparkles className="w-3 h-3" />
            <span>{isKo ? "타임라인" : "Timeline"}</span>
          </button>

          <button
            type="button"
            onClick={onAddSlide}
            className="px-2.5 py-1 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-slate-200 hover:text-white rounded-md transition-colors text-xs font-medium flex items-center space-x-1 cursor-pointer active:scale-95 whitespace-nowrap"
            title={isKo ? "슬라이드 추가" : "Add Slide"}
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="text-[11px] hidden xs:inline">{isKo ? "슬라이드 추가" : "Add Slide"}</span>
          </button>

          <button
            type="button"
            onClick={() => onDuplicateSlide(activeSlideIndex)}
            className="p-1.5 bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 hover:text-white rounded-md transition-colors flex items-center justify-center cursor-pointer active:scale-95"
            title={isKo ? "현재 슬라이드 복제" : "Duplicate Active Slide"}
          >
            <Copy className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (slides.length > 1) {
                onDeleteSlide(activeSlideIndex);
              }
            }}
            disabled={slides.length <= 1}
            className={`p-1.5 rounded-md transition-colors flex items-center justify-center border active:scale-95 ${
              slides.length > 1
                ? "bg-white/[0.03] hover:bg-rose-500/15 border-white/[0.08] hover:border-rose-500/35 text-slate-400 hover:text-rose-300 cursor-pointer"
                : "bg-white/[0.02] border-white/[0.05] text-slate-600 cursor-not-allowed opacity-40"
            }`}
            title={isKo ? "현재 슬라이드 삭제" : "Delete Active Slide"}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <div className="w-[1px] h-3.5 bg-white/[0.08] mx-0.5" />

          <button
            type="button"
            onClick={handleToggle}
            className="p-1 hover:bg-white/[0.08] text-slate-400 hover:text-slate-200 rounded-md transition-colors cursor-pointer"
            title={isKo ? "독 접기" : "Collapse Dock"}
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Horizontal Carousel Track */}
      <div className="overflow-x-auto custom-scrollbar pb-1">
        <motion.div layout className="flex items-center space-x-2.5 min-w-max py-0.5 px-0.5">
          <AnimatePresence initial={false} mode="popLayout">
            {slides.map((s, idx) => {
              const isActive = idx === activeSlideIndex;
              const isDragOver = dragOverIdx === idx;
              const isBeingDragged = draggedIdx === idx;
              const displayTitle = isKo
                ? (s.titleKo || s.titleId || `슬라이드 ${idx + 1}`)
                : language === "ja"
                ? (s.titleJa || getJapaneseFallbackText(s.titleKo || s.titleId) || `スライド ${idx + 1}`)
                : (s.titleId || s.titleKo || `Slide ${idx + 1}`);

              return (
                <motion.div
                  key={s.id || `dock-slide-${idx}`}
                  layout
                  initial={{ opacity: 0, scale: 0.9, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85, y: 10 }}
                  transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  ref={isActive ? activeThumbRef : null}
                  draggable={true}
                  onDragStart={(e) => {
                    setDraggedIdx(idx);
                    e.dataTransfer.setData("text/plain", idx.toString());
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverIdx !== idx) setDragOverIdx(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIdx === idx) setDragOverIdx(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverIdx(null);
                    setDraggedIdx(null);
                    const sourceIndexStr = e.dataTransfer.getData("text/plain");
                    if (sourceIndexStr) {
                      const sourceIndex = parseInt(sourceIndexStr, 10);
                      if (sourceIndex !== idx && onMoveSlide) {
                        onMoveSlide(sourceIndex, idx);
                      }
                    }
                  }}
                  onDragEnd={() => {
                    setDraggedIdx(null);
                    setDragOverIdx(null);
                  }}
                  onClick={() => onSelectSlide(idx)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const menuW = 216;
                    const menuH = 176;
                    const clampedX = Math.min(e.clientX, window.innerWidth - menuW - 12);
                    const clampedY = Math.max(12, Math.min(e.clientY - menuH, window.innerHeight - menuH - 12));
                    setContextMenu({ slideIndex: idx, x: clampedX, y: clampedY });
                  }}
                  className={`group relative w-36 h-[5.25rem] rounded-lg border transition-all duration-150 cursor-grab active:cursor-grabbing flex flex-col justify-between p-2 shrink-0 ${
                    isBeingDragged ? "opacity-30 border-dashed border-white/20" : ""
                  } ${
                    isDragOver && !isBeingDragged
                      ? "border-blue-500 bg-blue-600/15 scale-[1.03] shadow-md ring-1 ring-blue-500"
                      : isActive
                      ? "bg-[#121620] border-blue-500 text-white shadow-md ring-1 ring-blue-500/50"
                      : "bg-[#0e1118] border-white/[0.08] hover:border-white/20 hover:bg-[#121620] text-slate-300"
                  }`}
                >
                  {/* Card Top Row: Number, Layout Wireframe, Quick Actions */}
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center space-x-1.5">
                      <span
                        className={`text-[10px] font-mono font-bold tabular-nums w-4 h-4 rounded-sm flex items-center justify-center shrink-0 ${
                          isActive ? "bg-blue-600 text-white" : "bg-white/[0.08] text-slate-400"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="opacity-80 scale-90 origin-left">
                        {renderLayoutMiniWireframe(s.layout, false)}
                      </div>
                    </div>

                    {/* Quick Card Actions on Hover */}
                    <div
                      className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setSaveTemplateTargetIndex(idx)}
                        className="p-1 rounded hover:bg-blue-500/20 text-slate-400 hover:text-blue-300 transition cursor-pointer"
                        title={isKo ? "슬라이드를 템플릿으로 저장" : "Save Slide as Template"}
                        aria-label={isKo ? "슬라이드를 템플릿으로 저장" : "Save Slide as Template"}
                      >
                        <BookmarkPlus className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateSlide(idx)}
                        className="p-1 rounded hover:bg-white/15 text-slate-400 hover:text-white transition cursor-pointer"
                        title={isKo ? "복제" : "Duplicate"}
                      >
                        <Copy className="w-2.5 h-2.5" />
                      </button>
                      {slides.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteSlide(idx)}
                          className="p-1 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-300 transition cursor-pointer"
                          title={isKo ? "삭제" : "Delete"}
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                      <div className="text-slate-500 p-0.5">
                        <GripVertical className="w-2.5 h-2.5" />
                      </div>
                    </div>
                  </div>

                  {/* Card Bottom Row: Title */}
                  <div className="w-full pt-1">
                    <div
                      className={`text-[11px] font-medium truncate leading-tight ${
                        isActive ? "text-blue-200" : "text-slate-300"
                      }`}
                      title={displayTitle}
                    >
                      {displayTitle}
                    </div>
                  </div>

                  {/* Active highlight bar indicator */}
                  {isActive && (
                    <div className="absolute -bottom-px left-3 right-3 h-0.5 bg-blue-500 rounded-sm" />
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* Add Slide End-Card */}
          <button
            type="button"
            onClick={onAddSlide}
            className="w-20 h-[5.25rem] rounded-lg border border-dashed border-white/15 hover:border-blue-400/60 bg-white/[0.02] hover:bg-blue-500/10 flex flex-col items-center justify-center text-slate-400 hover:text-blue-300 transition-all cursor-pointer group shrink-0 active:scale-95 space-y-1"
            title={isKo ? "새 슬라이드 추가" : "Add New Slide"}
          >
            <div className="w-6 h-6 rounded-md bg-white/[0.06] group-hover:bg-blue-500/20 flex items-center justify-center transition-colors">
              <Plus className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-300" />
            </div>
            <span className="text-[10px] font-medium text-slate-400 group-hover:text-blue-300">
              {isKo ? "추가" : "Add"}
            </span>
          </button>
        </motion.div>
      </div>

      {/* Slide Thumbnail Context Menu */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          role="menu"
          className="fixed z-50 w-54 bg-[#121620] border border-white/[0.1] rounded-xl shadow-2xl py-1.5 text-xs text-slate-200 font-sans animate-fadeIn"
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
        >
          <div className="px-3 py-1 text-[10px] font-mono tabular-nums text-slate-400 border-b border-white/[0.06] mb-1">
            {isKo ? `슬라이드 #${contextMenu.slideIndex + 1}` : `Slide #${contextMenu.slideIndex + 1}`}
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const target = contextMenu.slideIndex;
              setContextMenu(null);
              setSaveTemplateTargetIndex(target);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-200 flex items-center gap-2 cursor-pointer font-medium text-blue-300"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>{isKo ? "슬라이드를 템플릿으로 저장" : "Save Slide as Template"}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const target = contextMenu.slideIndex;
              setContextMenu(null);
              onDuplicateSlide(target);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-white/[0.08] hover:text-white flex items-center gap-2 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-slate-400" />
            <span>{isKo ? "슬라이드 복제" : "Duplicate Slide"}</span>
          </button>
          {onMoveSlide && (
            <>
              <button
                type="button"
                role="menuitem"
                disabled={contextMenu.slideIndex <= 0}
                onClick={() => {
                  const target = contextMenu.slideIndex;
                  setContextMenu(null);
                  onMoveSlide(target, target - 1);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.08] hover:text-white disabled:opacity-35 flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
                <span>{isKo ? "왼쪽으로 이동" : "Move Earlier"}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={contextMenu.slideIndex >= slides.length - 1}
                onClick={() => {
                  const target = contextMenu.slideIndex;
                  setContextMenu(null);
                  onMoveSlide(target, target + 1);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.08] hover:text-white disabled:opacity-35 flex items-center gap-2 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                <span>{isKo ? "오른쪽으로 이동" : "Move Later"}</span>
              </button>
            </>
          )}
          {slides.length > 1 && (
            <>
              <div className="my-1 border-t border-white/[0.08]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const target = contextMenu.slideIndex;
                  setContextMenu(null);
                  onDeleteSlide(target);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-rose-500/20 text-rose-300 flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isKo ? "슬라이드 삭제" : "Delete Slide"}</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
