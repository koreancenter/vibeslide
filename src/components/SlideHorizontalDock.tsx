import React, { useState, useRef, useEffect, useCallback } from "react";
import { SlideData } from "../types";
import {
  Plus,
  Trash2,
  Copy,
  GripVertical,
  ChevronDown,
  ChevronUp,
  BookmarkPlus,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  ZoomOut,
  ZoomIn,
  Maximize,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { renderLayoutMiniWireframe } from "./editor/wireframeHelpers";
import { getJapaneseFallbackText } from "../utils/translationDictionary";
import { useSlideContext } from "../context/SlideContext";
import { IconButton } from "./ui/Button";
import { Tooltip } from "./ui/Tooltip";
import {
  PopoverDivider,
  PopoverMenuItem,
  PopoverSurface,
} from "./ui/PopoverSurface";
import { Z_LAYERS } from "../utils/zLayers";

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

function getOffsetLeftRelativeTo(el: HTMLElement, container: HTMLElement): number {
  let left = 0;
  let curr: HTMLElement | null = el;
  while (curr && curr !== container) {
    left += curr.offsetLeft;
    curr = curr.offsetParent as HTMLElement | null;
  }
  if (curr === container) return left;
  const elRect = el.getBoundingClientRect();
  const contRect = container.getBoundingClientRect();
  return container.scrollLeft + (elRect.left - contRect.left);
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
  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const carouselTrackRef = useRef<HTMLDivElement | null>(null);
  const wheelAccumRef = useRef<number>(0);
  const lastWheelNavRef = useRef<number>(0);
  const lastWheelEventRef = useRef<number>(0);
  const scrollAnimRef = useRef<{ rafId: number | null; targetLeft: number }>({
    rafId: null,
    targetLeft: 0,
  });
  const wasCollapsedRef = useRef<boolean>(false);
  const currentIdxRef = useRef<number>(activeSlideIndex);
  const slidesLenRef = useRef<number>(slides.length);
  const onSelectSlideRef = useRef(onSelectSlide);
  const contextMenuOpenRef = useRef<boolean>(Boolean(contextMenu));
  const isKo = language === "ko";

  currentIdxRef.current = activeSlideIndex;
  slidesLenRef.current = slides.length;
  onSelectSlideRef.current = onSelectSlide;
  contextMenuOpenRef.current = Boolean(contextMenu);

  const stopScrollAnimation = useCallback(() => {
    if (scrollAnimRef.current.rafId !== null) {
      cancelAnimationFrame(scrollAnimRef.current.rafId);
      scrollAnimRef.current.rafId = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopScrollAnimation();
    };
  }, [stopScrollAnimation]);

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

  // Smoothly keep active card visible using deterministic container coordinates
  useEffect(() => {
    if (isCollapsed) {
      wasCollapsedRef.current = true;
      stopScrollAnimation();
      return;
    }

    const track = carouselTrackRef.current;
    if (!track) return;

    const justExpanded = wasCollapsedRef.current;
    wasCollapsedRef.current = false;

    const card = track.querySelector<HTMLElement>(
      `[data-slide-thumb-index="${activeSlideIndex}"]`
    );
    if (!card) return;

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    if (maxScroll <= 0) return;

    const cardLeft = getOffsetLeftRelativeTo(card, track);
    const cardRight = cardLeft + card.offsetWidth;
    const edgeMargin = 16;

    const referenceLeft =
      scrollAnimRef.current.rafId !== null
        ? scrollAnimRef.current.targetLeft
        : track.scrollLeft;

    let nextTarget: number | null = null;
    if (cardLeft < referenceLeft + edgeMargin) {
      nextTarget = Math.max(0, cardLeft - edgeMargin);
    } else if (cardRight > referenceLeft + track.clientWidth - edgeMargin) {
      nextTarget = Math.min(maxScroll, cardRight - track.clientWidth + edgeMargin);
    }

    if (nextTarget === null) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (justExpanded || prefersReducedMotion) {
      stopScrollAnimation();
      track.scrollTo({ left: nextTarget, behavior: "instant" });
      return;
    }

    scrollAnimRef.current.targetLeft = nextTarget;

    if (scrollAnimRef.current.rafId === null) {
      let lastTime = performance.now();
      const step = (now: number) => {
        const el = carouselTrackRef.current;
        if (!el) {
          scrollAnimRef.current.rafId = null;
          return;
        }
        const dt = Math.min(48, Math.max(8, now - lastTime));
        lastTime = now;
        const target = Math.max(
          0,
          Math.min(el.scrollWidth - el.clientWidth, scrollAnimRef.current.targetLeft)
        );
        const diff = target - el.scrollLeft;
        if (Math.abs(diff) <= 0.75) {
          el.scrollTo({ left: target, behavior: "instant" });
          scrollAnimRef.current.rafId = null;
          return;
        }
        const alpha = 1 - Math.exp(-dt / 55);
        el.scrollTo({ left: el.scrollLeft + diff * alpha, behavior: "instant" });
        scrollAnimRef.current.rafId = requestAnimationFrame(step);
      };
      scrollAnimRef.current.rafId = requestAnimationFrame(step);
    }
  }, [activeSlideIndex, isCollapsed, slides.length, stopScrollAnimation]);

  // Mouse wheel navigation across slides (with Shift+wheel reserved for horizontal track scrolling)
  useEffect(() => {
    const dockEl = dockRef.current;
    if (!dockEl) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      if (slidesLenRef.current <= 1) return;

      if (contextMenuOpenRef.current) {
        setContextMenu(null);
      }

      const modeScale = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 120 : 1;
      const rawAxisDelta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const delta = rawAxisDelta * modeScale;

      if (delta === 0) return;

      e.preventDefault();
      e.stopPropagation();

      if (e.shiftKey && carouselTrackRef.current) {
        stopScrollAnimation();
        carouselTrackRef.current.scrollLeft += delta;
        return;
      }

      const now = performance.now();
      if (now - lastWheelEventRef.current > 180) {
        wheelAccumRef.current = 0;
      }
      lastWheelEventRef.current = now;

      const STEP_THRESHOLD = 36;
      const STEP_COOLDOWN_MS = 85;

      if (now - lastWheelNavRef.current < STEP_COOLDOWN_MS) {
        wheelAccumRef.current = 0;
        return;
      }

      if (
        wheelAccumRef.current !== 0 &&
        Math.sign(delta) !== Math.sign(wheelAccumRef.current)
      ) {
        wheelAccumRef.current = 0;
      }

      wheelAccumRef.current += delta;

      if (Math.abs(wheelAccumRef.current) >= STEP_THRESHOLD) {
        const direction = wheelAccumRef.current > 0 ? 1 : -1;
        const nextIndex = Math.max(
          0,
          Math.min(slidesLenRef.current - 1, currentIdxRef.current + direction)
        );
        lastWheelNavRef.current = now;
        wheelAccumRef.current = 0;

        if (nextIndex !== currentIdxRef.current) {
          currentIdxRef.current = nextIndex;
          onSelectSlideRef.current(nextIndex);
        }
      }
    };

    dockEl.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      dockEl.removeEventListener("wheel", handleWheel);
    };
  }, [isCollapsed, stopScrollAnimation]);

  const handleToggle = () => {
    const nextState = !isCollapsed;
    setIsCollapsed(nextState);
    if (onToggleCollapse) onToggleCollapse(nextState);
  };

  const renderZoomAndUtilityControls = (compactMode: boolean) => (
    <div className="flex items-center gap-1 shrink-0">
      {/* Unboxed Zoom & Fit Controls */}
      <div className="hidden sm:flex items-center gap-0.5 text-[11px] text-[var(--text-secondary)] font-mono select-none shrink-0">
        <IconButton
          type="button"
          id="btn-zoom-out"
          size="sm"
          onClick={() => {
            setIsAutoFit(false);
            setCanvasZoom((z) => Math.max(z - 10, 50));
          }}
          tooltip={isKo ? "축소" : "Zoom Out"}
          shortcut="⌘-"
          aria-label={isKo ? "축소" : "Zoom Out"}
        >
          <ZoomOut className="w-3.5 h-3.5" strokeWidth={1.5} />
        </IconButton>

        <Tooltip label={isKo ? "100%로 초기화" : "Reset Zoom"} shortcut="⌘0">
          <button
            type="button"
            id="btn-zoom-reset"
            onClick={() => {
              setIsAutoFit(false);
              setCanvasZoom(100);
            }}
            className="h-7 px-1.5 hover:bg-[var(--hover-surface)] rounded-lg text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer text-center min-w-[40px] tabular-nums"
            aria-label={isKo ? "100%로 초기화" : "Reset to 100%"}
          >
            {canvasZoom}%
          </button>
        </Tooltip>

        <IconButton
          type="button"
          id="btn-zoom-in"
          size="sm"
          onClick={() => {
            setIsAutoFit(false);
            setCanvasZoom((z) => Math.min(z + 10, 140));
          }}
          tooltip={isKo ? "확대" : "Zoom In"}
          shortcut="⌘+"
          aria-label={isKo ? "확대" : "Zoom In"}
        >
          <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.5} />
        </IconButton>

        <IconButton
          type="button"
          id="btn-auto-fit"
          size="sm"
          active={isAutoFit}
          onClick={() => {
            setIsAutoFit(true);
            recalculateAutoFit();
            triggerToast(isKo ? "화면 맞춤(Auto Fit) 활성화" : "Fit to Screen Enabled");
          }}
          tooltip={isKo ? "화면에 맞추기" : "Fit to Screen"}
          aria-label={isKo ? "화면에 맞추기" : "Fit to Screen"}
        >
          <Maximize className="w-3.5 h-3.5" strokeWidth={1.5} />
        </IconButton>
      </div>

      <div className="hidden sm:block w-px h-3.5 bg-[var(--border-hairline)] mx-0.5" />

      <IconButton
        type="button"
        id="btn-dock-toggle-timeline"
        size="sm"
        active={isAnimationTimelineOpen}
        onClick={() => setIsAnimationTimelineOpen((v) => !v)}
        tooltip={isKo ? "애니메이션 타임라인" : "Animation Timeline"}
        aria-label={isKo ? "애니메이션 타임라인 열기/닫기" : "Toggle Animation Timeline"}
      >
        <Sparkles className="w-3.5 h-3.5" strokeWidth={1.5} />
      </IconButton>

      <IconButton
        type="button"
        size="sm"
        onClick={onAddSlide}
        tooltip={isKo ? "새 슬라이드 추가" : "Add Slide"}
        shortcut="⌘N"
        aria-label={isKo ? "새 슬라이드 추가" : "Add Slide"}
      >
        <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
      </IconButton>

      {!compactMode && (
        <>
          <IconButton
            type="button"
            size="sm"
            onClick={() => onDuplicateSlide(activeSlideIndex)}
            tooltip={isKo ? "현재 슬라이드 복제" : "Duplicate Slide"}
            shortcut="⌘D"
            aria-label={isKo ? "현재 슬라이드 복제" : "Duplicate Active Slide"}
          >
            <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
          </IconButton>

          <IconButton
            type="button"
            size="sm"
            variant="danger"
            onClick={() => {
              if (slides.length > 1) {
                onDeleteSlide(activeSlideIndex);
              }
            }}
            disabled={slides.length <= 1}
            tooltip={isKo ? "현재 슬라이드 삭제" : "Delete Slide"}
            aria-label={isKo ? "현재 슬라이드 삭제" : "Delete Active Slide"}
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
          </IconButton>
        </>
      )}

      <div className="w-px h-3.5 bg-[var(--border-hairline)] mx-0.5" />

      <IconButton
        type="button"
        size="sm"
        onClick={handleToggle}
        tooltip={
          compactMode
            ? isKo
              ? "슬라이드 독 펼치기"
              : "Expand Dock"
            : isKo
            ? "슬라이드 독 접기"
            : "Collapse Dock"
        }
        aria-label={
          compactMode
            ? isKo
              ? "슬라이드 독 펼치기"
              : "Expand Dock"
            : isKo
            ? "슬라이드 독 접기"
            : "Collapse Dock"
        }
      >
        {compactMode ? (
          <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} />
        ) : (
          <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
        )}
      </IconButton>
    </div>
  );

  if (isCollapsed) {
    return (
      <div
        ref={dockRef}
        className={`h-9 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] px-4 flex items-center justify-between text-xs text-[var(--text-muted)] shrink-0 select-none ${Z_LAYERS.dock} transition-colors duration-150`}
      >
        <button
          type="button"
          onClick={handleToggle}
          className="flex items-baseline gap-2 text-[var(--text-primary)] hover:opacity-80 transition-opacity cursor-pointer"
        >
          <span className="font-sans font-semibold text-xs">
            {isKo ? "슬라이드" : "Slides"}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
            {String(activeSlideIndex + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          </span>
        </button>

        {renderZoomAndUtilityControls(true)}
      </div>
    );
  }

  return (
    <div
      ref={dockRef}
      className={`bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] px-4 pt-1.5 pb-2.5 flex flex-col shrink-0 select-none ${Z_LAYERS.dock} transition-colors duration-150`}
    >
      {/* Minimal Single-Row Header */}
      <div className="flex items-center justify-between pb-1.5">
        <div className="flex items-baseline gap-2.5">
          <span className="font-sans font-semibold text-xs text-[var(--text-primary)]">
            {isKo ? "슬라이드" : "Slides"}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
            <span className="text-[var(--text-primary)] font-semibold">
              {String(activeSlideIndex + 1).padStart(2, "0")}
            </span>
            <span className="mx-1 opacity-50">/</span>
            <span>{String(slides.length).padStart(2, "0")}</span>
          </span>
        </div>

        {renderZoomAndUtilityControls(false)}
      </div>

      {/* Horizontal Editorial Filmstrip */}
      <div
        ref={carouselTrackRef}
        onPointerDown={stopScrollAnimation}
        onTouchStart={stopScrollAnimation}
        className="relative overflow-x-auto custom-scrollbar scroll-behavior-auto pb-0.5"
      >
        <div className="flex items-center space-x-2 min-w-max py-0.5">
          <AnimatePresence initial={false}>
            {(() => {
              const seenIds = new Map<string, number>();
              return slides.map((s, idx) => {
                const isActive = idx === activeSlideIndex;
                const isDragOver = dragOverIdx === idx;
                const isBeingDragged = draggedIdx === idx;
                const baseKey = s.id ? String(s.id) : `dock-slide-${idx}`;
                const seenCount = seenIds.get(baseKey) ?? 0;
                seenIds.set(baseKey, seenCount + 1);
                const cardKey = seenCount === 0 ? baseKey : `${baseKey}__${seenCount}`;
                const displayTitle = isKo
                  ? (s.titleKo || s.titleId || `슬라이드 ${idx + 1}`)
                  : language === "ja"
                  ? (s.titleJa || getJapaneseFallbackText(s.titleKo || s.titleId) || `スライド ${idx + 1}`)
                  : (s.titleId || s.titleKo || `Slide ${idx + 1}`);

                return (
                  <motion.div
                    key={cardKey}
                    data-slide-thumb-index={idx}
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ duration: 0.15 }}
                    draggable={true}
                    onDragStart={(e) => {
                      setDraggedIdx(idx);
                      e.dataTransfer.setData("text/plain", idx.toString());
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (dragOverIdx !== idx) setDragOverIdx(idx);
                    }}
                    onDragLeave={(e) => {
                      if (
                        dragOverIdx === idx &&
                        !e.currentTarget.contains(e.relatedTarget as Node)
                      ) {
                        setDragOverIdx(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const fallbackSource = draggedIdx;
                      setDragOverIdx(null);
                      setDraggedIdx(null);
                      const sourceIndexStr = e.dataTransfer.getData("text/plain");
                      const sourceIndex = sourceIndexStr
                        ? parseInt(sourceIndexStr, 10)
                        : fallbackSource ?? -1;
                      if (
                        !Number.isNaN(sourceIndex) &&
                        sourceIndex >= 0 &&
                        sourceIndex < slides.length &&
                        sourceIndex !== idx &&
                        onMoveSlide
                      ) {
                        onMoveSlide(sourceIndex, idx);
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
                    className={`group relative w-36 h-[4.5rem] rounded-lg border transition-colors duration-150 cursor-grab active:cursor-grabbing flex flex-col justify-between p-2 shrink-0 ${
                      isBeingDragged ? "opacity-30 border-dashed border-[var(--border-strong)]" : ""
                    } ${
                      isDragOver && !isBeingDragged
                        ? "border-[var(--accent-ink)] bg-[var(--accent-tint)]"
                        : isActive
                        ? "bg-[var(--bg-canvas)] border-[var(--accent-ink)] text-[var(--text-primary)]"
                        : "bg-[var(--bg-canvas)]/60 border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {/* Card Top Row: Unboxed Editorial Index, Wireframe, Hover Actions */}
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-mono tabular-nums leading-none ${
                            isActive ? "text-[var(--accent-ink)] font-semibold" : "text-[var(--text-muted)]"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="opacity-70 scale-90 origin-left">
                          {renderLayoutMiniWireframe(s.layout, false)}
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setSaveTemplateTargetIndex(idx)}
                          className="p-0.5 rounded hover:bg-[var(--hover-surface)] text-[var(--text-muted)] hover:text-[var(--accent-ink)] transition cursor-pointer"
                          title={isKo ? "슬라이드를 템플릿으로 저장" : "Save Slide as Template"}
                          aria-label={isKo ? "슬라이드를 템플릿으로 저장" : "Save Slide as Template"}
                        >
                          <BookmarkPlus className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateSlide(idx)}
                          className="p-0.5 rounded hover:bg-[var(--hover-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                          title={isKo ? "복제" : "Duplicate"}
                        >
                          <Copy className="w-2.5 h-2.5" />
                        </button>
                        {slides.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteSlide(idx)}
                            className="p-0.5 rounded hover:bg-rose-500/10 text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-400 transition cursor-pointer"
                            title={isKo ? "삭제" : "Delete"}
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        )}
                        <div className="text-[var(--text-muted)] p-0.5 opacity-60">
                          <GripVertical className="w-2.5 h-2.5" />
                        </div>
                      </div>
                    </div>

                    {/* Card Bottom Row: Clean Title */}
                    <div className="w-full">
                      <div
                        className={`text-[11px] truncate leading-tight ${
                          isActive ? "font-semibold text-[var(--text-primary)]" : "font-medium text-[var(--text-secondary)]"
                        }`}
                        title={displayTitle}
                      >
                        {displayTitle}
                      </div>
                    </div>

                    {/* Subtle Active Bottom Accent Bar */}
                    {isActive && (
                      <div className="absolute bottom-0 left-2.5 right-2.5 h-[2px] bg-[var(--accent-solid)] rounded-t-sm" />
                    )}
                  </motion.div>
                );
              });
            })()}
          </AnimatePresence>

          {/* Minimal Add Slide End-Card */}
          <button
            type="button"
            onClick={onAddSlide}
            className="w-16 h-[4.5rem] rounded-lg border border-dashed border-[var(--border-strong)] hover:border-[var(--accent-ink)] bg-transparent hover:bg-[var(--hover-surface)] flex flex-col items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-ink)] transition-colors cursor-pointer shrink-0 gap-1"
            title={isKo ? "새 슬라이드 추가" : "Add New Slide"}
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="text-[10px] font-medium">
              {isKo ? "추가" : "Add"}
            </span>
          </button>
        </div>
      </div>

      {/* Slide Thumbnail Context Menu */}
      {contextMenu && (
        <PopoverSurface
          ref={contextMenuRef}
          role="menu"
          className="fixed w-54"
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
        >
          <div className="px-3.5 py-1 text-[10px] font-mono tabular-nums text-[var(--text-muted)] border-b border-[var(--border-hairline)] mb-1">
            {isKo ? `슬라이드 #${contextMenu.slideIndex + 1}` : `Slide #${contextMenu.slideIndex + 1}`}
          </div>
          <PopoverMenuItem
            role="menuitem"
            tone="accent"
            onClick={() => {
              const target = contextMenu.slideIndex;
              setContextMenu(null);
              setSaveTemplateTargetIndex(target);
            }}
            icon={<BookmarkPlus className="w-3.5 h-3.5" />}
          >
            {isKo ? "슬라이드를 템플릿으로 저장" : "Save Slide as Template"}
          </PopoverMenuItem>
          <PopoverMenuItem
            role="menuitem"
            onClick={() => {
              const target = contextMenu.slideIndex;
              setContextMenu(null);
              onDuplicateSlide(target);
            }}
            icon={<Copy className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
          >
            {isKo ? "슬라이드 복제" : "Duplicate Slide"}
          </PopoverMenuItem>
          {onMoveSlide && (
            <>
              <PopoverMenuItem
                role="menuitem"
                disabled={contextMenu.slideIndex <= 0}
                onClick={() => {
                  const target = contextMenu.slideIndex;
                  setContextMenu(null);
                  onMoveSlide(target, target - 1);
                }}
                icon={<ArrowLeft className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
              >
                {isKo ? "왼쪽으로 이동" : "Move Earlier"}
              </PopoverMenuItem>
              <PopoverMenuItem
                role="menuitem"
                disabled={contextMenu.slideIndex >= slides.length - 1}
                onClick={() => {
                  const target = contextMenu.slideIndex;
                  setContextMenu(null);
                  onMoveSlide(target, target + 1);
                }}
                icon={<ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
              >
                {isKo ? "오른쪽으로 이동" : "Move Later"}
              </PopoverMenuItem>
            </>
          )}
          {slides.length > 1 && (
            <>
              <PopoverDivider className="my-1" />
              <PopoverMenuItem
                role="menuitem"
                tone="danger"
                onClick={() => {
                  const target = contextMenu.slideIndex;
                  setContextMenu(null);
                  onDeleteSlide(target);
                }}
                icon={<Trash2 className="w-3.5 h-3.5" />}
              >
                {isKo ? "슬라이드 삭제" : "Delete Slide"}
              </PopoverMenuItem>
            </>
          )}
        </PopoverSurface>
      )}
    </div>
  );
};
