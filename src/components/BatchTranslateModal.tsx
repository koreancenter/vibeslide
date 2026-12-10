import React, { useState } from "react";
import { Check, Languages, RefreshCw } from "lucide-react";
import { SlideData } from "../types";
import { translateSlideWithAi } from "../utils/api";
import { useSlideContext } from "../context/SlideContext";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";

interface BatchTranslateModalProps {
  isOpen: boolean;
  onClose: () => void;
  slides: SlideData[];
  onUpdateSlides: (newSlides: SlideData[]) => void;
}

export const BatchTranslateModal: React.FC<BatchTranslateModalProps> = ({
  isOpen,
  onClose,
  slides,
  onUpdateSlides,
}) => {
  const { language } = useSlideContext();
  const isKo = language === "ko";
  const [targetLang, setTargetLang] = useState<"id" | "ko">("id");
  const [isTranslating, setIsTranslating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentSlideTitle, setCurrentSlideTitle] = useState("");
  const [completed, setCompleted] = useState(false);

  const startBatchTranslation = async () => {
    setIsTranslating(true);
    setProgress(0);
    setCompleted(false);

    const updatedSlides = [...slides];
    const total = slides.length;

    for (let i = 0; i < total; i++) {
      const slide = updatedSlides[i];
      setCurrentSlideTitle(
        slide.titleKo || slide.titleId || (isKo ? `슬라이드 ${i + 1}` : `Slide ${i + 1}`)
      );

      try {
        const translated = await translateSlideWithAi(slide, targetLang);
        updatedSlides[i] = translated;
      } catch (err) {
        console.warn(`Slide ${i + 1} translation failed, keeping original:`, err);
      }

      setProgress(Math.round(((i + 1) / total) * 100));
    }

    onUpdateSlides(updatedSlides);
    setIsTranslating(false);
    setCompleted(true);
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      canClose={!isTranslating}
      size="md"
      height="compact"
      ariaLabel={isKo ? "전체 슬라이드 자동 번역" : "Batch Translate Deck"}
    >
      <ModalHeader
        icon={Languages}
        title={isKo ? "전체 슬라이드 자동 번역" : "Batch Translate Deck"}
        helpText={
          isKo
            ? `전체 ${slides.length}장의 슬라이드 제목, 본문, 표 데이터, 발표자 노트를 선택한 언어로 일괄 번역합니다.`
            : `Translate titles, body copy, table cells, and speaker notes across all ${slides.length} slides.`
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        closeDisabled={isTranslating}
        onClose={onClose}
      />

      {/* Body */}
      <ModalBody className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isKo ? "번역 대상 언어" : "Target Language"}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTargetLang("id")}
                    disabled={isTranslating}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                      targetLang === "id"
                        ? "bg-[var(--accent-tint)] border-[var(--accent-solid)] text-[var(--text-primary)]"
                        : "bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="text-xs font-semibold mb-1 flex items-center justify-between">
                      <span>{isKo ? "한국어 → 인도네시아어" : "Korean → Indonesian"}</span>
                      {targetLang === "id" && <Check className="w-4 h-4 text-[var(--accent-ink)]" />}
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)] block">
                      {isKo ? "인도네시아어 본문 생성" : "Generate Indonesian copy"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTargetLang("ko")}
                    disabled={isTranslating}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                      targetLang === "ko"
                        ? "bg-[var(--accent-tint)] border-[var(--accent-solid)] text-[var(--text-primary)]"
                        : "bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="text-xs font-semibold mb-1 flex items-center justify-between">
                      <span>{isKo ? "인도네시아어 → 한국어" : "Indonesian → Korean"}</span>
                      {targetLang === "ko" && <Check className="w-4 h-4 text-[var(--accent-ink)]" />}
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)] block">
                      {isKo ? "한국어 본문 생성" : "Generate Korean copy"}
                    </span>
                  </button>
                </div>
              </div>

              {isTranslating && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--accent-ink)] flex items-center gap-1.5 tabular-nums">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>
                        {isKo ? `번역 중 (${progress}%)` : `Translating (${progress}%)`}
                      </span>
                    </span>
                    <span className="text-[var(--text-muted)] truncate max-w-[200px]">{currentSlideTitle}</span>
                  </div>
                  <div className="w-full bg-[var(--bg-subtle)] rounded-full h-2 overflow-hidden border border-[var(--border-hairline)]">
                    <div
                      className="bg-[var(--accent-solid)] h-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              {completed && (
                <div className="text-[var(--accent-ink)] text-xs flex items-center space-x-2">
                  <Check className="w-4 h-4 text-[var(--accent-ink)]" />
                  <span>
                    {isKo
                      ? `총 ${slides.length}개 슬라이드 번역이 완료되었습니다.`
                      : `Completed translation for ${slides.length} slides.`}
                  </span>
                </div>
              )}
      </ModalBody>

      <ModalFooter>
        {!completed ? (
          <>
            <Button type="button" variant="ghost" size="lg" onClick={onClose} disabled={isTranslating}>
              {isKo ? "취소" : "Cancel"}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={startBatchTranslation}
              disabled={isTranslating}
            >
              {isTranslating
                ? isKo ? "번역 중..." : "Translating..."
                : isKo ? `번역 시작 (${slides.length}장)` : `Translate (${slides.length} Slides)`}
            </Button>
          </>
        ) : (
          <Button type="button" variant="primary" size="lg" onClick={onClose}>
            {isKo ? "확인" : "Done"}
          </Button>
        )}
      </ModalFooter>
    </ModalShell>
  );
};
