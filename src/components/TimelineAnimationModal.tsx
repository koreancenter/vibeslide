import React, { useState, useEffect } from "react";
import {
  Play,
  PlayCircle,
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
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { SegmentedControl, Switch } from "./ui/FormControls";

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
    <ModalShell
      isOpen={isOpen && Boolean(activeSlide)}
      onClose={onClose}
      size="3xl"
      height="xl"
      ariaLabel={isKo ? "요소 등장 애니메이션 설정" : "Component Animation Timeline"}
    >
      <ModalHeader
        icon={PlayCircle}
        title={isKo ? "요소 등장 애니메이션 설정" : "Component Animation Timeline"}
        helpText={
          isKo
            ? "슬라이드 내 카드·지표 등의 등장 모션과 요소 간 지연 시간을 설정합니다. 발표 모드에서 스페이스바 또는 오른쪽 방향키를 누를 때마다 각 요소가 순차적으로 나타납니다."
            : "Configure build-in entrance motion and stagger timing. Press Space or Right Arrow in presentation mode to reveal each element step by step."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        onClose={onClose}
      />

      {/* Content Body */}
      <ModalBody className="text-[var(--text-secondary)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Controls */}
            <div className="lg:col-span-5 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
                <span className="text-xs font-medium text-[var(--text-primary)]">
                  {isKo ? "순차 등장 애니메이션 사용" : "Enable Build-In Sequence"}
                </span>
                <Switch
                  checked={enabled}
                  onChange={setEnabled}
                  label={enabled ? (isKo ? "활성" : "On") : isKo ? "해제" : "Off"}
                />
              </div>

              {/* Animation Preset Selector */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-[var(--text-secondary)] block">
                  {isKo ? "등장 모션 스타일" : "Entrance Motion"}
                </label>
                <div className="divide-y divide-[var(--border-hairline)]">
                  {ANIMATION_PRESETS.map((preset) => {
                    const isSelected = animation === preset.type;
                    const Icon = preset.icon;

                    return (
                      <button
                        key={preset.type}
                        type="button"
                        onClick={() => setAnimation(preset.type)}
                        className={`w-full py-2.5 px-2.5 text-left transition flex items-center justify-between cursor-pointer rounded-lg ${
                          isSelected
                            ? "bg-[var(--hover-surface)] text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isSelected ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                            }`}
                          />
                          <div>
                            <div className="text-xs font-medium text-[var(--text-primary)]">
                              {isKo ? preset.labelKo : preset.label}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)]">
                              {isKo ? preset.descKo : preset.desc}
                            </div>
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-[var(--text-primary)] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stagger Delay Slider */}
              <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">
                    {isKo ? "요소 간 간격 지연시간" : "Stagger Delay"}
                  </span>
                  <span className="font-mono text-[var(--text-primary)] font-semibold tabular-nums">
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
                  className="w-full accent-[var(--accent-solid)] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-[var(--text-muted)] tabular-nums">
                  <span>{isKo ? "빠름 0.1초" : "Fast 0.1s"}</span>
                  <span>{isKo ? "기본 0.2초" : "Default 0.2s"}</span>
                  <span>{isKo ? "느림 0.8초" : "Slow 0.8s"}</span>
                </div>
              </div>

              {/* Sequence Trigger Mode */}
              <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
                <label className="text-xs font-medium text-[var(--text-secondary)] block">
                  {isKo ? "진행 제어 방식" : "Advance Trigger"}
                </label>
                <SegmentedControl
                  size="md"
                  fullWidth
                  value={sequenceMode}
                  onChange={setSequenceMode}
                  options={[
                    { value: "click", label: isKo ? "클릭 / 스페이스 진행" : "On Click / Space" },
                    { value: "auto", label: isKo ? "진입 시 자동 연속 재생" : "Auto-Play Sequence" },
                  ]}
                />
              </div>
            </div>

            {/* Right Live Preview Canvas */}
            <div className="lg:col-span-7 flex flex-col space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  {isKo ? "시퀀스 미리보기" : "Sequence Preview"}
                </span>
                <div className="flex items-center space-x-2">
                  <Button
                    type="button"
                    variant="subtle"
                    size="xs"
                    onClick={() => setPreviewStep((prev) => Math.max(0, prev - 1))}
                    disabled={previewStep <= 0}
                    className="font-mono"
                  >
                    {isKo ? "- 단계" : "- Step"}
                  </Button>
                  <span className="text-[11px] font-mono text-[var(--text-primary)] px-1 tabular-nums">
                    {previewStep} / {totalItems}
                  </span>
                  <Button
                    type="button"
                    variant="subtle"
                    size="xs"
                    onClick={() => setPreviewStep((prev) => Math.min(totalItems, prev + 1))}
                    disabled={previewStep >= totalItems}
                    className="font-mono"
                  >
                    {isKo ? "+ 단계" : "+ Step"}
                  </Button>
                  <Button
                    type="button"
                    variant="subtle"
                    size="sm"
                    onClick={playSequencePreview}
                    disabled={isPlayingPreview}
                    icon={<Play className="w-3.5 h-3.5" />}
                  >
                    {isKo ? "재생" : "Play"}
                  </Button>
                </div>
              </div>

              <div className="w-full aspect-video rounded-xl border border-[var(--border-hairline)] overflow-hidden bg-[var(--bg-subtle)] relative">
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
            </div>
          </div>
      </ModalBody>

      <ModalFooter
        left={
          <Button type="button" variant="secondary" size="md" onClick={handleApplyToAllSlides}>
            {isKo ? "전체 슬라이드에 적용" : "Apply to All Slides"}
          </Button>
        }
      >
        <Button type="button" variant="ghost" size="md" onClick={onClose}>
          {isKo ? "취소" : "Cancel"}
        </Button>
        <Button type="button" variant="primary" size="md" onClick={handleSaveActiveSlide}>
          {isKo ? "저장" : "Save"}
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
