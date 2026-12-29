import React, { useMemo, useState } from "react";
import {
  Copy,
  GripVertical,
  Plus,
  ScanSearch,
  Trash2,
} from "lucide-react";
import { SlideData } from "../../types";
import { useModalContext } from "../../context/ModalContext";
import { evaluateSlideHealth, formatDurationCompact } from "./slideHealth";
import { IconButton } from "../ui/Button";

interface OutlinePaneProps {
  slides: SlideData[];
  activeSlideIndex: number;
  language: string;
  onSelectSlide: (index: number) => void;
  onUpdateSlide?: (updated: SlideData, immediate?: boolean, actionDesc?: string) => void;
  onAddSlide?: () => void;
  onDuplicateSlide?: (index: number) => void;
  onDeleteSlide?: (index: number) => void;
  onMoveSlide?: (fromIndex: number, toIndex: number) => void;
  onOpenNotesTab?: () => void;
}

const LAYOUT_SHORT_LABELS: Record<string, { ko: string; en: string }> = {
  cover: { ko: "표지", en: "Cover" },
  overview: { ko: "개요", en: "Overview" },
  "cards-2": { ko: "2단 카드", en: "2 Cards" },
  "cards-3": { ko: "3단 카드", en: "3 Cards" },
  "split-info": { ko: "좌우 분할", en: "Split" },
  "key-stats": { ko: "핵심 수치", en: "KPI" },
  "full-image": { ko: "풀 이미지", en: "Full Img" },
  "process-3": { ko: "프로세스", en: "Process" },
  "action-items": { ko: "실행 과제", en: "Actions" },
  "comparison-table": { ko: "비교표", en: "Compare" },
  "feature-matrix": { ko: "매트릭스", en: "Matrix" },
  "schedule-table": { ko: "일정표", en: "Schedule" },
  "delegation-table": { ko: "명단표", en: "Table" },
  "chart-bar": { ko: "막대 차트", en: "Bar" },
  "chart-line": { ko: "꺾은선", en: "Line" },
  "chart-donut": { ko: "도넛 차트", en: "Donut" },
  "chart-waterfall": { ko: "폭포수", en: "Waterfall" },
  general: { ko: "일반", en: "General" },
};

