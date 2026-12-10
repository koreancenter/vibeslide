import React, { useState, useEffect } from "react";
import { Check, RefreshCw, Wand2 } from "lucide-react";
import { PRESENTATION_THEMES } from "../data/themes";
import { fetchAiThemeRecommendation } from "../utils/api";
import { PresentationTheme, SlideData } from "../types";
import { useSlideContext } from "../context/SlideContext";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";

interface ThemeRecommendation {
  themeId: string;
  score: number;
  fitDescriptionKo: string;
}

interface RecommendationAnalysis {
  recommendedThemeId: string;
  rationaleKo: string;
  themeRecommendations: ThemeRecommendation[];
}

interface AiThemeRecommenderModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeSlide: SlideData | null;
  currentTheme: PresentationTheme;
  onThemeChange: (theme: PresentationTheme) => void;
}

export const AiThemeRecommenderModal: React.FC<AiThemeRecommenderModalProps> = ({
  isOpen,
  onClose,
  activeSlide,
  currentTheme,
  onThemeChange,
}) => {
  const { language } = useSlideContext();
  const isKo = language === "ko";
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<RecommendationAnalysis | null>(null);
  const [originalTheme, setOriginalTheme] = useState<PresentationTheme>(currentTheme);
  const [activePreviewId, setActivePreviewId] = useState<string>(currentTheme.id);

  useEffect(() => {
    if (isOpen) {
      setOriginalTheme(currentTheme);
      setActivePreviewId(currentTheme.id);
      setAnalysis(null);
      triggerAnalysis();
    }
  }, [isOpen, activeSlide?.id]);

  const triggerAnalysis = async () => {
    if (!activeSlide) return;
    setIsAnalyzing(true);
    try {
      const result = await fetchAiThemeRecommendation(activeSlide, PRESENTATION_THEMES);
      setAnalysis(result);

      if (result && result.recommendedThemeId) {
        const recommended = PRESENTATION_THEMES.find((t) => t.id === result.recommendedThemeId);
        if (recommended) {
          onThemeChange(recommended);
          setActivePreviewId(recommended.id);
        }
      }
    } catch (err) {
      console.error("Theme recommendation analysis failed:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectThemeForPreview = (themeId: string) => {
    const selected = PRESENTATION_THEMES.find((t) => t.id === themeId);
    if (selected) {
      onThemeChange(selected);
      setActivePreviewId(themeId);
    }
  };

  const handleCancelAndRestore = () => {
    onThemeChange(originalTheme);
    onClose();
  };

  const handleApplyToEntirePresentation = () => {
    onClose();
  };

  const handleApplyAsSlideOverride = () => {
    if (activeSlide) {
      activeSlide.themeOverride = activePreviewId;
    }
    onThemeChange(originalTheme);
    onClose();
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={handleCancelAndRestore}
      size="lg"
      height="lg"
      ariaLabel={isKo ? "디자인 테마 추천" : "Design Theme Recommendations"}
    >
      <ModalHeader
        icon={Wand2}
        title={isKo ? "디자인 테마 추천" : "Design Theme Recommendations"}
        helpText={
          isKo
            ? "현재 슬라이드의 주제와 맥락을 분석해 어울리는 테마를 추천합니다. 목록에서 테마를 선택하면 캔버스에서 바로 미리 볼 수 있습니다."
            : "Analyzes your active slide context to recommend matching themes. Click any item in the list to preview live on the canvas."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        onClose={handleCancelAndRestore}
      />

      {/* Body */}
      <ModalBody className="space-y-5">
              {activeSlide && (
                <div className="pb-3 border-b border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] truncate tabular-nums">
                  {isKo
                    ? `슬라이드 ${activeSlide.slideNumber} · ${activeSlide.titleKo || "제목 없음"}`
                    : `Slide ${activeSlide.slideNumber} · ${activeSlide.titleId || activeSlide.titleKo || "Untitled"}`}
                </div>
              )}

              {isAnalyzing ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-3">
                  <RefreshCw className="w-6 h-6 text-[var(--accent-ink)] animate-spin" />
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    {isKo ? "슬라이드 맥락 분석 중..." : "Analyzing slide context..."}
                  </p>
                </div>
              ) : analysis ? (
                <div className="space-y-5">
                  <div className="pb-4 border-b border-[var(--border-hairline)]">
                    <div className="text-xs font-medium text-[var(--text-muted)] mb-1.5">
                      {isKo ? "추천 의견" : "Recommendation Rationale"}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {analysis.rationaleKo}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-[var(--text-muted)]">
                      {isKo ? "추천 테마 목록" : "Recommended Themes"}
                    </label>

                    <div className="divide-y divide-[var(--border-hairline)]">
                      {PRESENTATION_THEMES.map((theme) => {
                        const recInfo = analysis.themeRecommendations.find(
                          (r) => r.themeId === theme.id
                        );
                        const score = recInfo?.score || 60;
                        const desc = recInfo?.fitDescriptionKo || theme.description;
                        const isSelected = activePreviewId === theme.id;

                        return (
                          <button
                            type="button"
                            key={theme.id}
                            onClick={() => handleSelectThemeForPreview(theme.id)}
                            className={`w-full py-3 px-2.5 rounded-lg text-left transition flex items-center justify-between cursor-pointer ${
                              isSelected
                                ? "bg-[var(--accent-tint)] text-[var(--text-primary)]"
                                : "hover:bg-[var(--hover-surface)] text-[var(--text-secondary)]"
                            }`}
                          >
                            <div className="flex items-center space-x-3 truncate max-w-[78%]">
                              <div className="flex items-center space-x-1 shrink-0">
                                <span
                                  className="w-3 h-3 rounded-sm border border-[var(--border-strong)]"
                                  style={{ backgroundColor: theme.canvasBg }}
                                />
                                <span
                                  className="w-3 h-3 rounded-sm border border-[var(--border-strong)]"
                                  style={{ backgroundColor: theme.accentColor }}
                                />
                                <span
                                  className="w-3 h-3 rounded-sm border border-[var(--border-strong)]"
                                  style={{ backgroundColor: theme.accentSecondary }}
                                />
                              </div>

                              <div className="truncate">
                                <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                                  {theme.name}
                                </div>
                                <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                                  {desc}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center space-x-3 shrink-0">
                              <span className="text-xs font-mono text-[var(--accent-ink)] tabular-nums">
                                {isKo ? `${score}점` : `${score}%`}
                              </span>
                              {isSelected && <Check className="w-4 h-4 text-[var(--accent-ink)]" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-[var(--text-muted)] space-y-3">
                  <p className="text-xs text-[var(--text-secondary)]">
                    {isKo ? "추천 내역을 불러오지 못했습니다." : "Could not load theme recommendations."}
                  </p>
                  <button
                    type="button"
                    onClick={triggerAnalysis}
                    className="px-4 py-2 bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] rounded-lg text-xs font-semibold text-white transition cursor-pointer"
                  >
                    {isKo ? "다시 시도" : "Retry"}
                  </button>
                </div>
              )}
      </ModalBody>

      <ModalFooter
        left={
          <Button type="button" variant="ghost" size="md" onClick={handleCancelAndRestore}>
            {isKo ? "취소 및 복원" : "Cancel"}
          </Button>
        }
      >
        <Button
          type="button"
          variant="subtle"
          size="md"
          onClick={handleApplyAsSlideOverride}
          disabled={isAnalyzing}
        >
          {isKo ? "현재 슬라이드만 적용" : "This Slide Only"}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={handleApplyToEntirePresentation}
          disabled={isAnalyzing}
          icon={<Check className="w-3.5 h-3.5" />}
        >
          {isKo ? "전체 적용" : "Apply to Deck"}
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
