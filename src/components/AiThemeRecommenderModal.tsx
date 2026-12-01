import React, { useState, useEffect } from "react";
import { X, Check, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PRESENTATION_THEMES } from "../data/themes";
import { fetchAiThemeRecommendation } from "../utils/api";
import { PresentationTheme, SlideData } from "../types";
import { useSlideContext } from "../context/SlideContext";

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
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={handleCancelAndRestore}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="w-full max-w-xl bg-[#0e1118] border border-white/[0.1] rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-200 relative z-10 max-h-[90vh] font-sans"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between bg-[#121620]">
              <h3 className="font-semibold text-sm text-white tracking-tight">
                {isKo ? "디자인 테마 추천" : "Design Theme Recommendations"}
              </h3>
              <button
                type="button"
                onClick={handleCancelAndRestore}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-lg transition cursor-pointer"
                aria-label={isKo ? "닫기" : "Close"}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {activeSlide && (
                <div className="pb-3 border-b border-white/[0.08] text-xs text-slate-300 truncate tabular-nums">
                  {isKo
                    ? `슬라이드 ${activeSlide.slideNumber} · ${activeSlide.titleKo || "제목 없음"}`
                    : `Slide ${activeSlide.slideNumber} · ${activeSlide.titleId || activeSlide.titleKo || "Untitled"}`}
                </div>
              )}

              {isAnalyzing ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-3">
                  <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
                  <p className="text-xs font-medium text-slate-300">
                    {isKo ? "슬라이드 맥락 분석 중..." : "Analyzing slide context..."}
                  </p>
                </div>
              ) : analysis ? (
                <div className="space-y-5">
                  <div className="pb-4 border-b border-white/[0.08]">
                    <div className="text-xs font-medium text-slate-400 mb-1.5">
                      {isKo ? "추천 의견" : "Recommendation Rationale"}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {analysis.rationaleKo}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-slate-400">
                      {isKo ? "추천 테마 목록" : "Recommended Themes"}
                    </label>

                    <div className="divide-y divide-white/[0.06]">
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
                                ? "bg-blue-600/15 text-white"
                                : "hover:bg-white/[0.04] text-slate-300"
                            }`}
                          >
                            <div className="flex items-center space-x-3 truncate max-w-[78%]">
                              <div className="flex items-center space-x-1 shrink-0">
                                <span
                                  className="w-3 h-3 rounded-sm border border-white/10"
                                  style={{ backgroundColor: theme.canvasBg }}
                                />
                                <span
                                  className="w-3 h-3 rounded-sm border border-white/10"
                                  style={{ backgroundColor: theme.accentColor }}
                                />
                                <span
                                  className="w-3 h-3 rounded-sm border border-white/10"
                                  style={{ backgroundColor: theme.accentSecondary }}
                                />
                              </div>

                              <div className="truncate">
                                <div className="text-xs font-medium text-white truncate">
                                  {theme.name}
                                </div>
                                <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                                  {desc}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center space-x-3 shrink-0">
                              <span className="text-xs font-mono text-blue-300 tabular-nums">
                                {isKo ? `${score}점` : `${score}%`}
                              </span>
                              {isSelected && <Check className="w-4 h-4 text-blue-400" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400 space-y-3">
                  <p className="text-xs text-slate-300">
                    {isKo ? "추천 내역을 불러오지 못했습니다." : "Could not load theme recommendations."}
                  </p>
                  <button
                    type="button"
                    onClick={triggerAnalysis}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-xs font-semibold text-white transition cursor-pointer"
                  >
                    {isKo ? "다시 시도" : "Retry"}
                  </button>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 bg-[#121620] border-t border-white/[0.08] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCancelAndRestore}
                className="px-3.5 py-2 rounded-lg hover:bg-white/[0.08] text-xs font-medium text-slate-300 transition cursor-pointer"
              >
                {isKo ? "취소 및 복원" : "Cancel"}
              </button>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleApplyAsSlideOverride}
                  disabled={isAnalyzing}
                  className="px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-slate-200 transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {isKo ? "현재 슬라이드만 적용" : "This Slide Only"}
                </button>
                <button
                  type="button"
                  onClick={handleApplyToEntirePresentation}
                  disabled={isAnalyzing}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white flex items-center space-x-1.5 transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isKo ? "전체 적용" : "Apply to Deck"}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
