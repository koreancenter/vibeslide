import React, { useState, useEffect } from "react";
import {
  X,
  Play,
  Sparkles,
  MoveUp,
  MoveRight,
  Maximize2,
  RotateCw,
  Check,
} from "lucide-react";
import { useSlideContext } from "../context/SlideContext";
import { ComponentAnimationType, ComponentBuildInConfig } from "../types";
import { SlideCanvas } from "./SlideCanvas";

interface TimelineAnimationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ANIMATION_PRESETS: {
  type: ComponentAnimationType;
  label: string;
  labelKo: string;
  desc: string;
  descKo: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    type: "slide-up",
    label: "Slide Up",
    labelKo: "위로 슬라이드",
    desc: "Smoothly rises into view from below",
    descKo: "아래에서 위로 부드럽게 떠오르는 등장 효과",
    icon: MoveUp,
  },
  {
    type: "fade",
    label: "Soft Fade",
    labelKo: "부드러운 페이드",
    desc: "Subtle opacity reveal transition",
    descKo: "은은하게 서서히 나타나는 불투명도 전환",
    icon: Sparkles,
  },
  {
    type: "slide-right",
    label: "Slide Right",
    labelKo: "오른쪽 슬라이드",
    desc: "Horizontal reveal from left to right",
    descKo: "왼쪽에서 오른쪽으로 들어오는 수평 전환",
    icon: MoveRight,
  },
  {
    type: "zoom-in",
    label: "Zoom In",
    labelKo: "확대 등장",
    desc: "Subtle scale-in reveal with depth",
    descKo: "약간의 확대와 함께 입체감 있게 등장",
    icon: Maximize2,
  },
  {
    type: "flip-up",
    label: "3D Flip Up",
    labelKo: "입체 뒤집기",
    desc: "Perspective card tilt entrance",
    descKo: "원근감을 가진 카드 회전 등장",
    icon: RotateCw,
  },
];

