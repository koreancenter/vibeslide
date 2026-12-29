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
  Orbit,
  SlidersHorizontal,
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
  containerRef?: React.RefObject<HTMLElement | null>;
}

export const FloatingToolbar: React.FC<FloatingToolbarProps> = ({
  onBold,
  onItalic,
  onAlign,
  onColorChange,
  onTranslate,
  onPolishElement,
  currentTone = "quiet-luxury",
  containerRef,
}) => {
  const { activeModals } = useModalContext();
  const { language } = useSlideContext();
  const isKo = language === "ko";
  const hasOpenModal = Array.from(activeModals).some((m) => m !== "aiPromptBar");
  const [position, setPosition] = useState<{ top: number; left: number; placeAbove: boolean } | null>(null);
  const [openMenu, setOpenMenu] = useState<"align" | "color" | null>(null);

  // AI Polish Inline Input Bar State
  const [isAiPolishOpen, setIsAiPolishOpen] = useState(false);
  const [showPolishOptions, setShowPolishOptions] = useState(false);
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
        setOpenMenu(null);
        setTargetInfo(null);
        return;
      }

      const selectedText = selection.toString().trim();
      if (!selectedText) {
        setPosition(null);
        setOpenMenu(null);
        setTargetInfo(null);
        return;
      }

      // Verify that selection is inside this toolbar's owning canvas (if provided) or an editable slide field
      const anchor = selection.anchorNode;
      const anchorEl = anchor instanceof HTMLElement ? anchor : anchor?.parentElement;
      const ownerEl = containerRef?.current;
      if (ownerEl && (!anchorEl || !ownerEl.contains(anchorEl))) {
        setPosition(null);
        setOpenMenu(null);
        setTargetInfo(null);
        return;
      }

      const isInsideCanvas = Boolean(
        anchorEl?.closest("#viewport-container") ||
        anchorEl?.closest(".group\\/canvas") ||
        anchorEl?.isContentEditable ||
        anchorEl?.getAttribute("contenteditable") === "true" ||
        anchorEl?.closest("[data-field-type]")
      );

      if (!isInsideCanvas) {
        setPosition(null);
        setOpenMenu(null);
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
    setOpenMenu(null);
    setShowPolishOptions(false);
    setIsAiPolishOpen(true);
  };

  const handleCloseAiPolish = () => {
    setIsAiPolishOpen(false);
    setShowPolishOptions(false);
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
          className="sb-glass-modal rounded-xl p-3 text-[var(--text-primary)] text-xs w-[340px] sm:w-[380px] transition-all duration-150"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Compact Header */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Orbit className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" strokeWidth={1.5} />
              <span className="font-sans font-semibold text-[var(--text-primary)] text-xs tracking-tight">
                {isKo ? "AI 다듬기" : "AI Polish"}
              </span>
              <span className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                · {getFieldBadgeLabel()}
              </span>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <IconButton
                type="button"
                size="xs"
                active={showPolishOptions}
                onClick={() => setShowPolishOptions((v) => !v)}
                title={isKo ? "프리셋 및 어조 옵션" : "Presets & tone options"}
                aria-label={isKo ? "프리셋 및 어조 옵션" : "Presets & tone options"}
                aria-expanded={showPolishOptions}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />
              </IconButton>
              <IconButton
                type="button"
                size="xs"
                onClick={handleCloseAiPolish}
                title={isKo ? "닫기 (Esc)" : "Close (Esc)"}
                aria-label={isKo ? "닫기" : "Close"}
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
              </IconButton>
            </div>
          </div>

          {/* Compact Inline Input */}
          <div className="relative flex items-center">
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
                  ? "요청사항 입력 (Enter로 바로 적용)..."
                  : "Describe edit (Enter to apply)..."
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

          {/* Progressive Disclosure: Secondary Presets & Tone Controls */}
          {showPolishOptions && (
            <div className="mt-2.5 pt-2.5 border-t border-[var(--border-hairline)] space-y-2 animate-fadeIn">
              <div className="flex flex-wrap items-center gap-1">
                {(isKo
                  ? [
                      { label: "더 간결하게", inst: "핵심만 남기고 가장 간결하고 명확하게 압축하세요." },
                      { label: "임원 보고용", inst: "격식 있는 C-레벨 임원 브리핑 어조로 다듬으세요." },
                      { label: "설득력 강화", inst: "임팩트와 청중 설득력을 극대화하여 표현하세요." },
                      { label: "실행 중심", inst: "명확한 액션 아이템과 실행 중심의 능동적 표현으로 변경하세요." },
                    ]
                  : [
                      { label: "Concise", inst: "Compress to the sharpest, most concise core message." },
                      { label: "Executive", inst: "Refine for a formal C-level executive briefing tone." },
                      { label: "High Impact", inst: "Strengthen persuasive clarity and executive impact." },
                      { label: "Actionable", inst: "Rewrite into crisp, active action-oriented phrasing." },
                    ]
                ).map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleApplyPreset(preset.inst)}
                    disabled={isPolishing}
                    className="px-2 py-0.5 rounded text-[10px] bg-[var(--bg-canvas)] hover:bg-[var(--hover-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)] transition cursor-pointer whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                <div className="flex items-center gap-1.5">
                  <span>{isKo ? "어조:" : "Tone:"}</span>
                  <Select
                    uiSize="xs"
                    surface="canvas"
                    value={selectedTone}
                    onChange={(e) => setSelectedTone(e.target.value)}
                    disabled={isPolishing}
                  >
                    <option value="quiet-luxury">{isKo ? "절제된 미니멀" : "Refined Minimal"}</option>
                    <option value="consulting">{isKo ? "전략 컨설팅" : "Executive Strategy"}</option>
                    <option value="startup-pitch">{isKo ? "투자 피치" : "Investor Pitch"}</option>
                    <option value="academic">{isKo ? "리서치·학술" : "Research & Academic"}</option>
                  </Select>
                </div>

                <span>{isKo ? "Esc 닫기" : "Esc close"}</span>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* 2. COMPACT CONTEXT-SENSITIVE FLOATING TOOLBAR */
        <div className="sb-glass-modal flex items-center gap-0.5 rounded-lg px-1.5 py-1 text-[var(--text-primary)] text-xs">
          {onPolishElement && (
            <>
              <Button
                type="button"
                variant="subtle"
                size="xs"
                onClick={handleOpenAiPolish}
                className="px-2"
                icon={<Orbit className="w-3.5 h-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />}
                tooltip={isKo ? "선택 텍스트 AI 다듬기" : "AI Polish selected text"}
              >
                {isKo ? "다듬기" : "AI"}
              </Button>
              <div className="w-px h-4 bg-[var(--border-hairline)] mx-0.5" />
            </>
          )}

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

          {/* Alignment Popover */}
          <div className="relative flex items-center">
            <IconButton
              type="button"
              size="sm"
              active={openMenu === "align"}
              hasDropdown
              onClick={() => setOpenMenu((m) => (m === "align" ? null : "align"))}
              tooltip={isKo ? "텍스트 정렬" : "Alignment"}
              aria-label={isKo ? "텍스트 정렬" : "Alignment"}
              aria-expanded={openMenu === "align"}
            >
              <AlignLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            </IconButton>
            {openMenu === "align" && (
              <PopoverSurface
                padding="none"
                className="absolute top-full left-0 mt-1.5 p-1 rounded-lg flex items-center gap-0.5"
              >
                <IconButton
                  type="button"
                  size="sm"
                  onClick={() => {
                    onAlign("left");
                    setOpenMenu(null);
                  }}
                  tooltip={isKo ? "좌측 정렬" : "Align Left"}
                  aria-label={isKo ? "좌측 정렬" : "Align Left"}
                >
                  <AlignLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                </IconButton>
                <IconButton
                  type="button"
                  size="sm"
                  onClick={() => {
                    onAlign("center");
                    setOpenMenu(null);
                  }}
                  tooltip={isKo ? "가운데 정렬" : "Align Center"}
                  aria-label={isKo ? "가운데 정렬" : "Align Center"}
                >
                  <AlignCenter className="w-3.5 h-3.5" strokeWidth={1.5} />
                </IconButton>
                <IconButton
                  type="button"
                  size="sm"
                  onClick={() => {
                    onAlign("right");
                    setOpenMenu(null);
                  }}
                  tooltip={isKo ? "우측 정렬" : "Align Right"}
                  aria-label={isKo ? "우측 정렬" : "Align Right"}
                >
                  <AlignRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </IconButton>
              </PopoverSurface>
            )}
          </div>

          {/* Color Picker */}
          <div className="relative flex items-center">
            <IconButton
              type="button"
              size="sm"
              active={openMenu === "color"}
              hasDropdown
              onClick={() => setOpenMenu((m) => (m === "color" ? null : "color"))}
              tooltip={isKo ? "텍스트 색상" : "Text Color"}
              aria-label={isKo ? "텍스트 색상" : "Text Color"}
              aria-expanded={openMenu === "color"}
            >
              <Palette className="w-3.5 h-3.5" strokeWidth={1.5} />
            </IconButton>
            {openMenu === "color" && (
              <PopoverSurface
                padding="none"
                className="absolute top-full left-0 mt-1.5 p-1.5 rounded-lg flex space-x-1"
              >
                {colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      onColorChange(c);
                      setOpenMenu(null);
                    }}
                    className="w-5 h-5 rounded-sm border border-[var(--border-strong)] hover:scale-110 transition cursor-pointer"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </PopoverSurface>
            )}
          </div>

          {/* Translate Icon Action */}
          {onTranslate && (
            <>
              <div className="w-px h-4 bg-[var(--border-hairline)] mx-0.5" />
              <IconButton
                type="button"
                size="sm"
                onClick={onTranslate}
                tooltip={isKo ? "선택 텍스트 번역" : "Translate selection"}
                aria-label={isKo ? "선택 텍스트 번역" : "Translate selection"}
              >
                <Languages className="w-3.5 h-3.5" strokeWidth={1.5} />
              </IconButton>
            </>
          )}
        </div>
      )}
    </div>,
    document.body
  );
};
