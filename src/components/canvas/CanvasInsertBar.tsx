import React, { useState, useRef, useEffect } from "react";
import {
  Type,
  Square,
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
  Layers,
  X,
  Sparkles,
  GitCommitHorizontal,
  Spline,
  Minus,
  LayoutTemplate,
  Wand2,
  Check,
  ChevronUp,
  ShieldCheck,
} from "lucide-react";
import {
  CanvasConnectorType,
  CanvasElement,
  CanvasShapeStylePreset,
  CanvasShapeVariant,
} from "../../types";
import { useSlideContext } from "../../context/SlideContext";
import { useModalContext } from "../../context/ModalContext";
import { ShapePicker } from "../ShapePicker";
import { buildShapePresetStyle } from "./shapeRenderUtils";
import {
  SLIDE_LAYOUT_OPTIONS,
  SLIDE_TRANSITION_OPTIONS,
  getSlideLayoutLabel,
  renderLayoutMiniWireframe,
} from "../editor/wireframeHelpers";
import { Z_LAYERS } from "../../utils/zLayers";
import { PopoverSurface, PopoverSectionLabel } from "../ui/PopoverSurface";
import { Button, IconButton } from "../ui/Button";
import { Input } from "../ui/FormControls";
import { Tooltip } from "../ui/Tooltip";

const LOCAL_VISUAL_PRESETS = [
  { label: "Strategic Abstract", labelKo: "전략 추상 그래픽", url: "/assets/aistudio/image_0b70fffe.png" },
  { label: "Executive Visual", labelKo: "임원 보고 비주얼", url: "/assets/aistudio/image_5a5a04f4.png" },
  { label: "Architecture Frame", labelKo: "아키텍처 프레임", url: "/assets/aistudio/image_696882c7.png" },
  { label: "Data Visual", labelKo: "데이터 비주얼", url: "/assets/aistudio/image_790b36ed.png" },
];