export const TimelineAnimationModal: React.FC<TimelineAnimationModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    activeSlide,
    activeSlideIndex,
    slides,
    currentTheme,
    language,
    handleUpdateSlide,
    setSlidesWithHistory,
    triggerToast,
  } = useSlideContext();

  const isKo = language === "ko";

  const currentConfig: ComponentBuildInConfig = activeSlide?.buildInConfig || {
    enabled: true,
    animation: "slide-up",
    staggerDelay: 0.2,
    sequenceMode: "click",
  };

  const [enabled, setEnabled] = useState(currentConfig.enabled);
  const [animation, setAnimation] = useState<ComponentAnimationType>(currentConfig.animation);
  const [staggerDelay, setStaggerDelay] = useState(currentConfig.staggerDelay);
  const [sequenceMode, setSequenceMode] = useState<"auto" | "click">(currentConfig.sequenceMode);

  const totalItems = activeSlide?.bullets?.length || activeSlide?.stats?.length || 3;
  const [previewStep, setPreviewStep] = useState(totalItems);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

  useEffect(() => {
    if (activeSlide?.buildInConfig) {
      setEnabled(activeSlide.buildInConfig.enabled);
      setAnimation(activeSlide.buildInConfig.animation);
      setStaggerDelay(activeSlide.buildInConfig.staggerDelay);
      setSequenceMode(activeSlide.buildInConfig.sequenceMode);
    }
  }, [activeSlide?.id]);

  if (!isOpen || !activeSlide) return null;

  const playSequencePreview = () => {
    setIsPlayingPreview(true);
    setPreviewStep(0);

    let step = 0;
    const interval = setInterval(() => {
      step += 1;
      setPreviewStep(step);
      if (step >= totalItems) {
        clearInterval(interval);
        setIsPlayingPreview(false);
      }
    }, staggerDelay * 1000 + 350);
  };

  const handleSaveActiveSlide = () => {
    const updatedSlide = {
      ...activeSlide,
      buildInConfig: {
        enabled,
        animation,
        staggerDelay,
        sequenceMode,
      },
    };
    handleUpdateSlide(updatedSlide, true, "슬라이드 컴포넌트 애니메이션 타임라인 설정");
    triggerToast(
      isKo
        ? "현재 슬라이드의 애니메이션 설정이 저장되었습니다."
        : "Saved animation settings for this slide."
    );
    onClose();
  };

  const handleApplyToAllSlides = () => {
    const newConfig: ComponentBuildInConfig = {
      enabled,
      animation,
      staggerDelay,
      sequenceMode,
    };
    const updatedSlides = slides.map((s) => ({
      ...s,
      buildInConfig: newConfig,
    }));
    setSlidesWithHistory(updatedSlides, "전체 슬라이드 컴포넌트 애니메이션 일괄 적용", activeSlideIndex, true);
    triggerToast(
      isKo
        ? `전체 ${slides.length}개 슬라이드에 애니메이션이 일괄 적용되었습니다.`
        : `Applied animation settings to all ${slides.length} slides.`
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-[#0e1118] border border-white/[0.1] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-slate-200 font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] bg-[#121620]">
          <h3 className="text-sm font-semibold text-white tracking-tight">
            {isKo ? "요소 등장 애니메이션 설정" : "Component Animation Timeline"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition cursor-pointer"
            aria-label={isKo ? "닫기" : "Close"}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 text-slate-300 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Controls */}
            <div className="lg:col-span-5 space-y-5">
              {/* Flat Enable Row */}
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                <span className="text-xs font-medium text-white">
                  {isKo ? "순차 등장 애니메이션 사용" : "Enable Build-In Sequence"}
                </span>
                <button
                  type="button"
                  onClick={() => setEnabled((prev) => !prev)}
                  role="switch"
                  aria-checked={enabled}
                  className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer"
                >
                  <span>{enabled ? (isKo ? "활성" : "On") : isKo ? "해제" : "Off"}</span>
                  <span
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      enabled ? "bg-blue-600" : "bg-slate-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        enabled ? "translate-x-4" : "translate-x-1"
                      }`}
                    />
                  </span>
                </button>
              </div>

              {/* Animation Preset Selector */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-300 block">
                  {isKo ? "등장 모션 스타일" : "Entrance Motion"}
                </label>
                <div className="divide-y divide-white/[0.06]">
                  {ANIMATION_PRESETS.map((preset) => {
                    const isSelected = animation === preset.type;
                    const Icon = preset.icon;

                    return (
                      <button
                        key={preset.type}
                        type="button"
                        onClick={() => setAnimation(preset.type)}
                        className={`w-full py-2.5 px-2 text-left transition flex items-center justify-between cursor-pointer rounded-lg ${
                          isSelected
                            ? "bg-blue-600/15 text-white"
                            : "text-slate-300 hover:bg-white/[0.04]"
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isSelected ? "text-blue-400" : "text-slate-400"
                            }`}
                          />
                          <div>
                            <div className="text-xs font-medium text-white">
                              {isKo ? preset.labelKo : preset.label}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {isKo ? preset.descKo : preset.desc}
                            </div>
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-blue-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stagger Delay Slider */}
              <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">
                    {isKo ? "요소 간 간격 지연시간" : "Stagger Delay"}
                  </span>
                  <span className="font-mono text-blue-300 font-semibold tabular-nums">
                    {staggerDelay}{isKo ? "초" : "s"}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="0.8"
                  step="0.05"
                  value={staggerDelay}
                  onChange={(e) => setStaggerDelay(parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 tabular-nums">
                  <span>{isKo ? "빠름 0.1초" : "Fast 0.1s"}</span>
                  <span>{isKo ? "기본 0.2초" : "Default 0.2s"}</span>
                  <span>{isKo ? "느림 0.8초" : "Slow 0.8s"}</span>
                </div>
              </div>

              {/* Sequence Trigger Mode */}
              <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                <label className="text-xs font-medium text-slate-300 block">
                  {isKo ? "진행 제어 방식" : "Advance Trigger"}
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setSequenceMode("click")}
                    className={`py-2 px-3 rounded-xl border text-center transition cursor-pointer ${
                      sequenceMode === "click"
                        ? "bg-blue-600/20 border-blue-500/50 text-white font-medium"
                        : "bg-[#090b0f] border-white/10 text-slate-400 hover:text-white"
                    }`}
                  >
                    {isKo ? "클릭 / 스페이스 진행" : "On Click / Space"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSequenceMode("auto")}
                    className={`py-2 px-3 rounded-xl border text-center transition cursor-pointer ${
                      sequenceMode === "auto"
                        ? "bg-blue-600/20 border-blue-500/50 text-white font-medium"
                        : "bg-[#090b0f] border-white/10 text-slate-400 hover:text-white"
                    }`}
                  >
                    {isKo ? "진입 시 자동 연속 재생" : "Auto-Play Sequence"}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Live Preview Canvas */}
            <div className="lg:col-span-7 flex flex-col space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">
                  {isKo ? "시퀀스 미리보기" : "Sequence Preview"}
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setPreviewStep((prev) => Math.max(0, prev - 1))}
                    disabled={previewStep <= 0}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/10 disabled:opacity-30 text-[11px] text-slate-300 font-mono transition cursor-pointer"
                  >
                    {isKo ? "- 단계" : "- Step"}
                  </button>
                  <span className="text-[11px] font-mono text-slate-200 px-1 tabular-nums">
                    {previewStep} / {totalItems}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewStep((prev) => Math.min(totalItems, prev + 1))}
                    disabled={previewStep >= totalItems}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/10 disabled:opacity-30 text-[11px] text-slate-300 font-mono transition cursor-pointer"
                  >
                    {isKo ? "+ 단계" : "+ Step"}
                  </button>
                  <button
                    type="button"
                    onClick={playSequencePreview}
                    disabled={isPlayingPreview}
                    className="px-3 py-1 bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.1] disabled:opacity-50 text-white rounded-lg text-xs font-medium flex items-center space-x-1 transition cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{isKo ? "재생" : "Play"}</span>
                  </button>
                </div>
              </div>

              <div className="w-full aspect-video rounded-xl border border-white/10 overflow-hidden bg-black relative">
                <SlideCanvas
                  slide={{
                    ...activeSlide,
                    buildInConfig: {
                      enabled,
                      animation,
                      staggerDelay,
                      sequenceMode,
                    },
                  }}
                  language={language}
                  theme={currentTheme}
                  totalSlides={slides.length}
                  currentSlideIndex={activeSlideIndex}
                  buildInStep={previewStep}
                />
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                {isKo
                  ? "발표 모드에서 스페이스바 또는 오른쪽 방향키를 누를 때마다 각 요소가 순차적으로 나타납니다."
                  : "Press Space or Right Arrow in presentation mode to reveal each element step by step."}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/[0.08] bg-[#121620] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleApplyToAllSlides}
            className="px-3.5 py-2 bg-white/[0.06] hover:bg-white/10 border border-white/[0.08] text-slate-200 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap"
          >
            {isKo ? "전체 슬라이드에 적용" : "Apply to All Slides"}
          </button>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-300 hover:bg-white/10 rounded-xl text-xs font-medium transition cursor-pointer"
            >
              {isKo ? "취소" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={handleSaveActiveSlide}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap"
            >
              {isKo ? "저장" : "Save"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
