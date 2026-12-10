import React, { useState } from "react";
import { Undo2, Redo2, RotateCcw, CheckCircle2, History } from "lucide-react";
import { useSlideContext } from "../context/SlideContext";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";

interface HistoryTimelineItem {
  id: string;
  action: string;
  timestamp: number;
  isCurrent: boolean;
  isPast: boolean;
  slideCount: number;
}

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  timeline: HistoryTimelineItem[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onJumpToPastIndex: (pastIndex: number) => void;
  onClearHistory: () => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  timeline,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onJumpToPastIndex,
  onClearHistory,
}) => {
  const { language } = useSlideContext();
  const isKo = language === "ko";
  const [confirmClear, setConfirmClear] = useState(false);

  const pastItems = timeline.filter((t) => t.isPast);
  const currentItem = timeline.find((t) => t.isCurrent);
  const futureItems = timeline.filter((t) => !t.isPast && !t.isCurrent);

  const formatTime = (timestamp: number) => {
    const diffSec = Math.floor((Date.now() - timestamp) / 1000);
    if (diffSec < 5) return isKo ? "방금 전" : "Just now";
    if (diffSec < 60) return isKo ? `${diffSec}초 전` : `${diffSec}s ago`;
    if (diffSec < 3600) return isKo ? `${Math.floor(diffSec / 60)}분 전` : `${Math.floor(diffSec / 60)}m ago`;
    return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      height="lg"
      ariaLabel={isKo ? "슬라이드 편집 히스토리" : "Edit History"}
    >
      <ModalHeader
        icon={History}
        title={isKo ? "슬라이드 편집 히스토리" : "Edit History"}
        helpText={
          isKo
            ? "슬라이드를 수정할 때마다 복원 지점이 자동으로 기록됩니다. 이전 항목의 복원 버튼을 눌러 원하는 시점으로 되돌릴 수 있습니다."
            : "Restore points are recorded automatically as you edit. Click Restore on any past revision to revert to that state."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        onClose={onClose}
      />

      {/* Action Bar */}
      <div className="px-6 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-2">
          <Button
            type="button"
            variant="subtle"
            size="md"
            onClick={onUndo}
            disabled={!canUndo}
            icon={<Undo2 className="w-3.5 h-3.5 text-[var(--accent-ink)]" />}
          >
            {isKo ? "실행 취소" : "Undo"}
          </Button>
          <Button
            type="button"
            variant="subtle"
            size="md"
            onClick={onRedo}
            disabled={!canRedo}
            icon={<Redo2 className="w-3.5 h-3.5 text-[var(--accent-ink)]" />}
          >
            {isKo ? "다시 실행" : "Redo"}
          </Button>
        </div>
      </div>

      {/* Flat Timeline List */}
      <ModalBody className="px-6 py-4" padded={false}>
              {timeline.length <= 1 && pastItems.length === 0 && futureItems.length === 0 ? (
                <div className="py-12 text-center text-[var(--text-muted)] space-y-1.5">
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    {isKo ? "저장된 편집 내역이 없습니다." : "No recorded edits yet."}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {isKo
                      ? "슬라이드를 수정하면 복원 가능한 시점이 순서대로 기록됩니다."
                      : "Changes made to slides appear here so you can restore earlier states."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-hairline)]">
                  {futureItems.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 flex items-center justify-between opacity-65"
                    >
                      <div className="flex items-center space-x-3">
                        <Redo2 className="w-4 h-4 text-[var(--accent-ink)] shrink-0" />
                        <div>
                          <div className="text-xs text-[var(--text-secondary)] line-through">{item.action}</div>
                          <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                            {formatTime(item.timestamp)} ·{" "}
                            {isKo ? `슬라이드 ${item.slideCount}장` : `${item.slideCount} slides`}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] text-[var(--accent-ink)] whitespace-nowrap">
                        {isKo ? "다시 실행 가능" : "Redoable"}
                      </span>
                    </div>
                  ))}

                  {currentItem && (
                    <div className="py-3.5 px-3 rounded-lg bg-[var(--accent-tint)] border border-[var(--accent-solid)] flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <CheckCircle2 className="w-4 h-4 text-[var(--accent-ink)] shrink-0" />
                        <div>
                          <div className="text-xs font-semibold text-[var(--text-primary)]">{currentItem.action}</div>
                          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
                            {formatTime(currentItem.timestamp)} ·{" "}
                            {isKo
                              ? `슬라이드 ${currentItem.slideCount}장`
                              : `${currentItem.slideCount} slides`}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-[var(--accent-ink)] whitespace-nowrap">
                        {isKo ? "현재 상태" : "Current"}
                      </span>
                    </div>
                  )}

                  {[...pastItems].reverse().map((item, reverseIdx) => {
                    const originalPastIndex = pastItems.length - 1 - reverseIdx;
                    return (
                      <div
                        key={item.id}
                        className="py-3 flex items-center justify-between group"
                      >
                        <div className="flex items-center space-x-3">
                          <Undo2 className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-ink)] shrink-0 transition" />
                          <div>
                            <div className="text-xs font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition">
                              {item.action}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                              {formatTime(item.timestamp)} ·{" "}
                              {isKo ? `슬라이드 ${item.slideCount}장` : `${item.slideCount} slides`}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onJumpToPastIndex(originalPastIndex);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--accent-solid)] border border-[var(--border-hairline)] hover:border-[var(--accent-solid)] text-[var(--text-secondary)] hover:text-white text-xs font-medium transition cursor-pointer whitespace-nowrap"
                        >
                          {isKo ? "복원" : "Restore"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
      </ModalBody>

      <ModalFooter
        left={
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={() => {
              if (!confirmClear) {
                setConfirmClear(true);
                setTimeout(() => setConfirmClear(false), 3000);
              } else {
                onClearHistory();
                setConfirmClear(false);
              }
            }}
            disabled={pastItems.length === 0 && futureItems.length === 0}
            icon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            {confirmClear
              ? isKo ? "한 번 더 눌러 초기화" : "Click again to confirm"
              : isKo ? "히스토리 비우기" : "Clear History"}
          </Button>
        }
      >
        <Button type="button" variant="primary" size="lg" onClick={onClose}>
          {isKo ? "닫기" : "Close"}
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
