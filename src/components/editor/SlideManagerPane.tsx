import React, { useEffect, useRef, useState } from "react";
import { SlideData } from "../../types";
import { Plus, Trash2, Copy, GripVertical, BookmarkPlus, ArrowUp, ArrowDown } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useSlideContext } from "../../context/SlideContext";
import { IconButton } from "../ui/Button";
import {
  PopoverSurface,
  PopoverMenuItem,
  PopoverSectionLabel,
  PopoverDivider,
} from "../ui/PopoverSurface";

interface SlideManagerPaneProps {
  slides: SlideData[];
  activeSlideIndex: number;
  onSelectSlide: (index: number) => void;
  onAddSlide: () => void;
  onDuplicateSlide: (index: number) => void;
  onDeleteSlide: (index: number) => void;
  onMoveSlide?: (fromIndex: number, toIndex: number) => void;
}

export const SlideManagerPane: React.FC<SlideManagerPaneProps> = ({
  slides,
  activeSlideIndex,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlide,
}) => {
  const { setSaveTemplateTargetIndex, language } = useSlideContext();
  const isKo = language === "ko";
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    slideIndex: number;
    x: number;
    y: number;
  } | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);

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

  return (
    <div className="flex-1 flex flex-col p-3.5 overflow-hidden bg-[var(--bg-canvas)] space-y-3 select-none">
      <div className="flex items-center justify-between pb-1">
        <span className="text-xs text-[var(--text-secondary)] font-semibold tabular-nums">
          {isKo ? `슬라이드 (${slides.length})` : `Slides (${slides.length})`}
        </span>
        <div className="flex items-center space-x-1.5">
          <IconButton
            type="button"
            variant="accent"
            size="sm"
            onClick={onAddSlide}
            tooltip={isKo ? "슬라이드 추가" : "Add Slide"}
            shortcut="⌘N"
            aria-label={isKo ? "슬라이드 추가" : "Add Slide"}
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
          </IconButton>
          <IconButton
            type="button"
            variant="danger"
            size="sm"
            onClick={() => {
              if (slides.length > 1) {
                onDeleteSlide(activeSlideIndex);
              }
            }}
            disabled={slides.length <= 1}
            tooltip={isKo ? "선택된 슬라이드 삭제" : "Delete Selected Slide"}
            aria-label={isKo ? "선택된 슬라이드 삭제" : "Delete Selected Slide"}
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
          </IconButton>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
        <motion.div layout className="space-y-2">
          <AnimatePresence initial={false} mode="popLayout">
            {slides.map((s, idx) => {
              const isActive = idx === activeSlideIndex;
              const isDragOver = dragOverIdx === idx;
              const isBeingDragged = draggedIdx === idx;

              return (
                <motion.div
                  key={s.id || `idx-${idx}`}
                  layout
                  initial={{ opacity: 0, y: 15, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9, x: -30 }}
                  transition={{ type: "spring", stiffness: 500, damping: 38 }}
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
                  onContextMenu={(e) => {
                    e.preventDefault();
                    const clampedX = Math.min(e.clientX, window.innerWidth - 220);
                    const clampedY = Math.min(e.clientY, window.innerHeight - 200);
                    setContextMenu({ slideIndex: idx, x: clampedX, y: clampedY });
                  }}
                  onClick={() => onSelectSlide(idx)}
                  className={`group flex items-center justify-between py-2.5 px-3 rounded-lg border transition-all duration-150 cursor-grab active:cursor-grabbing select-none relative ${
                    isBeingDragged ? "opacity-30 border-dashed border-[var(--border-strong)]" : ""
                  } ${
                    isDragOver && !isBeingDragged
                      ? "border-[var(--accent-solid)] bg-[var(--accent-tint)] scale-[1.01] shadow-sm"
                      : isActive
                      ? "bg-[var(--accent-tint)] border-[var(--accent-solid)]/80 text-[var(--text-primary)] shadow-sm ring-1 ring-[var(--accent-solid)]/25"
                      : "bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-secondary)]"
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                    {/* Slide Number */}
                    <span className={`text-[10px] font-mono font-bold w-5 h-5 rounded flex items-center justify-center shrink-0 tabular-nums ${
                      isActive ? "bg-[var(--accent-solid)] text-white" : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                    }`}>
                      {idx + 1}
                    </span>

                    {/* Slide Title */}
                    <div className="truncate text-xs font-medium">
                      {(isKo ? s.titleKo : s.titleId) || s.titleKo || s.titleId || `Slide ${idx + 1}`}
                    </div>
                  </div>

                  {/* Drag Handle & Quick Actions Overlay on Hover */}
                  <div className="flex items-center space-x-1 shrink-0 ml-2" onClick={(e) => e.stopPropagation()}>
                    <div className="opacity-0 group-hover:opacity-100 flex items-center space-x-0.5 transition-opacity duration-150">
                      <IconButton
                        type="button"
                        size="xs"
                        onClick={() => setSaveTemplateTargetIndex(idx)}
                        tooltip={isKo ? "슬라이드를 템플릿으로 저장" : "Save as Template"}
                        aria-label={isKo ? "슬라이드를 템플릿으로 저장" : "Save Slide as Template"}
                      >
                        <BookmarkPlus className="w-3 h-3" strokeWidth={1.5} />
                      </IconButton>
                      <IconButton
                        type="button"
                        size="xs"
                        onClick={() => onDuplicateSlide(idx)}
                        tooltip={isKo ? "슬라이드 복제" : "Duplicate"}
                        aria-label={isKo ? "슬라이드 복사" : "Duplicate Slide"}
                      >
                        <Copy className="w-3 h-3" strokeWidth={1.5} />
                      </IconButton>
                    </div>

                    <div className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] cursor-grab active:cursor-grabbing p-0.5">
                      <GripVertical className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>

      <div className="mt-1 text-[11px] text-[var(--text-muted)] text-center leading-relaxed font-sans">
        {isKo ? "드래그하여 순서 변경 · 우클릭으로 템플릿 저장" : "Drag to reorder · Right-click to save template"}
      </div>

      {contextMenu && (
        <PopoverSurface
          ref={contextMenuRef}
          role="menu"
          surface="elevated"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed w-52"
        >
          <PopoverSectionLabel className="font-mono tabular-nums border-b border-[var(--border-hairline)] mb-1">
            {isKo ? `슬라이드 #${contextMenu.slideIndex + 1}` : `Slide #${contextMenu.slideIndex + 1}`}
          </PopoverSectionLabel>
          <PopoverMenuItem
            role="menuitem"
            tone="accent"
            icon={<BookmarkPlus className="w-3.5 h-3.5" />}
            onClick={() => {
              const target = contextMenu.slideIndex;
              setContextMenu(null);
              setSaveTemplateTargetIndex(target);
            }}
          >
            {isKo ? "슬라이드를 템플릿으로 저장" : "Save Slide as Template"}
          </PopoverMenuItem>
          <PopoverMenuItem
            role="menuitem"
            icon={<Copy className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
            onClick={() => {
              const target = contextMenu.slideIndex;
              setContextMenu(null);
              onDuplicateSlide(target);
            }}
          >
            {isKo ? "슬라이드 복제" : "Duplicate Slide"}
          </PopoverMenuItem>
          {onMoveSlide && (
            <>
              <PopoverMenuItem
                role="menuitem"
                disabled={contextMenu.slideIndex <= 0}
                icon={<ArrowUp className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                onClick={() => {
                  const target = contextMenu.slideIndex;
                  setContextMenu(null);
                  onMoveSlide(target, target - 1);
                }}
              >
                {isKo ? "위로 이동" : "Move Earlier"}
              </PopoverMenuItem>
              <PopoverMenuItem
                role="menuitem"
                disabled={contextMenu.slideIndex >= slides.length - 1}
                icon={<ArrowDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                onClick={() => {
                  const target = contextMenu.slideIndex;
                  setContextMenu(null);
                  onMoveSlide(target, target + 1);
                }}
              >
                {isKo ? "아래로 이동" : "Move Later"}
              </PopoverMenuItem>
            </>
          )}
          {slides.length > 1 && (
            <>
              <PopoverDivider />
              <PopoverMenuItem
                role="menuitem"
                tone="danger"
                icon={<Trash2 className="w-3.5 h-3.5" />}
                onClick={() => {
                  const target = contextMenu.slideIndex;
                  setContextMenu(null);
                  onDeleteSlide(target);
                }}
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
