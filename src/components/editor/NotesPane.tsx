import React, { useMemo, useState } from "react";
import { Loader2, Mic, RefreshCw, Sparkles } from "lucide-react";
import { SlideData } from "../../types";
import { useSlideContext } from "../../context/SlideContext";
import { generateSpeakerNotesWithAi } from "../../utils/api";
import { loadAiModelConfig } from "../../utils/aiModelConfig";
import { estimateSlideTalkSeconds, formatDurationCompact } from "./slideHealth";

interface NotesPaneProps {
  slides: SlideData[];
  activeSlideIndex: number;
  language: string;
  onUpdateSlide?: (updated: SlideData, immediate?: boolean, actionDesc?: string) => void;
  onUpdateAllSlides?: (slides: SlideData[]) => void;
}

export const NotesPane: React.FC<NotesPaneProps> = ({
  slides,
  activeSlideIndex,
  language,
  onUpdateSlide,
  onUpdateAllSlides,
}) => {
  const slideCtx = useSlideContext();
  const isKo = language === "ko";
  const activeSlide = slides[activeSlideIndex];
  const [noteLang, setNoteLang] = useState<"ko" | "id">(isKo ? "ko" : "id");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isGeneratingAll, setIsGeneratingAll] = useState<boolean>(false);

  const slideSeconds = useMemo(
    () => (activeSlide ? estimateSlideTalkSeconds(activeSlide, noteLang === "ko") : 0),
    [activeSlide, noteLang]
  );

  const totalDeckSeconds = useMemo(
    () => slides.reduce((acc, s) => acc + estimateSlideTalkSeconds(s, noteLang === "ko"), 0),
    [slides, noteLang]
  );

  if (!activeSlide) return null;

  const currentText = noteLang === "ko" ? activeSlide.notesKo || "" : activeSlide.notesId || "";
  const charCount = currentText.trim().length;
  const wordCount = currentText.trim() ? currentText.trim().split(/\s+/).length : 0;

  const handleChangeText = (val: string) => {
    if (!onUpdateSlide) return;
    onUpdateSlide(
      {
        ...activeSlide,
        ...(noteLang === "ko" ? { notesKo: val } : { notesId: val }),
      },
      false
    );
  };

  const handleGenerateCurrent = async (toneOverride?: string) => {
    if (isGenerating || isGeneratingAll || !onUpdateSlide) return;
    setIsGenerating(true);
    try {
      const config = loadAiModelConfig();
      const res = await generateSpeakerNotesWithAi({
        slides: [activeSlide],
        tone: toneOverride || config.tone,
        modelConfig: config,
        constitution: slideCtx.constitution,
      });
      const hit = res.notes[0];
      if (hit) {
        onUpdateSlide(
          {
            ...activeSlide,
            notesKo: hit.notesKo,
            notesId: hit.notesId,
          },
          true,
          isKo ? `AI 발표자 노트 생성 (슬라이드 ${activeSlideIndex + 1})` : `AI speaker notes (Slide ${activeSlideIndex + 1})`
        );
        slideCtx.triggerToast(
          isKo
            ? `발표자 노트를 작성했습니다 (~${hit.durationSec}초).`
            : `Speaker notes generated (~${hit.durationSec}s).`
        );
      }
    } catch (err: any) {
      slideCtx.triggerToast(
        err?.message || (isKo ? "발표자 노트 생성에 실패했습니다." : "Failed to generate speaker notes.")
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateAll = async () => {
    if (isGenerating || isGeneratingAll || !onUpdateAllSlides) return;
    setIsGeneratingAll(true);
    try {
      const config = loadAiModelConfig();
      const res = await generateSpeakerNotesWithAi({
        slides,
        tone: config.tone,
        modelConfig: config,
        constitution: slideCtx.constitution,
      });
      const noteMap = new Map(res.notes.map((n) => [n.slideId, n]));
      const updated = slides.map((s) => {
        const hit = noteMap.get(s.id);
        return hit ? { ...s, notesKo: hit.notesKo, notesId: hit.notesId } : s;
      });
      onUpdateAllSlides(updated);
      slideCtx.triggerToast(
        isKo
          ? `전체 ${res.notes.length}개 슬라이드의 발표자 노트를 작성했습니다.`
          : `Generated speaker notes for ${res.notes.length} slides.`
      );
    } catch (err: any) {
      slideCtx.triggerToast(
        err?.message || (isKo ? "전체 발표자 노트 생성에 실패했습니다." : "Failed to generate deck notes.")
      );
    } finally {
      setIsGeneratingAll(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[var(--bg-surface)]">
      {/* Header Meta: Language Toggle + Active Slide Duration */}
      <div className="px-3.5 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 flex items-center justify-between gap-2 shrink-0">
        <div className="inline-flex items-center p-0.5 rounded-md bg-[var(--hover-surface)] border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setNoteLang("ko")}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              noteLang === "ko"
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            {isKo ? "한국어" : "KO"}
          </button>
          <button
            type="button"
            onClick={() => setNoteLang("id")}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              noteLang === "id"
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            EN / ID
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] font-mono tnum">
          <Mic className="w-3 h-3" strokeWidth={1.5} />
          <span>{formatDurationCompact(slideSeconds, isKo)}</span>
        </div>
      </div>

      {/* Active Slide Reference Title */}
      <div className="px-3.5 pt-3 pb-2 border-b border-[var(--border-hairline)]/60 shrink-0">
        <div className="text-[11px] font-mono text-[var(--text-muted)] tnum">
          {isKo ? `슬라이드 ${String(activeSlideIndex + 1).padStart(2, "0")}` : `Slide ${String(activeSlideIndex + 1).padStart(2, "0")}`}
        </div>
        <div className="text-xs font-semibold text-[var(--text-primary)] truncate mt-0.5">
          {(isKo ? activeSlide.titleKo : activeSlide.titleId) || activeSlide.titleKo || activeSlide.titleId}
        </div>
      </div>

      {/* Quick Tone Rewrite Row */}
      <div className="px-3.5 py-2 flex items-center gap-1.5 flex-wrap border-b border-[var(--border-hairline)]/60 shrink-0">
        {[
          { key: "quiet-luxury", ko: "간결하게", en: "Concise" },
          { key: "consulting", ko: "임원 보고용", en: "Executive" },
          { key: "startup-pitch", ko: "구어체·피치", en: "Pitch" },
        ].map((preset) => (
          <button
            key={preset.key}
            type="button"
            disabled={isGenerating || isGeneratingAll}
            onClick={() => void handleGenerateCurrent(preset.key)}
            className="h-6 px-2 rounded-md border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-transparent hover:bg-[var(--hover-surface)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
          >
            {isKo ? preset.ko : preset.en}
          </button>
        ))}
      </div>

      {/* Full-Height Presenter Script Textarea */}
      <textarea
        value={currentText}
        onChange={(e) => handleChangeText(e.target.value)}
        placeholder={
          noteLang === "ko"
            ? "이 슬라이드에서 발표자가 말할 핵심 멘트를 작성하거나 하단 버튼으로 AI 초안을 생성하세요.\n\n작성된 노트는 발표 모드(듀얼 모니터)의 발표자 화면에 자동으로 표시됩니다."
            : "Write presenter talking points for this slide or generate a draft with AI below.\n\nNotes appear automatically in Presenter View."
        }
        className="flex-1 w-full bg-transparent p-3.5 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-none overflow-y-auto custom-scrollbar focus:outline-none"
      />

      {/* Live Metrics Strip */}
      <div className="px-3.5 py-1.5 border-t border-[var(--border-hairline)]/60 bg-[var(--bg-canvas)]/40 flex items-center justify-between text-[11px] text-[var(--text-muted)] tnum shrink-0">
        <span>
          {isKo
            ? `${charCount}자 · ${wordCount}단어`
            : `${wordCount} words · ${charCount} chars`}
        </span>
        <span>
          {isKo
            ? `덱 총 ${formatDurationCompact(totalDeckSeconds, true)}`
            : `Deck ${formatDurationCompact(totalDeckSeconds, false)}`}
        </span>
      </div>

      {/* Action Footer */}
      <div className="p-3 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-1.5 shrink-0">
        <button
          type="button"
          onClick={() => void handleGenerateCurrent()}
          disabled={isGenerating || isGeneratingAll}
          className="w-full h-8 px-3 rounded-lg bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
        >
          {isGenerating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
          ) : (
            <Sparkles className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
          <span>
            {isKo ? "이 슬라이드 AI 대본 생성" : "Generate Script for Slide"}
          </span>
        </button>

        {onUpdateAllSlides && (
          <button
            type="button"
            onClick={() => void handleGenerateAll()}
            disabled={isGenerating || isGeneratingAll}
            className="w-full h-8 px-3 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--hover-surface)] text-[var(--text-primary)] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
          >
            {isGeneratingAll ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-ink)]" strokeWidth={1.5} />
            ) : (
              <RefreshCw className="w-3.5 h-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
            )}
            <span>
              {isKo
                ? `전체 ${slides.length}장 대본 자동 작성`
                : `Generate Notes for All ${slides.length} Slides`}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