export const OutlinePane: React.FC<OutlinePaneProps> = ({
  slides,
  activeSlideIndex,
  language,
  onSelectSlide,
  onUpdateSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlide,
  onOpenNotesTab,
}) => {
  const modalCtx = useModalContext();
  const isKo = language === "ko";
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingDraft, setEditingDraft] = useState<string>("");

  const healthList = useMemo(
    () => slides.map((slide, idx) => evaluateSlideHealth(slide, idx, isKo)),
    [slides, isKo]
  );

  const totalSeconds = useMemo(
    () => healthList.reduce((acc, item) => acc + item.estSeconds, 0),
    [healthList]
  );

  const warningCount = useMemo(
    () => healthList.filter((h) => h.level !== "ok").length,
    [healthList]
  );

  const notesReadyCount = useMemo(
    () => healthList.filter((h) => h.hasNotes).length,
    [healthList]
  );

  const commitInlineTitle = (idx: number) => {
    const trimmed = editingDraft.trim();
    const target = slides[idx];
    setEditingIndex(null);
    if (!trimmed || !target || !onUpdateSlide) return;
    const current = isKo ? target.titleKo : target.titleId;
    if (trimmed === current) return;
    onSelectSlide(idx);
    onUpdateSlide(
      {
        ...target,
        ...(isKo ? { titleKo: trimmed } : { titleId: trimmed }),
      },
      true,
      isKo ? `제목 수정 (슬라이드 ${idx + 1})` : `Rename slide ${idx + 1}`
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[var(--bg-surface)]">
      {/* Compact Storyboard Meta Strip */}
      <div className="px-3.5 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] shrink-0">
        <div className="flex items-center gap-3 min-w-0 tnum">
          <span className="whitespace-nowrap">
            {isKo ? `총 ${formatDurationCompact(totalSeconds, true)}` : `Est. ${formatDurationCompact(totalSeconds, false)}`}
          </span>
          <span className="text-[var(--border-strong)]" aria-hidden="true">|</span>
          <button
            type="button"
            onClick={onOpenNotesTab}
            className="whitespace-nowrap hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            title={isKo ? "발표 노트 탭으로 이동" : "Open Speaker Notes"}
          >
            {isKo ? `노트 ${notesReadyCount}/${slides.length}` : `Notes ${notesReadyCount}/${slides.length}`}
          </button>
        </div>

        {onAddSlide && (
          <button
            type="button"
            onClick={onAddSlide}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3 h-3" strokeWidth={1.5} />
            <span>{isKo ? "추가" : "Add"}</span>
          </button>
        )}
      </div>

      {/* Scrollable Slide Outline List */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar divide-y divide-[var(--border-hairline)]">
        {slides.map((slide, idx) => {
          const isActive = idx === activeSlideIndex;
          const isDragging = dragIndex === idx;
          const isDropTarget = dropTargetIndex === idx && dragIndex !== null && dragIndex !== idx;
          const health = healthList[idx];
          const title = (isKo ? slide.titleKo : slide.titleId) || slide.titleKo || slide.titleId || (isKo ? "제목 없음" : "Untitled");
          const layoutMeta = LAYOUT_SHORT_LABELS[slide.layout] || { ko: slide.layout, en: slide.layout };

          return (
            <div
              key={slide.id || idx}
              draggable={editingIndex !== idx && Boolean(onMoveSlide)}
              onDragStart={(e) => {
                setDragIndex(idx);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(idx));
              }}
              onDragOver={(e) => {
                if (dragIndex === null || !onMoveSlide) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                setDropTargetIndex(idx);
              }}
              onDragLeave={() => {
                if (dropTargetIndex === idx) setDropTargetIndex(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const from = dragIndex ?? Number(e.dataTransfer.getData("text/plain"));
                if (onMoveSlide && Number.isFinite(from) && from !== idx) {
                  onMoveSlide(from, idx);
                }
                setDragIndex(null);
                setDropTargetIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setDropTargetIndex(null);
              }}
              onClick={() => {
                if (editingIndex !== idx) onSelectSlide(idx);
              }}
              className={`group relative px-2.5 py-2.5 flex items-start gap-2 transition-colors cursor-pointer select-none ${
                isActive
                  ? "bg-[var(--accent-tint)]/75"
                  : "hover:bg-[var(--hover-surface)]/70"
              } ${isDragging ? "opacity-45" : ""} ${
                isDropTarget ? "ring-1 ring-inset ring-[var(--accent-solid)]" : ""
              }`}
            >
              {/* Drag Grip & Index */}
              <div className="flex items-center gap-1 pt-0.5 shrink-0">
                <GripVertical
                  className="w-3 h-3 text-[var(--text-muted)]/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab"
                  strokeWidth={1.5}
                />
                <span
                  className={`w-5 text-right text-[11px] font-mono tnum ${
                    isActive ? "text-[var(--accent-ink)] font-semibold" : "text-[var(--text-muted)]"
                  }`}
                >
                  {String(idx + 1).padStart(2, "0")}
                </span>
              </div>

              {/* Title & Meta */}
              <div className="flex-1 min-w-0 space-y-1">
                {editingIndex === idx ? (
                  <input
                    type="text"
                    autoFocus
                    value={editingDraft}
                    onChange={(e) => setEditingDraft(e.target.value)}
                    onBlur={() => commitInlineTitle(idx)}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === "Enter") commitInlineTitle(idx);
                      if (e.key === "Escape") setEditingIndex(null);
                    }}
                    className="w-full h-6 px-1.5 rounded bg-[var(--bg-surface)] border border-[var(--accent-solid)] text-xs text-[var(--text-primary)] outline-none"
                  />
                ) : (
                  <div
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setEditingIndex(idx);
                      setEditingDraft(title);
                    }}
                    title={isKo ? `${title} (더블 클릭하여 제목 수정)` : `${title} (Double-click to rename)`}
                    className={`text-xs leading-snug truncate ${
                      isActive ? "font-semibold text-[var(--text-primary)]" : "font-medium text-[var(--text-primary)]"
                    }`}
                  >
                    {title}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {health.level !== "ok" ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSlide(idx);
                          modalCtx.openModal("deckAudit");
                        }}
                        className={`inline-flex items-center shrink-0 cursor-pointer ${health.jewelClass}`}
                        title={
                          isKo
                            ? `${health.reasonKo} · 클릭하여 진단 열기`
                            : `${health.reasonEn} · Click to open audit`
                        }
                        aria-label={isKo ? health.reasonKo : health.reasonEn}
                      >
                        <span className="sb-jewel-dot" aria-hidden="true" />
                      </button>
                    ) : (
                      <span
                        className={`inline-flex items-center shrink-0 ${health.jewelClass}`}
                        title={isKo ? health.reasonKo : health.reasonEn}
                      >
                        <span className="sb-jewel-dot" aria-hidden="true" />
                      </span>
                    )}
                    <span className="truncate">{isKo ? layoutMeta.ko : layoutMeta.en}</span>
                    {health.hasNotes && (
                      <span className="text-[10px] text-[var(--text-muted)]/80 shrink-0">
                        · {isKo ? "노트" : "Note"}
                      </span>
                    )}
                  </div>

                  <span className="font-mono text-[10px] tnum shrink-0">
                    {formatDurationCompact(health.estSeconds, isKo)}
                  </span>
                </div>
              </div>

              {/* Hover Row Actions */}
              {(onDuplicateSlide || onDeleteSlide) && editingIndex !== idx && (
                <div
                  className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {onDuplicateSlide && (
                    <IconButton
                      type="button"
                      size="xs"
                      onClick={() => onDuplicateSlide(idx)}
                      tooltip={isKo ? "복제" : "Duplicate"}
                      aria-label={isKo ? "슬라이드 복제" : "Duplicate slide"}
                    >
                      <Copy className="w-3 h-3" strokeWidth={1.5} />
                    </IconButton>
                  )}
                  {onDeleteSlide && slides.length > 1 && (
                    <IconButton
                      type="button"
                      size="xs"
                      variant="danger"
                      onClick={() => onDeleteSlide(idx)}
                      tooltip={isKo ? "삭제" : "Delete"}
                      aria-label={isKo ? "슬라이드 삭제" : "Delete slide"}
                    >
                      <Trash2 className="w-3 h-3" strokeWidth={1.5} />
                    </IconButton>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer: Quick Health Jump to AI Deck Audit */}
      <div className="p-3 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] shrink-0">
        <button
          type="button"
          onClick={() => modalCtx.openModal("deckAudit")}
          className="w-full h-8 px-3 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--hover-surface)] text-xs font-medium text-[var(--text-primary)] flex items-center justify-between gap-2 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <ScanSearch className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" strokeWidth={1.5} />
            <span className="truncate">{isKo ? "AI 덱 품질 진단" : "AI Deck Audit"}</span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] tnum shrink-0 sb-jewel-label ${
              warningCount > 0 ? "sb-jewel-amber" : "sb-jewel-emerald"
            }`}
          >
            <span className="sb-jewel-dot" aria-hidden="true" />
            <span>
              {warningCount > 0
                ? isKo
                  ? `주의 ${warningCount}`
                  : `${warningCount} check`
                : isKo
                ? "양호"
                : "OK"}
            </span>
          </span>
        </button>
      </div>
    </div>
  );
};