export const CanvasInsertBar: React.FC = () => {
  const {
    activeSlide,
    displayedTheme,
    handleUpdateSlide,
    selectedOverlayId,
    setSelectedOverlayId,
    connectorDraft,
    setConnectorDraft,
    triggerToast,
    language,
    handleLayoutChange,
    handleTransitionChange,
    handleAutoSelectLayout,
    handleApplyTransitionToAll,
    setHoverTransition,
    constitution,
  } = useSlideContext();
  const { openModal, toggleModal, isModalOpen } = useModalContext();
  const isAiPromptOpen = isModalOpen("aiPromptBar");

  const [openMenu, setOpenMenu] = useState<"shape" | "image" | "connector" | "design" | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const barRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isKo = language === "ko";

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (!connectorDraft?.active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setConnectorDraft(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [connectorDraft?.active, setConnectorDraft]);

  if (!activeSlide) return null;

  const existingElements = activeSlide.overlayElements || [];
  const connectableCount = existingElements.filter((el) => el.type !== "connector").length;

  const getNextZIndex = () => {
    const maxZ = existingElements.reduce((m, el) => Math.max(m, el.zIndex), 0);
    return maxZ + 1;
  };

  const insertElement = (newEl: CanvasElement, actionDesc: string) => {
    const updatedSlide = {
      ...activeSlide,
      overlayElements: [...existingElements, newEl],
    };
    handleUpdateSlide(updatedSlide, true, actionDesc);
    setSelectedOverlayId(newEl.id);
    setOpenMenu(null);
  };

  const handleAddTextBox = () => {
    setConnectorDraft(null);
    const offset = (existingElements.length % 5) * 2.5;
    const el: CanvasElement = {
      id: `ov_txt_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type: "text",
      x: 12 + offset,
      y: 18 + offset,
      width: 34,
      height: 16,
      rotation: 0,
      zIndex: getNextZIndex(),
      content: isKo ? "텍스트를 입력하세요" : "Click to edit text",
      style: {
        backgroundColor: "rgba(15, 23, 42, 0.82)",
        borderColor: displayedTheme.accentColor || "#3b82f6",
        borderWidth: 1,
        borderRadius: 8,
        color: "#f8fafc",
        fontSize: 16,
        fontWeight: "semibold",
        textAlign: "left",
        opacity: 1,
      },
    };
    insertElement(el, "Insert Free-form Text Box");
    triggerToast(isKo ? "텍스트 상자가 캔버스에 추가되었습니다." : "Text box added to canvas.");
  };

  const handleAddShape = (variant: CanvasShapeVariant, preset: CanvasShapeStylePreset) => {
    setConnectorDraft(null);
    const offset = (existingElements.length % 5) * 2.5;
    const isLine = variant === "line";
    const isCircle = variant === "circle";
    const isDiamond = variant === "diamond";
    const isTriangle = variant === "triangle";
    const isPill = variant === "pill";
    const isVerticalArrow = variant === "arrow-up" || variant === "arrow-down";
    const isHorizontalArrow =
      variant === "arrow-right" || variant === "arrow-left" || variant === "arrow-bidirectional";

    let width = 22;
    let height = 22;
    if (isLine) {
      width = 32;
      height = 2.5;
    } else if (isCircle || isDiamond || isTriangle) {
      width = 16;
      height = 28;
    } else if (isPill) {
      width = 24;
      height = 9;
    } else if (isHorizontalArrow) {
      width = 22;
      height = 14;
    } else if (isVerticalArrow) {
      width = 11;
      height = 28;
    } else if (variant === "callout") {
      width = 26;
      height = 22;
    }

    const presetStyle = buildShapePresetStyle(preset, displayedTheme, isLine);

    const el: CanvasElement = {
      id: `ov_shp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type: "shape",
      x: 34 + offset,
      y: 34 + offset,
      width,
      height,
      rotation: 0,
      zIndex: getNextZIndex(),
      content: isPill ? (isKo ? "핵심 포인트" : "Key Highlight") : "",
      style: {
        borderRadius:
          isCircle || isPill ? 9999 : variant === "rounded" ? 14 : 4,
        fontSize: 13,
        fontWeight: "semibold",
        textAlign: "center",
        shapeVariant: variant,
        ...presetStyle,
      },
    };
    insertElement(el, `Insert Shape (${variant}, ${preset})`);
    triggerToast(isKo ? "도형이 캔버스에 추가되었습니다." : "Shape added to canvas.");
  };

  const handleStartConnectorMode = (connectorType: CanvasConnectorType) => {
    setOpenMenu(null);
    if (connectableCount < 2) {
      triggerToast(
        isKo
          ? "연결선을 그리려면 캔버스에 최소 2개의 개체(도형/아이콘/텍스트)를 추가하세요."
          : "Add at least 2 elements (shapes, icons, or boxes) on the canvas to connect them."
      );
      return;
    }
    setSelectedOverlayId(null);
    setConnectorDraft({
      active: true,
      connectorType,
      sourceId: null,
    });
  };

  const handleAddImageUrl = (url: string) => {
    setConnectorDraft(null);
    const cleanUrl = url.trim();
    if (!cleanUrl) return;
    const offset = (existingElements.length % 5) * 2.5;
    const el: CanvasElement = {
      id: `ov_img_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type: "image",
      x: 56 - offset,
      y: 22 + offset,
      width: 30,
      height: 36,
      rotation: 0,
      zIndex: getNextZIndex(),
      content: cleanUrl,
      style: {
        backgroundColor: "transparent",
        borderColor: "rgba(255,255,255,0.18)",
        borderWidth: 1,
        borderRadius: 10,
        objectFit: "cover",
        opacity: 1,
        boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
      },
    };
    insertElement(el, "Insert Free-form Image");
    setImageUrlInput("");
    triggerToast(isKo ? "이미지가 캔버스에 추가되었습니다." : "Image added to canvas.");
  };

  const handleUploadImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === "string") {
        handleAddImageUrl(result);
      }
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const railButtonClass = (active: boolean) =>
    `group flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
      active
        ? "bg-[var(--accent-tint)] text-[var(--accent-ink)]"
        : "bg-transparent hover:bg-[var(--hover-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
    }`;

  return (
    <div className={`relative h-0 ${Z_LAYERS.floating} flex justify-center pointer-events-none select-none`}>
      <div
        ref={barRef}
        className="pointer-events-auto absolute bottom-3 max-w-[calc(100vw-24px)] bg-[var(--bg-surface)]/95 backdrop-blur-md border border-[var(--border-strong)] rounded-xl shadow-[0_12px_36px_-10px_rgba(24,23,21,0.16)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.65)] px-1.5 py-1 flex items-center gap-1 text-xs text-[var(--text-secondary)]"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleUploadImageFile}
          className="hidden"
        />

        {/* Insert Text Box */}
        <IconButton
          type="button"
          id="btn-insert-overlay-text"
          size="md"
          onClick={handleAddTextBox}
          tooltip={isKo ? "텍스트 상자" : "Text Box"}
          aria-label={isKo ? "텍스트 상자 추가" : "Insert Text Box"}
        >
          <Type className="w-4 h-4" strokeWidth={1.5} />
        </IconButton>

        {/* Vector Shape Library */}
        <div className="relative flex items-center">
          <IconButton
            type="button"
            id="btn-insert-overlay-shape"
            size="md"
            active={openMenu === "shape"}
            hasDropdown
            onClick={() => setOpenMenu((m) => (m === "shape" ? null : "shape"))}
            tooltip={isKo ? "도형" : "Shapes"}
            aria-label={isKo ? "도형 라이브러리" : "Shape Library"}
            aria-expanded={openMenu === "shape"}
          >
            <Square className="w-4 h-4" strokeWidth={1.5} />
          </IconButton>

          {openMenu === "shape" && (
            <ShapePicker
              theme={displayedTheme}
              isKo={isKo}
              onSelectShape={handleAddShape}
              onClose={() => setOpenMenu(null)}
            />
          )}
        </div>

        {/* Searchable Vector Icon Studio */}
        <IconButton
          type="button"
          id="btn-insert-overlay-icon"
          size="md"
          onClick={() => {
            setOpenMenu(null);
            setConnectorDraft(null);
            openModal("iconStudio");
          }}
          tooltip={isKo ? "아이콘 스튜디오" : "Icon Studio"}
          aria-label={isKo ? "아이콘 스튜디오 열기" : "Open Icon Studio"}
        >
          <Sparkles className="w-4 h-4" strokeWidth={1.5} />
        </IconButton>

        {/* Smart Connectors */}
        <div className="relative flex items-center">
          <IconButton
            type="button"
            id="btn-insert-overlay-connector"
            size="md"
            active={Boolean(connectorDraft?.active) || openMenu === "connector"}
            hasDropdown
            onClick={() => {
              if (connectorDraft?.active) {
                setConnectorDraft(null);
              } else {
                setOpenMenu((m) => (m === "connector" ? null : "connector"));
              }
            }}
            tooltip={
              connectorDraft?.active
                ? isKo
                  ? "연결선 그리기 취소"
                  : "Cancel Connector"
                : isKo
                ? "연결선"
                : "Connector"
            }
            aria-label={isKo ? "두 개체를 연결하는 연결선" : "Connect 2 elements"}
            aria-expanded={openMenu === "connector"}
          >
            <GitCommitHorizontal className="w-4 h-4" strokeWidth={1.5} />
          </IconButton>

          {openMenu === "connector" && (
            <PopoverSurface padding="none" className="absolute left-0 bottom-full mb-2 w-52 p-1.5 space-y-1">
              <PopoverSectionLabel className="px-2.5">
                {isKo ? "연결선 유형 선택" : "Connect Two Canvas Elements"}
              </PopoverSectionLabel>
              <button
                type="button"
                id="btn-connector-straight"
                onClick={() => handleStartConnectorMode("straight")}
                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--hover-surface)] text-[var(--text-primary)] flex items-center gap-2 cursor-pointer text-[11px] transition-colors"
              >
                <Minus className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <div>
                  <div className="font-medium">{isKo ? "직선 연결선" : "Straight Arrow"}</div>
                  <div className="text-[10px] text-[var(--text-muted)]">
                    {isKo ? "두 개체를 직선으로 연결" : "Direct node-to-node link"}
                  </div>
                </div>
              </button>
              <button
                type="button"
                id="btn-connector-elbow"
                onClick={() => handleStartConnectorMode("elbow")}
                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--hover-surface)] text-[var(--text-primary)] flex items-center gap-2 cursor-pointer text-[11px] transition-colors"
              >
                <Spline className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <div>
                  <div className="font-medium">{isKo ? "꺾은선 연결선" : "Elbow Orthogonal"}</div>
                  <div className="text-[10px] text-[var(--text-muted)]">
                    {isKo ? "직각 순서도 경로 연결" : "Clean 90° flowchart route"}
                  </div>
                </div>
              </button>
            </PopoverSurface>
          )}
        </div>

        {/* Insert Image Dropdown */}
        <div className="relative flex items-center">
          <IconButton
            type="button"
            id="btn-insert-overlay-image"
            size="md"
            active={openMenu === "image"}
            hasDropdown
            onClick={() => setOpenMenu((m) => (m === "image" ? null : "image"))}
            tooltip={isKo ? "이미지" : "Image"}
            aria-label={isKo ? "이미지 추가" : "Insert Image"}
            aria-expanded={openMenu === "image"}
          >
            <ImageIcon className="w-4 h-4" strokeWidth={1.5} />
          </IconButton>

          {openMenu === "image" && (
            <PopoverSurface padding="panel" className="absolute left-0 bottom-full mb-2 w-72 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                  {isKo ? "캔버스 이미지 추가" : "Insert Image Object"}
                </span>
                <IconButton
                  type="button"
                  size="xs"
                  onClick={() => setOpenMenu(null)}
                  aria-label={isKo ? "닫기" : "Close"}
                >
                  <X className="w-3.5 h-3.5" />
                </IconButton>
              </div>

              <Button
                type="button"
                variant="subtle"
                size="sm"
                icon={<Upload className="w-3.5 h-3.5" />}
                onClick={() => fileInputRef.current?.click()}
                className="w-full"
              >
                {isKo ? "파일 업로드..." : "Upload from Device..."}
              </Button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddImageUrl(imageUrlInput);
                }}
                className="flex items-center gap-1.5"
              >
                <Input
                  type="url"
                  uiSize="sm"
                  surface="canvas"
                  leadingIcon={<LinkIcon className="w-3 h-3" />}
                  wrapperClassName="flex-1"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="https://..."
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={!imageUrlInput.trim()}
                >
                  {isKo ? "추가" : "Add"}
                </Button>
              </form>

              <div className="pt-2 border-t border-[var(--border-hairline)]">
                <div className="text-[10px] text-[var(--text-muted)] mb-1.5">
                  {isKo ? "로컬 에셋 프리셋" : "Quick Assets"}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {LOCAL_VISUAL_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => handleAddImageUrl(preset.url)}
                      className="text-left p-1.5 rounded-lg bg-[var(--bg-canvas)] hover:bg-[var(--hover-surface)] border border-[var(--border-hairline)] text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] truncate cursor-pointer transition"
                    >
                      {isKo ? preset.labelKo : preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </PopoverSurface>
          )}
        </div>

        <div className="w-px h-4 bg-[var(--border-hairline)] mx-1 shrink-0" />

        {/* Slide Layout & Transition Popover */}
        <div className="relative flex items-center">
          <Tooltip
            label={isKo ? "슬라이드 레이아웃 및 화면 전환" : "Slide Layout & Transition"}
            side="top"
          >
            <button
              type="button"
              id="btn-canvas-layout-transition"
              onClick={() => setOpenMenu((m) => (m === "design" ? null : "design"))}
              className={railButtonClass(openMenu === "design")}
              aria-label={isKo ? "슬라이드 레이아웃 및 화면 전환" : "Slide Layout & Transition"}
              aria-expanded={openMenu === "design"}
            >
              <LayoutTemplate
                className={`w-3.5 h-3.5 transition-colors ${
                  openMenu === "design"
                    ? "text-[var(--accent-ink)]"
                    : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                }`}
                strokeWidth={1.5}
              />
              <span className="max-w-[110px] truncate">
                {getSlideLayoutLabel(activeSlide.layout, isKo)}
              </span>
              <ChevronUp className="w-3 h-3 text-[var(--text-muted)]" strokeWidth={1.5} />
            </button>
          </Tooltip>

          {openMenu === "design" && (
            <PopoverSurface
              padding="panel"
              className="absolute left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 bottom-full mb-2 w-[360px] space-y-3.5"
            >
              {/* Layout Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                    {isKo ? "슬라이드 레이아웃" : "Slide Layout"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      handleAutoSelectLayout();
                      setOpenMenu(null);
                    }}
                    className="text-[11px] font-medium text-[var(--accent-ink)] hover:opacity-80 flex items-center gap-1 cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>{isKo ? "AI 자동 추천" : "AI Auto"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5 max-h-52 overflow-y-auto pr-0.5 custom-scrollbar">
                  {SLIDE_LAYOUT_OPTIONS.map((opt) => {
                    const isSelected = activeSlide.layout === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          handleLayoutChange(opt.id);
                          setOpenMenu(null);
                        }}
                        className={`p-2 rounded-lg border text-left transition cursor-pointer flex flex-col gap-1.5 ${
                          isSelected
                            ? "bg-[var(--accent-tint)] border-[var(--accent-ink)] text-[var(--text-primary)]"
                            : "bg-[var(--bg-canvas)] hover:bg-[var(--hover-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          {renderLayoutMiniWireframe(opt.id, false)}
                          {isSelected && <Check className="w-3 h-3 text-[var(--accent-ink)] shrink-0" />}
                        </div>
                        <span className="text-[10px] font-medium truncate">
                          {isKo ? opt.labelKo : opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Transition Section */}
              <div className="pt-2.5 border-t border-[var(--border-hairline)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                    {isKo ? "화면 전환 효과" : "Transition"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      handleApplyTransitionToAll();
                      setOpenMenu(null);
                    }}
                    className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition"
                  >
                    {isKo ? "전체 슬라이드에 적용" : "Apply to All"}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {SLIDE_TRANSITION_OPTIONS.map((tr) => {
                    const isSelected = (activeSlide.transition || "fade") === tr.id;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onMouseEnter={() => setHoverTransition(tr.id)}
                        onMouseLeave={() => setHoverTransition(null)}
                        onClick={() => {
                          handleTransitionChange(tr.id);
                          setHoverTransition(null);
                          setOpenMenu(null);
                        }}
                        className={`px-2 py-1.5 rounded-md border text-[11px] font-medium transition cursor-pointer ${
                          isSelected
                            ? "bg-[var(--accent-tint)] border-[var(--accent-ink)] text-[var(--accent-ink)]"
                            : "bg-[var(--bg-canvas)] hover:bg-[var(--hover-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {isKo ? tr.labelKo : tr.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </PopoverSurface>
          )}
        </div>

        {/* Universal AI Prompt Floating Window Toggle */}
        <Tooltip
          label={isKo ? "AI 프롬프트 창 열기/닫기" : "Toggle AI Prompt"}
          shortcut="⌘K"
          side="top"
        >
          <button
            type="button"
            id="btn-canvas-ai-prompt"
            onClick={() => {
              setOpenMenu(null);
              toggleModal("aiPromptBar");
            }}
            className={`group flex items-center gap-1.5 h-8 px-2.5 rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 text-[11px] font-medium ${
              isAiPromptOpen
                ? "bg-[var(--accent-solid)] text-white"
                : "bg-[var(--accent-tint)] hover:opacity-90 text-[var(--accent-ink)]"
            }`}
            aria-label={isKo ? "AI 프롬프트 창 열기/닫기" : "Toggle Floating AI Prompt Window"}
          >
            <Wand2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>AI</span>
            <kbd className={`text-[10px] font-mono ${isAiPromptOpen ? "text-white/80" : "opacity-75"}`}>⌘K</kbd>
          </button>
        </Tooltip>

        {/* Active Smart Connector Instruction Indicator */}
        {connectorDraft?.active && (
          <div className="ml-1 pl-2 border-l border-[var(--border-hairline)] text-[var(--accent-ink)] text-[11px] flex items-center gap-2 whitespace-nowrap shrink-0 animate-fadeIn">
            <span>
              {connectorDraft.sourceId
                ? isKo
                  ? "대상 개체 클릭"
                  : "Click target"
                : isKo
                ? "시작 개체 클릭"
                : "Click source"}
            </span>
            <button
              type="button"
              onClick={() =>
                setConnectorDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        connectorType: prev.connectorType === "straight" ? "elbow" : "straight",
                      }
                    : null
                )
              }
              className="px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[10px] font-mono text-[var(--text-primary)] cursor-pointer"
              title={isKo ? "연결선 경로 전환" : "Switch connector routing"}
            >
              {connectorDraft.connectorType === "straight"
                ? isKo
                  ? "직선"
                  : "Straight"
                : isKo
                ? "꺾은선"
                : "Elbow"}
            </button>
          </div>
        )}

        {/* Quiet Icon-Standardized Metadata (Rules / Object Count / Deselect) */}
        {(constitution?.enabled || existingElements.length > 0 || selectedOverlayId) && (
          <div className="hidden md:flex items-center gap-1 pl-1.5 ml-0.5 border-l border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0">
            {constitution?.enabled && (
              <IconButton
                type="button"
                id="nav-badge-constitution"
                size="sm"
                active
                onClick={() => openModal("constitution")}
                tooltip={
                  isKo
                    ? constitution.attachedFileName
                      ? `디자인 규칙 활성 · ${constitution.attachedFileName}`
                      : "디자인 규칙 활성"
                    : "Design Constitution Active"
                }
                aria-label={isKo ? "디자인 거버넌스 설정" : "Design Constitution Settings"}
              >
                <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
              </IconButton>
            )}
            {existingElements.length > 0 && (
              <Tooltip
                label={
                  isKo
                    ? `캔버스 개체 ${existingElements.length}개`
                    : `${existingElements.length} canvas objects`
                }
                side="top"
              >
                <span className="inline-flex items-center gap-1 px-1.5 h-7 font-mono tabular-nums text-[11px] text-[var(--text-muted)]">
                  <Layers className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{existingElements.length}</span>
                </span>
              </Tooltip>
            )}
            {selectedOverlayId && (
              <IconButton
                type="button"
                size="sm"
                variant="accent"
                onClick={() => setSelectedOverlayId(null)}
                tooltip={isKo ? "개체 선택 해제" : "Deselect object"}
                shortcut="Esc"
                aria-label={isKo ? "개체 선택 해제" : "Deselect object"}
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
              </IconButton>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
