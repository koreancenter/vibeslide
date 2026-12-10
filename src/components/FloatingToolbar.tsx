import React, { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Languages,
  Palette,
  Sparkles,
  Loader2,
  X,
  Send,
} from "lucide-react";
import { useModalContext } from "../context/ModalContext";
import { useSlideContext } from "../context/SlideContext";
import { Button, IconButton } from "./ui/Button";
import { Input, Select } from "./ui/FormControls";
import { PopoverSurface } from "./ui/PopoverSurface";
import { Z_LAYERS } from "../utils/zLayers";

export interface PolishElementCallbackParams {
  selectedText: string;
  fieldType: string;
  bulletIndex?: number;
  instructions: string;
  tone?: string;
}

interface FloatingToolbarProps {
  onBold: () => void;
  onItalic: () => void;
  onAlign: (align: "left" | "center" | "right") => void;
  onColorChange: (color: string) => void;
  onTranslate?: () => void;
  onPolishElement?: (params: PolishElementCallbackParams) => Promise<void> | void;
  currentTone?: string;
}

export const FloatingToolbar: React.FC<FloatingToolbarProps> = ({
  onBold,
  onItalic,
  onAlign,
  onColorChange,
  onTranslate,
  onPolishElement,
  currentTone = "quiet-luxury",
}) => {
  const { activeModals } = useModalContext();
  const { language } = useSlideContext();
  const isKo = language === "ko";
  const hasOpenModal = Array.from(activeModals).some((m) => m !== "aiPromptBar");
  const [position, setPosition] = useState<{ top: number; left: number; placeAbove: boolean } | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);

  // AI Polish Inline Input Bar State
  const [isAiPolishOpen, setIsAiPolishOpen] = useState(false);
  const [instructions, setInstructions] = useState("");
  const [isPolishing, setIsPolishing] = useState(false);
  const [selectedTone, setSelectedTone] = useState(currentTone);
  const [targetInfo, setTargetInfo] = useState<{
    selectedText: string;
    fieldType: string;
    bulletIndex?: number;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input automatically when AI Polish bar opens
  useEffect(() => {
    if (isAiPolishOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isAiPolishOpen]);

  useEffect(() => {
    const handleSelectionChange = () => {
      // Do not collapse toolbar position if user is actively interacting with the AI Polish inline input
      if (isAiPolishOpen) {
        return;
      }

      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !selection.rangeCount) {
        setPosition(null);
        setShowColorPicker(false);
        setTargetInfo(null);
        return;
      }

      const selectedText = selection.toString().trim();
      if (!selectedText) {
        setPosition(null);
        setShowColorPicker(false);
        setTargetInfo(null);
        return;
      }

      // Verify that selection is inside the slide canvas or an inline editable element
      const anchor = selection.anchorNode;
      const anchorEl = anchor instanceof HTMLElement ? anchor : anchor?.parentElement;
      const isInsideCanvas = Boolean(
        anchorEl?.closest("#viewport-container") ||
        anchorEl?.closest(".group\\/canvas") ||
        anchorEl?.isContentEditable ||
        anchorEl?.getAttribute("contenteditable") === "true" ||
        anchorEl?.closest("[data-field-type]")
      );

      if (!isInsideCanvas) {
        setPosition(null);
        setShowColorPicker(false);
        setTargetInfo(null);
        return;
      }

      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();

      if (rect.width === 0 && rect.height === 0) {
        setPosition(null);
        return;
      }

      // Detect fieldType and bulletIndex from DOM annotations
      const fieldEl = anchorEl?.closest("[data-field-type]");
      let detectedField = fieldEl?.getAttribute("data-field-type") || "text";
      const indexAttr = fieldEl?.getAttribute("data-field-index");
      const detectedBulletIndex =
        indexAttr !== null && indexAttr !== undefined ? parseInt(indexAttr, 10) : undefined;

      // Fallback heuristics if data-field-type attribute wasn't directly found
      if (detectedField === "text") {
        if (anchorEl?.closest("h1, h2")) detectedField = "title";
        else if (anchorEl?.closest("p")) detectedField = "subtitle";
      }

      setTargetInfo({
        selectedText,
        fieldType: detectedField,
        bulletIndex: detectedBulletIndex,
      });

      // Positioning logic: prefer placing above selection, flip below if too close to viewport top
      const placeAbove = rect.top > 80;
      const top = placeAbove ? rect.top - 10 : rect.bottom + 10;
      const left = Math.max(180, Math.min(window.innerWidth - 180, rect.left + rect.width / 2));

      setPosition({ top, left, placeAbove });
    };

    document.addEventListener("selectionchange", handleSelectionChange);
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, [isAiPolishOpen]);

  // Handle Escape key to cancel AI Polish
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isAiPolishOpen) {
        handleCloseAiPolish();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAiPolishOpen]);

  const handleOpenAiPolish = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowColorPicker(false);
    setIsAiPolishOpen(true);
  };

  const handleCloseAiPolish = () => {
    setIsAiPolishOpen(false);
    setIsPolishing(false);
    setInstructions("");
    // Clear selection
    try {
      window.getSelection()?.removeAllRanges();
    } catch {
      // Ignore
    }
    setPosition(null);
  };

  const handleApplyPreset = (presetText: string) => {
    setInstructions(presetText);
    inputRef.current?.focus();
  };

  const handleSubmitPolish = async (customInst?: string) => {
    if (!targetInfo || !onPolishElement || isPolishing) return;

    const finalInstructions =
      (typeof customInst === "string" ? customInst : instructions).trim() ||
      "Make it executive-ready, crisp, high-impact, and clear.";

    setIsPolishing(true);

    try {
      await onPolishElement({
        selectedText: targetInfo.selectedText,
        fieldType: targetInfo.fieldType,
        bulletIndex: targetInfo.bulletIndex,
        instructions: finalInstructions,
        tone: selectedTone,
      });
    } finally {
      setIsPolishing(false);
      handleCloseAiPolish();
    }
  };

  if (!position || hasOpenModal) return null;

  const colors = ["#ffffff", "#000000", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

  const getFieldBadgeLabel = () => {
    if (!targetInfo) return isKo ? "선택 텍스트" : "Selection";
    if (targetInfo.fieldType === "title") return isKo ? "제목" : "Title";
    if (targetInfo.fieldType === "subtitle") return isKo ? "부제목" : "Subtitle";
    if (targetInfo.fieldType === "bullet-title") {
      return isKo
        ? `불릿 제목 ${targetInfo.bulletIndex !== undefined ? `#${targetInfo.bulletIndex + 1}` : ""}`
        : `Bullet Title ${targetInfo.bulletIndex !== undefined ? `#${targetInfo.bulletIndex + 1}` : ""}`;
    }
    if (targetInfo.fieldType === "bullet-desc") {
      return isKo
        ? `불릿 설명 ${targetInfo.bulletIndex !== undefined ? `#${targetInfo.bulletIndex + 1}` : ""}`
        : `Bullet Body ${targetInfo.bulletIndex !== undefined ? `#${targetInfo.bulletIndex + 1}` : ""}`;
    }
    return isKo ? "요소 텍스트" : "Element";
  };

  return createPortal(
    <div
      className={`fixed ${Z_LAYERS.floating} animate-in fade-in zoom-in-95 duration-150 select-none pointer-events-auto`}
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
        transform: position.placeAbove ? "translate(-50%, -100%)" : "translate(-50%, 0)",
      }}
      onMouseDown={(e) => {
        // Prevent clicking inside toolbar from losing cursor selection
        e.stopPropagation();
      }}
    >
      {/* 1. COMPACT INLINE AI POLISH INPUT BAR */}
      {isAiPolishOpen ? (
        <div
          className="bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-strong)] shadow-[0_20px_50px_rgba(24,23,21,0.16)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.7)] rounded-xl p-3 text-[var(--text-primary)] text-xs w-[360px] sm:w-[420px] transition-all duration-150"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-ink)]" />
              <span className="font-sans font-semibold text-[var(--text-primary)] text-sm tracking-tight">
                {isKo ? "AI 다듬기" : "AI Polish"}
              </span>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                · {getFieldBadgeLabel()}
              </span>
            </div>

            <IconButton
              type="button"
              size="xs"
              onClick={handleCloseAiPolish}
              title={isKo ? "닫기 (Esc)" : "Close (Esc)"}
              aria-label={isKo ? "닫기" : "Close"}
            >
              <X className="w-3.5 h-3.5" />
            </IconButton>
          </div>

          {/* Selected Quote Preview */}
          {targetInfo?.selectedText && (
            <div className="mb-2 px-2.5 py-1.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-secondary)] italic truncate">
              "{targetInfo.selectedText}"
            </div>
          )}

          {/* Compact Inline Input */}
          <div className="relative flex items-center mb-2">
            <Input
              ref={inputRef}
              type="text"
              surface="canvas"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmitPolish();
                }
              }}
              placeholder={
                isKo
                  ? "요청사항 (예: 더 간결하게, 임원 보고 어조로, 수치 강조)..."
                  : "Instructions (e.g. Make concise, executive tone, emphasize KPIs)..."
              }
              disabled={isPolishing}
              className="pr-20"
            />
            <Button
              type="button"
              variant="primary"
              size="xs"
              onClick={() => handleSubmitPolish()}
              disabled={isPolishing}
              className="absolute right-1"
              title={isKo ? "Enter 키로 다듬기 실행" : "Press Enter to polish"}
              icon={
                isPolishing ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Send className="w-3 h-3" />
                )
              }
            >
              {isPolishing ? (isKo ? "정제 중..." : "Polishing...") : isKo ? "적용" : "Apply"}
            </Button>
          </div>

          {/* Quick Preset Chips */}
          <div className="flex flex-wrap items-center gap-1.5 mb-2">
            {(isKo
              ? [
                  { label: "더 간결하게", inst: "핵심만 남기고 가장 간결하고 명확하게 압축하세요." },
                  { label: "임원 보고용", inst: "격식 있는 C-레벨 임원 및 외교 브리핑 어조로 다듬으세요." },
                  { label: "설득력 강화", inst: "임팩트와 청중 설득력을 극대화하여 표현하세요." },
                  { label: "실행 중심", inst: "명확한 액션 아이템과 실행 중심의 능동적 표현으로 변경하세요." },
                ]
              : [
                  { label: "More Concise", inst: "Compress to the sharpest, most concise core message." },
                  { label: "Executive Tone", inst: "Refine for a formal C-level executive briefing tone." },
                  { label: "High Impact", inst: "Strengthen persuasive clarity and executive impact." },
                  { label: "Action-Oriented", inst: "Rewrite into crisp, active action-oriented phrasing." },
                ]
            ).map((preset) => (
              <button
                key={preset.label}
                onClick={() => handleApplyPreset(preset.inst)}
                disabled={isPolishing}
                className="px-2 py-0.5 rounded text-[10px] bg-[var(--bg-subtle)] hover:bg-[var(--hover-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)] transition cursor-pointer whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Tone Selector & Footer info */}
          <div className="flex items-center justify-between pt-1.5 border-t border-[var(--border-hairline)] text-[10px] text-[var(--text-muted)]">
            <div className="flex items-center space-x-1">
              <span className="text-[var(--text-muted)]">{isKo ? "어조:" : "Tone:"}</span>
              <Select
                uiSize="xs"
                surface="canvas"
                value={selectedTone}
                onChange={(e) => setSelectedTone(e.target.value)}
                disabled={isPolishing}
              >
                <option value="quiet-luxury">{isKo ? "조용한 럭셔리 및 외교" : "Quiet Luxury"}</option>
                <option value="consulting">{isKo ? "전략 컨설팅" : "McKinsey Consulting"}</option>
                <option value="startup-pitch">{isKo ? "스타트업 피치" : "Startup Pitch"}</option>
                <option value="academic">{isKo ? "학술 및 외교" : "Academic & Diploma"}</option>
              </Select>
            </div>

            <span className="text-[var(--text-muted)]">
              {isKo ? "Enter 적용 · Esc 닫기" : "Enter apply · Esc close"}
            </span>
          </div>
        </div>
      ) : (
        /* 2. STANDARD FLOATING FORMATTING TOOLBAR */
        <div className="flex items-center space-x-1 bg-[var(--bg-surface)]/95 backdrop-blur-md border border-[var(--border-strong)] shadow-xl dark:shadow-2xl rounded-xl px-2 py-1 text-[var(--text-primary)] text-xs">
          {/* AI POLISH BUTTON */}
          <Button
            type="button"
            variant="accent"
            size="xs"
            onClick={handleOpenAiPolish}
            className="border-transparent"
            icon={<Sparkles className="w-3.5 h-3.5" strokeWidth={1.5} />}
            tooltip={isKo ? "선택 텍스트 AI 다듬기" : "AI Polish selected text"}
          >
            {isKo ? "AI 다듬기" : "AI Polish"}
          </Button>

          <div className="w-px h-4 bg-[var(--border-hairline)] mx-0.5" />

          {/* Bold & Italic */}
          <IconButton
            type="button"
            size="sm"
            onClick={onBold}
            tooltip={isKo ? "굵게" : "Bold"}
            shortcut="⌘B"
            aria-label={isKo ? "굵게" : "Bold"}
          >
            <Bold className="w-3.5 h-3.5" strokeWidth={1.5} />
          </IconButton>
          <IconButton
            type="button"
            size="sm"
            onClick={onItalic}
            tooltip={isKo ? "기울임" : "Italic"}
            shortcut="⌘I"
            aria-label={isKo ? "기울임" : "Italic"}
          >
            <Italic className="w-3.5 h-3.5" strokeWidth={1.5} />
          </IconButton>

          <div className="w-px h-4 bg-[var(--border-hairline)] mx-0.5" />

          {/* Alignments */}
          <IconButton
            type="button"
            size="sm"
            onClick={() => onAlign("left")}
            tooltip={isKo ? "좌측 정렬" : "Align Left"}
            aria-label={isKo ? "좌측 정렬" : "Align Left"}
          >
            <AlignLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
          </IconButton>
          <IconButton
            type="button"
            size="sm"
            onClick={() => onAlign("center")}
            tooltip={isKo ? "가운데 정렬" : "Align Center"}
            aria-label={isKo ? "가운데 정렬" : "Align Center"}
          >
            <AlignCenter className="w-3.5 h-3.5" strokeWidth={1.5} />
          </IconButton>
          <IconButton
            type="button"
            size="sm"
            onClick={() => onAlign("right")}
            tooltip={isKo ? "우측 정렬" : "Align Right"}
            aria-label={isKo ? "우측 정렬" : "Align Right"}
          >
            <AlignRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </IconButton>

          <div className="w-px h-4 bg-[var(--border-hairline)] mx-0.5" />

          {/* Color Picker */}
          <div className="relative flex items-center">
            <IconButton
              type="button"
              size="sm"
              active={showColorPicker}
              hasDropdown
              onClick={() => setShowColorPicker(!showColorPicker)}
              tooltip={isKo ? "텍스트 색상" : "Text Color"}
              aria-label={isKo ? "텍스트 색상" : "Text Color"}
              aria-expanded={showColorPicker}
            >
              <Palette className="w-3.5 h-3.5" strokeWidth={1.5} />
            </IconButton>
            {showColorPicker && (
              <PopoverSurface
                padding="none"
                className="absolute top-full left-0 mt-2 p-1.5 rounded-lg flex space-x-1"
              >
                {colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      onColorChange(c);
                      setShowColorPicker(false);
                    }}
                    className="w-5 h-5 rounded-sm border border-[var(--border-strong)] hover:scale-110 transition cursor-pointer"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </PopoverSurface>
            )}
          </div>

          {/* Translate Button */}
          {onTranslate && (
            <>
              <div className="w-px h-4 bg-[var(--border-hairline)] mx-0.5" />
              <Button
                type="button"
                variant="subtle"
                size="xs"
                onClick={onTranslate}
                className="border-[var(--border-hairline)]"
                icon={<Languages className="w-3.5 h-3.5" strokeWidth={1.5} />}
                tooltip={isKo ? "선택 텍스트 번역" : "Translate selection"}
              >
                {isKo ? "번역" : "Translate"}
              </Button>
            </>
          )}
        </div>
      )}
    </div>,
    document.body
  );
};
