import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  ArrowUp,
  Loader2,
  X,
  Cpu,
  Paperclip,
  UploadCloud,
  Trash2,
  Undo2,
  RotateCw,
  ChevronDown,
  GripHorizontal,
  Type,
  Square,
  Sparkles,
  Image as ImageIcon,
  GitCommitHorizontal,
  Layers,
  SlidersHorizontal,
  Check,
  Settings2,
  RefreshCw,
  Palette,
  BarChart3,
  LayoutTemplate,
  BookmarkPlus,
} from "lucide-react";
import { useSlideContext } from "../context/SlideContext";
import { useModalContext } from "../context/ModalContext";
import {
  aiSlideAssist,
  aiGenerateNextSlide,
  polishElementWithAi,
  aiOverlayElementAssist,
  generateImageWithAi,
  fetchAiRedesign,
  generateChartWithAi,
  injectTemplateWithAi,
  extractStyleFromImage,
  generateSpeakerNotesWithAi,
  ExtractedStyleResult,
  RedesignVariant,
  AttachedImagePayload,
  DiscoveredAiModel,
  fetchLiveGeminiModels,
  fetchLiveOllamaModels,
} from "../utils/api";
import { loadAiModelConfig, saveAiModelConfig, TONE_PRESETS } from "../utils/aiModelConfig";
import { detectLayoutMorphCommand, morphSlideToLayout } from "../utils/slideMorpher";
import { detectAiCommandIntent } from "../utils/aiIntentRouter";
import { isLightBackground } from "../utils/luminosity";
import {
  AiModelConfig,
  AiTonePreset,
  BrandKit,
  CanvasElement,
  PersonalSlideTemplate,
  SelectedCanvasText,
  SlideData,
  SlideLayout,
} from "../types";
import { Z_LAYERS } from "../utils/zLayers";
import { IconButton } from "./ui/Button";
import { Tooltip } from "./ui/Tooltip";
import {
  PopoverSurface,
  PopoverMenuItem,
  PopoverSectionLabel,
  PopoverDivider,
} from "./ui/PopoverSurface";

interface AttachedImageItem {
  file?: File;
  previewUrl: string;
  base64: string;
  mimeType: string;
  name: string;
  sizeFormatted: string;
}

type ScopeType = "selected-target" | "current-slide" | "next-slide";

type RecognizedTarget =
  | {
      kind: "text-range";
      signature: string;
      shortLabel: string;
      label: string;
      preview: string;
      selection: SelectedCanvasText;
    }
  | {
      kind: "overlay-element";
      signature: string;
      shortLabel: string;
      label: string;
      preview: string;
      element: CanvasElement;
    }
  | {
      kind: "slide-block";
      signature: string;
      shortLabel: string;
      label: string;
      preview: string;
      fieldKey: string;
    };

interface LastExecutionRecord {
  prompt: string;
  scope: ScopeType;
  tone: AiTonePreset;
  baseSlide: SlideData;
  baseSlideIndex: number;
  attachedPayload: AttachedImagePayload | null;
  targetSnapshot: RecognizedTarget | null;
}

const POS_STORAGE_KEY = "ai_prompt_floating_pos_v1";

function clampPosition(x: number, y: number, width: number, height: number) {
  if (typeof window === "undefined") return { x, y };
  const maxX = Math.max(8, window.innerWidth - width - 8);
  const maxY = Math.max(8, window.innerHeight - Math.min(height, 140) - 8);
  return {
    x: Math.max(8, Math.min(maxX, Math.round(x))),
    y: Math.max(8, Math.min(maxY, Math.round(y))),
  };
}

function getInitialFloatingPos(): { x: number; y: number } {
  if (typeof window === "undefined") return { x: 24, y: 80 };
  try {
    const raw = localStorage.getItem(POS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.x === "number" && typeof parsed?.y === "number") {
        return clampPosition(parsed.x, parsed.y, 440, 200);
      }
    }
  } catch {
    // Ignore storage read error
  }
  const defaultWidth = Math.min(440, window.innerWidth - 24);
  const defaultX =
    window.innerWidth > 980
      ? window.innerWidth - defaultWidth - 28
      : Math.round((window.innerWidth - defaultWidth) / 2);
  const defaultY = Math.max(64, window.innerHeight - 280);
  return clampPosition(defaultX, defaultY, defaultWidth, 200);
}

export const AiPromptCommandBar: React.FC = () => {
  const slideCtx = useSlideContext();
  const modalCtx = useModalContext();

  const isOpen = modalCtx.isModalOpen("aiPromptBar");
  const isAiSettingsOpen = modalCtx.isModalOpen("aiSettings");

  const [promptInput, setPromptInput] = useState<string>("");
  const [selectedTone, setSelectedTone] = useState<AiTonePreset>("quiet-luxury");
  const [targetScope, setTargetScope] = useState<ScopeType>("current-slide");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressStep, setProgressStep] = useState<string>("");

  const [modelMenuOpen, setModelMenuOpen] = useState<boolean>(false);
  const [toneMenuOpen, setToneMenuOpen] = useState<boolean>(false);
  const [liveModels, setLiveModels] = useState<DiscoveredAiModel[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState<boolean>(false);
  const [lastExecution, setLastExecution] = useState<LastExecutionRecord | null>(null);
  const [hasUnrevertedAiEdit, setHasUnrevertedAiEdit] = useState<boolean>(false);

  const [attachedImage, setAttachedImage] = useState<AttachedImageItem | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [windowPos, setWindowPos] = useState<{ x: number; y: number }>(() => getInitialFloatingPos());
  const posRef = useRef<{ x: number; y: number }>(windowPos);
  const [isDraggingWindow, setIsDraggingWindow] = useState<boolean>(false);
  const windowRef = useRef<HTMLDivElement>(null);
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const toneMenuRef = useRef<HTMLDivElement>(null);
  const dragSessionRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    width: number;
    height: number;
  } | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [aiConfig, setAiConfig] = useState<AiModelConfig>(loadAiModelConfig());
  const lastSignatureRef = useRef<string>("");
  const isKo = slideCtx.language === "ko";

  // Phase 1: Inline 3-variant style redesign preview state
  const [redesignVariants, setRedesignVariants] = useState<RedesignVariant[] | null>(null);
  const [redesignApplyAll, setRedesignApplyAll] = useState<boolean>(false);
  const [appliedVariantId, setAppliedVariantId] = useState<string | null>(null);
  const triedRedesignLayoutsRef = useRef<string[]>([]);

  // Phase 2: Saved template injection picker & Vision reference style extraction state
  const [templatePickerOpen, setTemplatePickerOpen] = useState<boolean>(false);
  const [extractedStyle, setExtractedStyle] = useState<ExtractedStyleResult | null>(null);
  const [extractedAppliedMode, setExtractedAppliedMode] = useState<"slide" | "deck" | null>(null);

  const handleInjectTemplate = useCallback(
    async (template: PersonalSlideTemplate) => {
      const activeSlide = slideCtx.activeSlide;
      if (!activeSlide || isProcessing) return;
      setTemplatePickerOpen(false);
      setIsProcessing(true);
      setProgressStep(
        isKo
          ? `"${template.name}" 템플릿 디자인을 주입하는 중...`
          : `Injecting "${template.name}" template...`
      );
      try {
        const res = await injectTemplateWithAi({
          currentSlide: activeSlide,
          templateSlide: template.slide,
          templateName: template.name,
          modelConfig: aiConfig,
          constitution: slideCtx.constitution,
        });
        slideCtx.handleUpdateSlide(
          res.slide,
          true,
          `AI ${isKo ? "템플릿 주입" : "Template Inject"}: ${template.name}`
        );
        setHasUnrevertedAiEdit(true);
        slideCtx.triggerToast(
          res.summary ||
            (isKo
              ? `"${template.name}" 템플릿 디자인이 적용되었습니다.`
              : `Applied "${template.name}" template design.`)
        );
      } catch (err: any) {
        const msg = err?.message || (isKo ? "템플릿 주입 중 오류가 발생했습니다." : "Template injection failed.");
        slideCtx.triggerToast(msg);
      } finally {
        setIsProcessing(false);
        setProgressStep("");
      }
    },
    [aiConfig, isKo, isProcessing, slideCtx]
  );

  const handleExtractStyleFromAttachment = useCallback(async () => {
    if (!attachedImage || isProcessing) return;
    setIsProcessing(true);
    setProgressStep(
      isKo
        ? "첨부 이미지에서 디자인 스타일을 추출하는 중..."
        : "Extracting design style from reference image..."
    );
    try {
      const res = await extractStyleFromImage({
        imageData: attachedImage.base64,
        mimeType: attachedImage.mimeType,
        instructions: promptInput.trim(),
        modelConfig: aiConfig,
      });
      setExtractedStyle(res.style);
      setExtractedAppliedMode(null);
      setRedesignVariants(null);
      setTemplatePickerOpen(false);
      slideCtx.triggerToast(
        isKo
          ? `"${res.style.styleNameKo}" 스타일이 추출되었습니다.`
          : `Extracted "${res.style.styleNameEn}" style.`
      );
    } catch (err: any) {
      const msg =
        err?.message || (isKo ? "스타일 추출에 실패했습니다." : "Failed to extract style from image.");
      slideCtx.triggerToast(msg);
    } finally {
      setIsProcessing(false);
      setProgressStep("");
    }
  }, [aiConfig, attachedImage, isKo, isProcessing, promptInput, slideCtx]);

  const focusInputSoon = useCallback(() => {
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  // Derive recognized selection target from active slide's text range, overlay object, or highlighted block
  const recognizedTarget: RecognizedTarget | null = useMemo(() => {
    const slide = slideCtx.activeSlide;
    if (!slide) return null;

    // 1. Live inline text selection inside the slide canvas (or overlay textarea)
    const selText = slideCtx.selectedCanvasText;
    if (selText && selText.slideId === slide.id && selText.text.trim().length > 0) {
      let fieldLabel = isKo ? "텍스트" : "Text";
      let shortLabel = isKo ? "선택 텍스트" : "Selected Text";
      if (selText.fieldType === "title") {
        fieldLabel = isKo ? "제목" : "Title";
        shortLabel = isKo ? "제목 텍스트" : "Title Text";
      } else if (selText.fieldType === "subtitle") {
        fieldLabel = isKo ? "부제목" : "Subtitle";
        shortLabel = isKo ? "부제목 텍스트" : "Subtitle Text";
      } else if (selText.fieldType === "bullet-title") {
        const num = selText.fieldIndex !== undefined ? ` #${selText.fieldIndex + 1}` : "";
        fieldLabel = isKo ? `카드 제목${num}` : `Card Title${num}`;
        shortLabel = fieldLabel;
      } else if (selText.fieldType === "bullet-desc") {
        const num = selText.fieldIndex !== undefined ? ` #${selText.fieldIndex + 1}` : "";
        fieldLabel = isKo ? `카드 본문${num}` : `Card Body${num}`;
        shortLabel = fieldLabel;
      } else if (selText.fieldType === "overlay-text") {
        fieldLabel = isKo ? "개체 텍스트" : "Object Text";
        shortLabel = fieldLabel;
      }

      return {
        kind: "text-range",
        signature: `text:${selText.slideId}:${selText.fieldType}:${selText.fieldIndex ?? ""}:${selText.overlayId ?? ""}:${selText.text}`,
        shortLabel,
        label: isKo ? `선택 텍스트 · ${fieldLabel}` : `Selected Text · ${fieldLabel}`,
        preview: selText.text,
        selection: selText,
      };
    }

    // 2. Selected free-form canvas overlay object (Text Box, Shape, Icon, Image, Connector)
    if (slideCtx.selectedOverlayId) {
      const overlay = (slide.overlayElements || []).find((el) => el.id === slideCtx.selectedOverlayId);
      if (overlay) {
        let typeLabel = isKo ? "개체" : "Object";
        let previewText = overlay.content || "";
        if (overlay.type === "text") {
          typeLabel = isKo ? "텍스트 상자" : "Text Box";
        } else if (overlay.type === "shape") {
          const variant = overlay.style.shapeVariant || "rectangle";
          typeLabel = isKo ? `도형 (${variant})` : `Shape (${variant})`;
          if (!previewText) previewText = `${Math.round(overlay.width)}% × ${Math.round(overlay.height)}%`;
        } else if (overlay.type === "icon") {
          typeLabel = isKo ? "아이콘" : "Icon";
          previewText = overlay.style.iconName || overlay.content || "icon";
        } else if (overlay.type === "image") {
          typeLabel = isKo ? "캔버스 이미지" : "Canvas Image";
          previewText = `${Math.round(overlay.width)}% × ${Math.round(overlay.height)}%`;
        } else if (overlay.type === "connector") {
          typeLabel = isKo ? "연결선" : "Connector";
          previewText = overlay.connector?.connectorType || "straight";
        }

        return {
          kind: "overlay-element",
          signature: `overlay:${slide.id}:${overlay.id}`,
          shortLabel: typeLabel,
          label: isKo ? `선택 개체 · ${typeLabel}` : `Selected Object · ${typeLabel}`,
          preview: previewText,
          element: overlay,
        };
      }
    }

    // 3. Highlighted slide block (Title, Subtitle, Bullet Card, Stat Card, Preset Visual)
    const hf = slideCtx.highlightedField;
    if (hf) {
      if (hf === "title") {
        const val = isKo ? slide.titleKo || slide.titleId : slide.titleId || slide.titleKo;
        return {
          kind: "slide-block",
          signature: `block:${slide.id}:title`,
          shortLabel: isKo ? "제목" : "Title",
          label: isKo ? "선택 블록 · 슬라이드 제목" : "Selected Block · Slide Title",
          preview: val || "",
          fieldKey: "title",
        };
      }
      if (hf === "subtitle") {
        const val = isKo ? slide.subtitleKo || slide.subtitleId : slide.subtitleId || slide.subtitleKo;
        return {
          kind: "slide-block",
          signature: `block:${slide.id}:subtitle`,
          shortLabel: isKo ? "부제목" : "Subtitle",
          label: isKo ? "선택 블록 · 부제목" : "Selected Block · Subtitle",
          preview: val || "",
          fieldKey: "subtitle",
        };
      }
      if (hf.startsWith("bullets-")) {
        const idx = parseInt(hf.replace("bullets-", ""), 10);
        const bullet = !Number.isNaN(idx) ? slide.bullets?.[idx] : undefined;
        const bTitle = bullet ? (isKo ? bullet.titleKo || bullet.titleId : bullet.titleId || bullet.titleKo) : "";
        const bDesc = bullet ? (isKo ? bullet.descKo || bullet.descId : bullet.descId || bullet.descKo) : "";
        return {
          kind: "slide-block",
          signature: `block:${slide.id}:${hf}`,
          shortLabel: isKo ? `카드 #${idx + 1}` : `Card #${idx + 1}`,
          label: isKo ? `선택 블록 · 카드 #${idx + 1}` : `Selected Block · Card #${idx + 1}`,
          preview: [bTitle, bDesc].filter(Boolean).join(" — "),
          fieldKey: hf,
        };
      }
      if (hf.startsWith("stats-")) {
        const idx = parseInt(hf.replace("stats-", ""), 10);
        const stat = !Number.isNaN(idx) ? slide.stats?.[idx] : undefined;
        const sLabel = stat ? (isKo ? stat.labelKo || stat.labelId : stat.labelId || stat.labelKo) : "";
        return {
          kind: "slide-block",
          signature: `block:${slide.id}:${hf}`,
          shortLabel: isKo ? `지표 #${idx + 1}` : `Stat #${idx + 1}`,
          label: isKo ? `선택 블록 · 지표 #${idx + 1}` : `Selected Block · Stat #${idx + 1}`,
          preview: stat ? `${stat.value} · ${sLabel}` : hf,
          fieldKey: hf,
        };
      }
      if (hf === "image") {
        return {
          kind: "slide-block",
          signature: `block:${slide.id}:image`,
          shortLabel: isKo ? "슬라이드 이미지" : "Slide Image",
          label: isKo ? "선택 블록 · 슬라이드 비주얼" : "Selected Block · Slide Visual",
          preview: slide.image?.captionKo || slide.image?.url || (isKo ? "메인 이미지" : "Main Visual"),
          fieldKey: "image",
        };
      }
    }

    return null;
  }, [
    slideCtx.activeSlide,
    slideCtx.selectedCanvasText,
    slideCtx.selectedOverlayId,
    slideCtx.highlightedField,
    isKo,
  ]);

  // Automatically sync scope when user selects or clears a slide object / text
  useEffect(() => {
    const nextSig = recognizedTarget?.signature || "";
    if (nextSig !== lastSignatureRef.current) {
      lastSignatureRef.current = nextSig;
      if (nextSig) {
        setTargetScope("selected-target");
      } else if (targetScope === "selected-target") {
        setTargetScope("current-slide");
      }
    }
  }, [recognizedTarget, targetScope]);

  const refreshLiveModels = useCallback(
    async (forceRefresh = false, activeCfg?: AiModelConfig) => {
      const cfg = activeCfg || loadAiModelConfig();
      setIsLoadingModels(true);
      try {
        const [geminiRes, ollamaRes] = await Promise.all([
          fetchLiveGeminiModels(forceRefresh, cfg.localEndpoint),
          fetchLiveOllamaModels(cfg.localEndpoint),
        ]);

        const merged: DiscoveredAiModel[] = [];
        const seen = new Set<string>();
        for (const m of [
          ...geminiRes.models,
          ...ollamaRes.models,
          ...geminiRes.remoteOllamaModels,
        ]) {
          if (!seen.has(m.id)) {
            seen.add(m.id);
            merged.push(m);
          }
        }
        setLiveModels(merged);

        if (cfg.provider !== "offline-rule") {
          const sameProviderModels = merged.filter((m) => m.provider === cfg.provider);
          if (sameProviderModels.length > 0) {
            const exists = sameProviderModels.some((m) => m.modelName === cfg.modelName);
            if (!cfg.modelName || !exists) {
              const updated: AiModelConfig = {
                ...cfg,
                modelName: sameProviderModels[0].modelName,
              };
              setAiConfig(updated);
              saveAiModelConfig(updated);
            }
          } else if (merged.length > 0 && !cfg.modelName) {
            const updated: AiModelConfig = {
              ...cfg,
              provider: merged[0].provider,
              modelName: merged[0].modelName,
            };
            setAiConfig(updated);
            saveAiModelConfig(updated);
          } else if (sameProviderModels.length === 0 && cfg.modelName) {
            const cleared: AiModelConfig = { ...cfg, modelName: "" };
            setAiConfig(cleared);
            saveAiModelConfig(cleared);
          }
        }
      } finally {
        setIsLoadingModels(false);
      }
    },
    []
  );

  // Refresh AI config and discover live models when opened or when settings modal closes
  useEffect(() => {
    if (isOpen && !isAiSettingsOpen) {
      const cfg = loadAiModelConfig();
      setAiConfig(cfg);
      setSelectedTone(cfg.tone || "quiet-luxury");
      void refreshLiveModels(false, cfg);
    }
  }, [isOpen, isAiSettingsOpen, refreshLiveModels]);

  // Sync posRef with React windowPos
  useEffect(() => {
    posRef.current = windowPos;
  }, [windowPos]);

  // Auto-resize composer textarea cleanly (1 line up to ~4 lines)
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 108)}px`;
  }, [promptInput, isOpen]);

  // Initial focus only on mount/open
  useEffect(() => {
    if (isOpen) {
      const clamped = clampPosition(
        posRef.current.x,
        posRef.current.y,
        windowRef.current?.offsetWidth || 440,
        windowRef.current?.offsetHeight || 180
      );
      posRef.current = clamped;
      setWindowPos(clamped);
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setModelMenuOpen(false);
      setToneMenuOpen(false);
    }
  }, [isOpen]);

  // Clamp window inside viewport on resize or selection change
  useEffect(() => {
    if (!isOpen) return;
    const syncClamp = () => {
      const w = windowRef.current?.offsetWidth || 440;
      const h = windowRef.current?.offsetHeight || 160;
      setWindowPos((prev) => {
        const next = clampPosition(prev.x, prev.y, w, h);
        posRef.current = next;
        return next;
      });
    };
    const raf = requestAnimationFrame(syncClamp);
    window.addEventListener("resize", syncClamp);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", syncClamp);
    };
  }, [isOpen, recognizedTarget?.kind]);

  // Close AI model & tone dropdowns on outside click
  useEffect(() => {
    if (!modelMenuOpen && !toneMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (modelMenuOpen && modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
      if (toneMenuOpen && toneMenuRef.current && !toneMenuRef.current.contains(e.target as Node)) {
        setToneMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [modelMenuOpen, toneMenuOpen]);

  // Esc closes dropdowns first, or floating window if focus is inside
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (modelMenuOpen || toneMenuOpen) {
          e.preventDefault();
          e.stopPropagation();
          setModelMenuOpen(false);
          setToneMenuOpen(false);
          return;
        }
        if (!isProcessing) {
          const activeInsideWindow = Boolean(
            windowRef.current && document.activeElement && windowRef.current.contains(document.activeElement)
          );
          if (activeInsideWindow) {
            e.preventDefault();
            e.stopPropagation();
            modalCtx.closeModal("aiPromptBar");
          }
        }
      }
    };
    window.addEventListener("keydown", handleEsc, true);
    return () => window.removeEventListener("keydown", handleEsc, true);
  }, [isOpen, isProcessing, modelMenuOpen, toneMenuOpen, modalCtx]);

  // Real-time 1:1 Direct Pointer Dragging (zero acceleration, zero spring lag)
  const handleWindowDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("button, input, textarea, select, a, [data-no-drag='true']")) {
      return;
    }
    e.preventDefault();
    const width = windowRef.current?.offsetWidth || 480;
    const height = windowRef.current?.offsetHeight || 220;
    dragSessionRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: posRef.current.x,
      originY: posRef.current.y,
      width,
      height,
    };
    setIsDraggingWindow(true);
  };

  useEffect(() => {
    if (!isDraggingWindow) return;

    const handlePointerMove = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session) return;
      const dx = e.clientX - session.startX;
      const dy = e.clientY - session.startY;
      const next = clampPosition(
        session.originX + dx,
        session.originY + dy,
        session.width,
        session.height
      );
      posRef.current = next;
      if (windowRef.current) {
        windowRef.current.style.left = `${next.x}px`;
        windowRef.current.style.top = `${next.y}px`;
      }
    };

    const handlePointerUp = () => {
      dragSessionRef.current = null;
      setIsDraggingWindow(false);
      const finalPos = posRef.current;
      setWindowPos(finalPos);
      try {
        localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(finalPos));
      } catch {
        // Ignore storage error
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isDraggingWindow]);

  const processImageFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        slideCtx.triggerToast(isKo ? "이미지 파일만 첨부할 수 있습니다." : "Only image files can be attached.");
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        slideCtx.triggerToast(isKo ? "20MB 이하의 이미지 파일만 첨부 가능합니다." : "Only images up to 20 MB are supported.");
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
        const sizeKb = Math.round(file.size / 1024);
        const sizeStr = file.size > 1024 * 1024 ? `${sizeMb} MB` : `${sizeKb} KB`;

        setAttachedImage({
          file,
          previewUrl: result,
          base64: result,
          mimeType: file.type,
          name: file.name,
          sizeFormatted: sizeStr,
        });

        if (!promptInput.trim()) {
          setPromptInput(
            isKo
              ? "이 이미지를 분석하여 슬라이드에 배치하고 내용을 업데이트해줘"
              : "Analyze this image, place it on the slide, and update the content."
          );
        }
        slideCtx.triggerToast(
          isKo ? `"${file.name}" 이미지가 첨부되었습니다.` : `Attached image "${file.name}".`
        );
        focusInputSoon();
      };
      reader.readAsDataURL(file);
    },
    [promptInput, slideCtx, focusInputSoon, isKo]
  );

  // Listen to paste events only when focus is inside the floating window (so normal canvas paste isn't hijacked)
  useEffect(() => {
    if (!isOpen) return;

    const handleWindowPaste = (e: ClipboardEvent) => {
      const activeInsideWindow = Boolean(
        windowRef.current && document.activeElement && windowRef.current.contains(document.activeElement)
      );
      if (!activeInsideWindow) return;

      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            processImageFile(file);
            break;
          }
        }
      }
    };

    window.addEventListener("paste", handleWindowPaste);
    return () => window.removeEventListener("paste", handleWindowPaste);
  }, [isOpen, processImageFile]);

  if (!isOpen) return null;

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processImageFile(e.target.files[0]);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDraggingOver) setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleToneSelect = (tone: AiTonePreset) => {
    setSelectedTone(tone);
    const updated = { ...aiConfig, tone };
    setAiConfig(updated);
    saveAiModelConfig(updated);
  };

  const handleLiveModelSelect = (model: DiscoveredAiModel) => {
    const nextConfig: AiModelConfig = {
      ...aiConfig,
      provider: model.provider,
      modelName: model.modelName,
    };
    setAiConfig(nextConfig);
    saveAiModelConfig(nextConfig);
    setModelMenuOpen(false);
    focusInputSoon();
  };

  const handleOfflineRuleSelect = () => {
    const nextConfig: AiModelConfig = {
      ...aiConfig,
      provider: "offline-rule",
      modelName: "offline-rule",
    };
    setAiConfig(nextConfig);
    saveAiModelConfig(nextConfig);
    setModelMenuOpen(false);
    focusInputSoon();
  };

  const activeModelDisplayLabel = useMemo(() => {
    if (aiConfig.provider === "offline-rule") {
      return isKo ? "오프라인 규칙 엔진" : "Offline Rules";
    }
    const matched = liveModels.find(
      (m) => m.provider === aiConfig.provider && m.modelName === aiConfig.modelName
    );
    if (matched) return matched.label;
    if (isLoadingModels) {
      return isKo ? "모델 확인 중..." : "Loading...";
    }
    return isKo ? "모델 미연결" : "No Model";
  }, [aiConfig.provider, aiConfig.modelName, liveModels, isLoadingModels, isKo]);

  const handleClearSelection = () => {
    slideCtx.setSelectedCanvasText(null);
    slideCtx.setSelectedOverlayId(null);
    slideCtx.setHighlightedField(null);
    setTargetScope("current-slide");
    focusInputSoon();
  };

  const patchSlideTextSelection = (
    baseSlide: SlideData,
    sel: SelectedCanvasText,
    revisedText: string
  ): SlideData => {
    const langKey = slideCtx.language === "ko" ? "Ko" : slideCtx.language === "ja" ? "Ja" : "Id";
    const computeReplaced = (existing: string, replacement: string) => {
      if (sel.text && existing && existing.includes(sel.text) && sel.text.length < existing.length) {
        return existing.replace(sel.text, replacement);
      }
      return replacement;
    };

    // Case 1: Selected text inside an overlay element
    if (sel.overlayId && baseSlide.overlayElements) {
      const updatedOverlays = baseSlide.overlayElements.map((el) =>
        el.id === sel.overlayId
          ? { ...el, content: computeReplaced(el.content || "", revisedText) }
          : el
      );
      return { ...baseSlide, overlayElements: updatedOverlays };
    }

    // Case 2: Resolve fieldType if generic "text"
    let resolvedField = sel.fieldType;
    let resolvedIndex = sel.fieldIndex;
    if (!resolvedField || resolvedField === "text") {
      const curTitle = (baseSlide[`title${langKey}` as keyof SlideData] as string) || baseSlide.titleKo || baseSlide.titleId || "";
      const curSub = (baseSlide[`subtitle${langKey}` as keyof SlideData] as string) || baseSlide.subtitleKo || baseSlide.subtitleId || "";
      if (curTitle.includes(sel.text)) resolvedField = "title";
      else if (curSub.includes(sel.text)) resolvedField = "subtitle";
      else if (baseSlide.bullets) {
        baseSlide.bullets.forEach((b, idx) => {
          const d = (b[`desc${langKey}` as keyof typeof b] as string) || b.descKo || b.descId || "";
          const t = (b[`title${langKey}` as keyof typeof b] as string) || b.titleKo || b.titleId || "";
          if (d.includes(sel.text)) {
            resolvedField = "bullet-desc";
            resolvedIndex = idx;
          } else if (t.includes(sel.text)) {
            resolvedField = "bullet-title";
            resolvedIndex = idx;
          }
        });
      }
    }

    if (resolvedField === "title") {
      const key = `title${langKey}` as keyof SlideData;
      const cur = (baseSlide[key] as string) || baseSlide.titleKo || baseSlide.titleId || "";
      return { ...baseSlide, [key]: computeReplaced(cur, revisedText) };
    }
    if (resolvedField === "subtitle") {
      const key = `subtitle${langKey}` as keyof SlideData;
      const cur = (baseSlide[key] as string) || baseSlide.subtitleKo || baseSlide.subtitleId || "";
      return { ...baseSlide, [key]: computeReplaced(cur, revisedText) };
    }
    if (resolvedField === "bullet-title" && resolvedIndex !== undefined && baseSlide.bullets?.[resolvedIndex]) {
      const newBullets = [...baseSlide.bullets];
      const b = { ...newBullets[resolvedIndex] };
      const key = `title${langKey}` as "titleKo" | "titleId" | "titleJa";
      b[key] = computeReplaced(b[key] || b.titleKo || b.titleId || "", revisedText);
      newBullets[resolvedIndex] = b;
      return { ...baseSlide, bullets: newBullets };
    }
    if (resolvedField === "bullet-desc" && resolvedIndex !== undefined && baseSlide.bullets?.[resolvedIndex]) {
      const newBullets = [...baseSlide.bullets];
      const b = { ...newBullets[resolvedIndex] };
      const key = `desc${langKey}` as "descKo" | "descId" | "descJa";
      b[key] = computeReplaced(b[key] || b.descKo || b.descId || "", revisedText);
      newBullets[resolvedIndex] = b;
      return { ...baseSlide, bullets: newBullets };
    }

    // Fallback search across title/subtitle
    const curTitle = (baseSlide[`title${langKey}` as keyof SlideData] as string) || baseSlide.titleKo || "";
    const curSub = (baseSlide[`subtitle${langKey}` as keyof SlideData] as string) || baseSlide.subtitleKo || "";
    if (curTitle.includes(sel.text)) {
      const key = `title${langKey}` as keyof SlideData;
      return { ...baseSlide, [key]: computeReplaced(curTitle, revisedText) };
    }
    if (curSub.includes(sel.text)) {
      const key = `subtitle${langKey}` as keyof SlideData;
      return { ...baseSlide, [key]: computeReplaced(curSub, revisedText) };
    }
    return baseSlide;
  };

  const runInstruction = async (params: {
    instruction: string;
    scope: ScopeType;
    tone: AiTonePreset;
    attachedPayload: AttachedImagePayload | null;
    baseSlideOverride?: SlideData;
    baseSlideIndexOverride?: number;
    targetSnapshotOverride?: RecognizedTarget | null;
    isRetry?: boolean;
  }) => {
    const {
      instruction,
      scope,
      tone,
      attachedPayload,
      baseSlideOverride,
      baseSlideIndexOverride,
      targetSnapshotOverride,
      isRetry = false,
    } = params;

    if (!instruction.trim() || isProcessing) return;

    const activeSlideSnapshot = baseSlideOverride || slideCtx.activeSlide;
    const activeIndexSnapshot =
      baseSlideIndexOverride !== undefined ? baseSlideIndexOverride : slideCtx.activeSlideIndex;
    const effectiveTarget =
      targetSnapshotOverride !== undefined ? targetSnapshotOverride : recognizedTarget;

    setPromptInput("");
    setAttachedImage(null);
    setIsProcessing(true);
    setProgressStep(
      scope === "selected-target" && effectiveTarget
        ? isKo
          ? `선택 대상(${effectiveTarget.shortLabel}) 반영 중...`
          : `Updating ${effectiveTarget.shortLabel}...`
        : attachedPayload
        ? isKo
          ? "이미지 분석 및 슬라이드 반영 중..."
          : "Analyzing image and updating slide..."
        : isRetry
        ? isKo
          ? "다시 실행하는 중..."
          : "Retrying..."
        : isKo
        ? "슬라이드를 업데이트하는 중..."
        : "Updating slide..."
    );
    focusInputSoon();

    setLastExecution({
      prompt: instruction,
      scope,
      tone,
      baseSlide: activeSlideSnapshot,
      baseSlideIndex: activeIndexSnapshot,
      attachedPayload,
      targetSnapshot: effectiveTarget,
    });

    try {
      // Phase 1 & 2 Intent Routing: Images, Charts, Templates, Vision Style Extraction, Redesign
      const shouldCheckIntent =
        scope !== "next-slide" &&
        !(scope === "selected-target" && effectiveTarget?.kind === "text-range");
      const intent = shouldCheckIntent
        ? detectAiCommandIntent(
            instruction,
            effectiveTarget?.kind === "overlay-element",
            Boolean(attachedPayload)
          )
        : { kind: "slide-default" as const };

      if (intent.kind === "deck-audit") {
        modalCtx.openModal("deckAudit");
        slideCtx.triggerToast(
          isKo ? "AI 덱 진단 창을 열었습니다." : "Opened AI Deck Audit."
        );
      } else if (intent.kind === "speaker-notes") {
        const targetSlides = intent.applyToAll ? slideCtx.slides : [activeSlideSnapshot];
        setProgressStep(
          intent.applyToAll
            ? isKo
              ? `전체 ${targetSlides.length}장 발표자 노트를 작성하는 중...`
              : `Writing speaker notes for ${targetSlides.length} slides...`
            : isKo
            ? "현재 슬라이드 발표자 노트를 작성하는 중..."
            : "Writing speaker notes for this slide..."
        );
        const res = await generateSpeakerNotesWithAi({
          slides: targetSlides,
          tone,
          modelConfig: aiConfig,
          constitution: slideCtx.constitution,
        });
        const noteMap = new Map(res.notes.map((n) => [n.slideId, n]));
        if (intent.applyToAll) {
          const nextSlides = slideCtx.slides.map((s) => {
            const hit = noteMap.get(s.id);
            return hit ? { ...s, notesKo: hit.notesKo, notesId: hit.notesId } : s;
          });
          slideCtx.setSlidesWithHistory(
            nextSlides,
            isKo ? "AI 전체 발표자 노트 생성" : "AI Speaker Notes (Deck)",
            slideCtx.activeSlideIndex,
            true
          );
          setHasUnrevertedAiEdit(true);
          slideCtx.triggerToast(
            isKo
              ? `${res.notes.length}개 슬라이드의 발표자 노트를 생성했습니다.`
              : `Generated speaker notes for ${res.notes.length} slides.`
          );
        } else {
          const hit = noteMap.get(activeSlideSnapshot.id) || res.notes[0];
          if (hit) {
            slideCtx.handleUpdateSlide(
              {
                ...activeSlideSnapshot,
                notesKo: hit.notesKo,
                notesId: hit.notesId,
              },
              true,
              isKo ? "AI 발표자 노트 생성" : "AI Speaker Notes"
            );
            setHasUnrevertedAiEdit(true);
            slideCtx.triggerToast(
              isKo
                ? `발표자 노트를 저장했습니다 (예상 ${hit.durationSec}초).`
                : `Speaker notes saved (~${hit.durationSec}s).`
            );
          }
        }
      } else if (intent.kind === "extract-style" && attachedPayload) {
        setProgressStep(
          isKo
            ? "첨부 이미지에서 디자인 스타일을 추출하는 중..."
            : "Extracting design style from reference image..."
        );
        const res = await extractStyleFromImage({
          imageData: attachedPayload.data,
          mimeType: attachedPayload.mimeType,
          instructions: intent.instructions,
          modelConfig: aiConfig,
        });
        setExtractedStyle(res.style);
        setExtractedAppliedMode(null);
        setRedesignVariants(null);
        setTemplatePickerOpen(false);
        slideCtx.triggerToast(
          isKo
            ? `"${res.style.styleNameKo}" 스타일이 추출되었습니다.`
            : `Extracted "${res.style.styleNameEn}" style.`
        );
      } else if (intent.kind === "inject-template") {
        const templates = slideCtx.customTemplates || [];
        if (templates.length === 0) {
          setTemplatePickerOpen(true);
          slideCtx.triggerToast(
            isKo
              ? "저장된 템플릿이 없습니다. 슬라이드 썸네일을 우클릭해 템플릿으로 저장하세요."
              : "No saved templates yet. Right-click a slide thumbnail to save one."
          );
        } else {
          const hint = intent.templateHint.toLowerCase();
          const matched = hint
            ? templates.find(
                (t) =>
                  t.name.toLowerCase().includes(hint) ||
                  (t.category || "").toLowerCase().includes(hint)
              )
            : templates.length === 1
            ? templates[0]
            : undefined;
          if (matched) {
            setProgressStep(
              isKo
                ? `"${matched.name}" 템플릿 디자인을 주입하는 중...`
                : `Injecting "${matched.name}" template...`
            );
            const res = await injectTemplateWithAi({
              currentSlide: activeSlideSnapshot,
              templateSlide: matched.slide,
              templateName: matched.name,
              modelConfig: aiConfig,
              constitution: slideCtx.constitution,
            });
            slideCtx.handleUpdateSlide(
              res.slide,
              true,
              `AI ${isKo ? "템플릿 주입" : "Template Inject"}: ${matched.name}`
            );
            setHasUnrevertedAiEdit(true);
            slideCtx.triggerToast(
              res.summary ||
                (isKo
                  ? `"${matched.name}" 템플릿 디자인이 적용되었습니다.`
                  : `Applied "${matched.name}" template design.`)
            );
          } else {
            setTemplatePickerOpen(true);
            slideCtx.triggerToast(
              isKo
                ? "적용할 템플릿을 선택하세요."
                : "Choose a saved template to inject."
            );
          }
        }
      } else if (intent.kind === "insert-chart") {
        setProgressStep(
          isKo ? "프롬프트 기반 차트 위젯을 생성하는 중..." : "Generating chart widget..."
        );
        const res = await generateChartWithAi({
          prompt: intent.instructions,
          slideContext: {
            title: isKo ? activeSlideSnapshot.titleKo : activeSlideSnapshot.titleId,
            stats: activeSlideSnapshot.stats,
            bullets: activeSlideSnapshot.bullets,
            customTable: activeSlideSnapshot.customTable,
          },
          modelConfig: aiConfig,
          constitution: slideCtx.constitution,
        });
        const existingOverlays = activeSlideSnapshot.overlayElements || [];
        const maxZ = existingOverlays.reduce((m, el) => Math.max(m, el.zIndex || 0), 0);
        const themeBg =
          activeSlideSnapshot.customBg || slideCtx.displayedTheme.canvasBg || "#ffffff";
        const lightCanvas = isLightBackground(themeBg);
        const newChartEl: CanvasElement = {
          id: `ov_chart_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          type: "chart",
          x: 52,
          y: 24,
          width: 42,
          height: 50,
          rotation: 0,
          zIndex: maxZ + 1,
          content: res.chartData.title || "Chart",
          chartData: {
            ...res.chartData,
            accentColor:
              activeSlideSnapshot.customAccentColor || slideCtx.displayedTheme.accentColor,
            accentSecondary:
              activeSlideSnapshot.customAccentSecondary || slideCtx.displayedTheme.accentSecondary,
          },
          style: {
            backgroundColor: lightCanvas ? "rgba(255,255,255,0.92)" : "rgba(24,24,27,0.78)",
            borderColor: lightCanvas ? "rgba(24,24,27,0.12)" : "rgba(255,255,255,0.14)",
            borderWidth: 1,
            borderRadius: 12,
            opacity: 1,
          },
        };
        slideCtx.handleUpdateSlide(
          {
            ...activeSlideSnapshot,
            overlayElements: [...existingOverlays, newChartEl],
          },
          true,
          `AI ${isKo ? "차트 삽입" : "Chart"}: ${res.chartData.title || res.chartData.chartType}`
        );
        slideCtx.setSelectedOverlayId(newChartEl.id);
        setHasUnrevertedAiEdit(true);
        slideCtx.triggerToast(
          isKo
            ? `"${res.chartData.title || "차트"}" 위젯을 삽입했습니다.`
            : `Inserted "${res.chartData.title || "chart"}" widget.`
        );
      } else if (intent.kind === "generate-image") {
        setProgressStep(
          isKo ? "프롬프트 기반 이미지를 생성하는 중..." : "Generating image from prompt..."
        );
        const themeBg =
          activeSlideSnapshot.customBg || slideCtx.displayedTheme.canvasBg || "#0f172a";
        const themeAccent =
          activeSlideSnapshot.customAccentColor || slideCtx.displayedTheme.accentColor || "#2563eb";
        const result = await generateImageWithAi({
          prompt: intent.cleanedPrompt,
          aspectRatio: intent.aspectRatio,
          style: intent.styleHint,
          slideTitle: isKo ? activeSlideSnapshot.titleKo : activeSlideSnapshot.titleId,
          category: isKo ? activeSlideSnapshot.categoryKo : activeSlideSnapshot.categoryId,
          insertionMode: intent.insertionMode,
          themeColors: {
            bgColor: themeBg,
            accentColor: themeAccent,
            isDark: !isLightBackground(themeBg),
          },
          constitution: slideCtx.constitution,
        });

        let updatedSlide: SlideData;
        if (
          intent.insertionMode === "overlay" ||
          (effectiveTarget?.kind === "overlay-element" && effectiveTarget.element.type === "image")
        ) {
          const existingOverlays = activeSlideSnapshot.overlayElements || [];
          if (
            effectiveTarget?.kind === "overlay-element" &&
            effectiveTarget.element.type === "image"
          ) {
            updatedSlide = {
              ...activeSlideSnapshot,
              overlayElements: existingOverlays.map((el) =>
                el.id === effectiveTarget.element.id ? { ...el, content: result.imageUrl } : el
              ),
            };
          } else {
            const maxZ = existingOverlays.reduce((m, el) => Math.max(m, el.zIndex || 0), 0);
            const newImgEl: CanvasElement = {
              id: `ov_img_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              type: "image",
              x: 56,
              y: 22,
              width: intent.aspectRatio === "1:1" ? 28 : 36,
              height: intent.aspectRatio === "1:1" ? 48 : 42,
              rotation: 0,
              zIndex: maxZ + 1,
              content: result.imageUrl,
              style: {
                objectFit: "cover",
                borderRadius: 12,
                opacity: 1,
              },
            };
            updatedSlide = {
              ...activeSlideSnapshot,
              overlayElements: [...existingOverlays, newImgEl],
            };
            slideCtx.setSelectedOverlayId(newImgEl.id);
          }
        } else {
          const isBg = intent.insertionMode === "background";
          const layoutSupportsImage = ["split-info", "full-image", "overview", "cover"].includes(
            activeSlideSnapshot.layout
          );
          updatedSlide = {
            ...activeSlideSnapshot,
            layout: isBg
              ? "full-image"
              : layoutSupportsImage
              ? activeSlideSnapshot.layout
              : "split-info",
            image: {
              url: result.imageUrl,
              captionKo: intent.cleanedPrompt.slice(0, 60),
              captionId: intent.cleanedPrompt.slice(0, 60),
              position: isBg ? "background" : "right",
              aspect: intent.aspectRatio,
              rounded: isBg ? "none" : "lg",
              shadow: !isBg,
            },
          };
        }

        slideCtx.handleUpdateSlide(
          updatedSlide,
          true,
          `AI ${isKo ? "이미지 생성" : "Image"}: ${intent.cleanedPrompt.slice(0, 20)}`
        );
        setRedesignVariants(null);
        setHasUnrevertedAiEdit(true);
        slideCtx.triggerToast(
          result.source === "ai-generated"
            ? isKo
              ? "AI 이미지 생성 및 삽입 완료"
              : "AI image generated and inserted"
            : isKo
            ? "추천 비주얼 이미지 삽입 완료"
            : "Curated visual inserted"
        );
      } else if (intent.kind === "redesign-style") {
        setProgressStep(
          isKo ? "맞춤 스타일 시안 3종을 생성하는 중..." : "Generating 3 style variants..."
        );
        const res = await fetchAiRedesign(
          activeSlideSnapshot,
          triedRedesignLayoutsRef.current,
          {
            instructions: intent.instructions,
            variantCount: 3,
            constitution: slideCtx.constitution,
          }
        );
        const variants: RedesignVariant[] =
          res.variants && res.variants.length > 0
            ? res.variants
            : [
                {
                  id: `v-${Date.now()}`,
                  nameKo: isKo ? "추천 스타일" : "Recommended",
                  nameEn: "Recommended",
                  descriptionKo: res.layout,
                  descriptionEn: res.layout,
                  layout: res.layout,
                  customBg: res.customBg,
                  customAccentColor: res.customAccentColor,
                  customAccentSecondary: res.customAccentSecondary,
                  customBadgeBg: res.customBadgeBg,
                  customBadgeText: res.customBadgeText,
                },
              ];

        triedRedesignLayoutsRef.current = Array.from(
          new Set([...triedRedesignLayoutsRef.current, ...variants.map((v) => v.layout)])
        ).slice(-6);

        setRedesignVariants(variants);
        setRedesignApplyAll(intent.applyToAll);
        setAppliedVariantId(null);
        slideCtx.triggerToast(
          isKo
            ? "스타일 시안 3종이 준비되었습니다. 클릭해 바로 적용하세요."
            : "3 style variants ready. Click one to preview & apply."
        );
      } else if (scope === "next-slide") {
        setProgressStep(isKo ? "다음 슬라이드를 생성하는 중..." : "Generating next slide...");
        const newSlide = await aiGenerateNextSlide(
          activeSlideSnapshot,
          instruction,
          tone,
          aiConfig,
          attachedPayload,
          slideCtx.constitution
        );

        if (newSlide) {
          const insertIdx = activeIndexSnapshot + 1;
          const updatedSlides = [...slideCtx.slides];
          updatedSlides.splice(insertIdx, 0, newSlide);
          slideCtx.setSlidesWithHistory(
            updatedSlides,
            `AI ${isKo ? "다음 슬라이드 생성" : "Next Slide"}: ${instruction.slice(0, 20)}`,
            insertIdx,
            true
          );
          const slideLabel = isKo ? newSlide.titleKo || "새 슬라이드" : newSlide.titleId || newSlide.titleKo || "New Slide";
          const msg = isKo ? `"${slideLabel}" 추가 완료` : `Added "${slideLabel}"`;
          setHasUnrevertedAiEdit(true);
          slideCtx.triggerToast(msg);
        }
      } else if (scope === "selected-target" && effectiveTarget?.kind === "text-range") {
        // Selected inline text range -> surgical element polish
        const sel = effectiveTarget.selection;
        const slideContext = {
          category: isKo ? activeSlideSnapshot.categoryKo : activeSlideSnapshot.categoryId,
          title: isKo ? activeSlideSnapshot.titleKo : activeSlideSnapshot.titleId,
          subtitle: isKo ? activeSlideSnapshot.subtitleKo : activeSlideSnapshot.subtitleId,
          layout: activeSlideSnapshot.layout,
        };
        const revised = await polishElementWithAi({
          selectedText: sel.text,
          fieldType: sel.fieldType,
          slideContext,
          instructions: instruction,
          tone,
          modelConfig: aiConfig,
          constitution: slideCtx.constitution,
        });

        const updatedSlide = patchSlideTextSelection(activeSlideSnapshot, sel, revised);
        if (isRetry && activeIndexSnapshot !== slideCtx.activeSlideIndex) {
          slideCtx.updateSingleSlide(
            activeIndexSnapshot,
            updatedSlide,
            `AI ${isKo ? "선택 텍스트 재시도" : "Retry Text"}: ${instruction.slice(0, 22)}`,
            true
          );
        } else {
          slideCtx.handleUpdateSlide(
            updatedSlide,
            true,
            `AI ${isKo ? "선택 텍스트" : "Selection"}: ${instruction.slice(0, 22)}`
          );
        }

        // Update pinned text selection to the newly generated text for seamless follow-up prompts
        slideCtx.setSelectedCanvasText({
          ...sel,
          text: revised,
          capturedAt: Date.now(),
        });

        const msg = isKo ? "선택 텍스트 반영 완료" : "Selected text updated";
        setHasUnrevertedAiEdit(true);
        slideCtx.triggerToast(msg);
      } else if (scope === "selected-target" && effectiveTarget?.kind === "overlay-element") {
        // Selected free-form canvas overlay object -> /api/ai-overlay-assist
        const targetEl = effectiveTarget.element;
        const slideContext = {
          title: isKo ? activeSlideSnapshot.titleKo : activeSlideSnapshot.titleId,
          subtitle: isKo ? activeSlideSnapshot.subtitleKo : activeSlideSnapshot.subtitleId,
          layout: activeSlideSnapshot.layout,
        };
        const { updatedElement, summary } = await aiOverlayElementAssist({
          element: targetEl,
          slideContext,
          instructions: instruction,
          tone,
          modelConfig: aiConfig,
          attachedImage: attachedPayload,
          constitution: slideCtx.constitution,
        });

        const mergedElement: CanvasElement = {
          ...targetEl,
          ...updatedElement,
          id: targetEl.id,
          type: targetEl.type,
          zIndex: targetEl.zIndex,
          x:
            typeof updatedElement.x === "number"
              ? Math.max(0, Math.min(95, updatedElement.x))
              : targetEl.x,
          y:
            typeof updatedElement.y === "number"
              ? Math.max(0, Math.min(95, updatedElement.y))
              : targetEl.y,
          width:
            typeof updatedElement.width === "number"
              ? Math.max(4, Math.min(100, updatedElement.width))
              : targetEl.width,
          height:
            typeof updatedElement.height === "number"
              ? Math.max(2, Math.min(100, updatedElement.height))
              : targetEl.height,
          style: {
            ...targetEl.style,
            ...(updatedElement.style || {}),
          },
        };

        const updatedOverlays = (activeSlideSnapshot.overlayElements || []).map((el) =>
          el.id === targetEl.id ? mergedElement : el
        );
        const updatedSlide: SlideData = {
          ...activeSlideSnapshot,
          overlayElements: updatedOverlays,
        };

        if (isRetry && activeIndexSnapshot !== slideCtx.activeSlideIndex) {
          slideCtx.updateSingleSlide(
            activeIndexSnapshot,
            updatedSlide,
            `AI ${isKo ? "개체 재시도" : "Retry Object"}: ${instruction.slice(0, 22)}`,
            true
          );
        } else {
          slideCtx.handleUpdateSlide(
            updatedSlide,
            true,
            `AI ${isKo ? "선택 개체" : "Object"}: ${instruction.slice(0, 22)}`
          );
        }

        const msg = summary || (isKo ? `${effectiveTarget.shortLabel} 업데이트 완료` : "Selected object updated");
        setHasUnrevertedAiEdit(true);
        slideCtx.triggerToast(msg);
      } else {
        // Highlighted slide block OR current full slide
        const isBlockUpdate =
          scope === "selected-target" && effectiveTarget?.kind === "slide-block";
        const morphCheck = isBlockUpdate ? { matched: false, targetLayout: undefined, actionDescription: "" } : detectLayoutMorphCommand(instruction);

        if (morphCheck.matched && morphCheck.targetLayout) {
          setProgressStep(
            isKo
              ? `${morphCheck.actionDescription || "레이아웃 변환"} 적용 중...`
              : "Applying layout conversion..."
          );
        }

        const actionType = isBlockUpdate ? "in-context-partial-update" : "universal-command";
        const fullInstructions = isBlockUpdate && effectiveTarget?.kind === "slide-block"
          ? `Modify specifically the selected slide block "${effectiveTarget.fieldKey}" (current preview: "${effectiveTarget.preview}"). User instruction: ${instruction}. Keep all other slide fields and overlayElements completely intact.`
          : instruction;

        const baseSlideForAssist =
          morphCheck.matched && morphCheck.targetLayout
            ? morphSlideToLayout(activeSlideSnapshot, morphCheck.targetLayout)
            : activeSlideSnapshot;

        const updated = await aiSlideAssist(
          actionType,
          baseSlideForAssist,
          fullInstructions,
          tone,
          aiConfig,
          attachedPayload,
          slideCtx.constitution
        );

        if (updated) {
          let finalSlide: SlideData = {
            ...updated,
            overlayElements: updated.overlayElements ?? activeSlideSnapshot.overlayElements,
          };
          if (morphCheck.matched && morphCheck.targetLayout && finalSlide.layout !== morphCheck.targetLayout) {
            finalSlide = morphSlideToLayout(finalSlide, morphCheck.targetLayout);
          }

          if (isRetry && activeIndexSnapshot !== slideCtx.activeSlideIndex) {
            slideCtx.updateSingleSlide(
              activeIndexSnapshot,
              finalSlide,
              `AI ${isKo ? "재시도" : "Retry"}: ${instruction.slice(0, 25)}`,
              true
            );
          } else {
            slideCtx.handleUpdateSlide(finalSlide, true, `AI: ${instruction.slice(0, 25)}`);
          }

          const msg = morphCheck.matched
            ? isKo
              ? `${morphCheck.actionDescription} 완료`
              : "Layout updated"
            : isBlockUpdate && effectiveTarget
            ? isKo
              ? `${effectiveTarget.shortLabel} 업데이트 완료`
              : `${effectiveTarget.shortLabel} updated`
            : attachedPayload
            ? isKo
              ? "이미지 반영 완료"
              : "Image applied"
            : isKo
            ? "슬라이드 업데이트 완료"
            : "Slide updated";
          setHasUnrevertedAiEdit(true);
          slideCtx.triggerToast(msg);
        }
      }
    } catch (err: any) {
      console.error("AI Command execution error:", err);
      const fallbackMorph =
        scope === "current-slide" ? detectLayoutMorphCommand(instruction) : { matched: false, targetLayout: undefined, actionDescription: "" };
      if (fallbackMorph.matched && fallbackMorph.targetLayout) {
        const locallyMorphed = morphSlideToLayout(activeSlideSnapshot, fallbackMorph.targetLayout);
        slideCtx.handleUpdateSlide(
          locallyMorphed,
          true,
          `${isKo ? "레이아웃 변환" : "Layout"}: ${fallbackMorph.actionDescription}`
        );
        const msg = isKo ? `${fallbackMorph.actionDescription} 반영 완료` : "Layout updated";
        setHasUnrevertedAiEdit(true);
        slideCtx.triggerToast(msg);
      } else {
        slideCtx.triggerToast(
          isKo ? `AI 처리 실패: ${err?.message || "오류가 발생했습니다."}` : `AI failed: ${err?.message || "Unknown error."}`
        );
      }
    } finally {
      setIsProcessing(false);
      setProgressStep("");
      focusInputSoon();
    }
  };

  const handleExecutePrompt = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const activePrompt =
      promptInput.trim() ||
      (attachedImage
        ? isKo
          ? "첨부된 이미지를 분석하여 슬라이드에 배치하고 내용을 업데이트해줘."
          : "Analyze this attached image, place it on the slide, and update content."
        : "");
    if (!activePrompt || isProcessing) return;

    const attachedPayload: AttachedImagePayload | null = attachedImage
      ? {
          data: attachedImage.base64,
          mimeType: attachedImage.mimeType,
          name: attachedImage.name,
          size: attachedImage.file?.size,
        }
      : null;

    await runInstruction({
      instruction: activePrompt,
      scope: targetScope,
      tone: selectedTone,
      attachedPayload,
    });
  };

  const handleInlineUndo = () => {
    if (isProcessing || !slideCtx.canUndo) return;
    slideCtx.handleManualUndo();
    setHasUnrevertedAiEdit(false);
    focusInputSoon();
  };

  const handleInlineRetry = async () => {
    if (isProcessing || !lastExecution) return;
    if (hasUnrevertedAiEdit && slideCtx.canUndo) {
      slideCtx.undo();
      setHasUnrevertedAiEdit(false);
    }
    await runInstruction({
      instruction: lastExecution.prompt,
      scope: lastExecution.scope,
      tone: lastExecution.tone,
      attachedPayload: lastExecution.attachedPayload,
      baseSlideOverride: lastExecution.baseSlide,
      baseSlideIndexOverride: lastExecution.baseSlideIndex,
      targetSnapshotOverride: lastExecution.targetSnapshot,
      isRetry: true,
    });
  };

  const renderTargetIcon = (target: RecognizedTarget) => {
    if (target.kind === "text-range") {
      return <Type className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" />;
    }
    if (target.kind === "overlay-element") {
      if (target.element.type === "shape") return <Square className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" />;
      if (target.element.type === "icon") return <Sparkles className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" />;
      if (target.element.type === "image") return <ImageIcon className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" />;
      if (target.element.type === "connector") return <GitCommitHorizontal className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" />;
      return <Type className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" />;
    }
    return <Layers className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" />;
  };

  const activeToneObj = useMemo(
    () => TONE_PRESETS.find((t) => t.id === selectedTone) || TONE_PRESETS[0],
    [selectedTone]
  );

  const placeholderText =
    targetScope === "selected-target" && recognizedTarget
      ? isKo
        ? `선택한 ${recognizedTarget.shortLabel}에 대한 수정 지시 입력...`
        : `Instruct how to edit ${recognizedTarget.shortLabel}...`
      : attachedImage
      ? isKo
        ? "첨부 이미지로 수행할 작업 입력..."
        : "Describe what to do with this image..."
      : targetScope === "next-slide"
      ? isKo
        ? "추가할 다음 슬라이드 내용 설명..."
        : "Describe the next slide to generate..."
      : isKo
      ? "슬라이드를 어떻게 다듬고 바꿀까요?"
      : "How would you like to refine this slide?";

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      void handleExecutePrompt();
    }
  };

  return (
    <div
      ref={windowRef}
      data-ai-floating-window="true"
      style={{
        left: `${windowPos.x}px`,
        top: `${windowPos.y}px`,
      }}
      className={`fixed ${Z_LAYERS.floatingWindow} pointer-events-auto w-[400px] sm:w-[440px] max-w-[calc(100vw-16px)]`}
    >
      <div
        className={`bg-[var(--bg-surface)] border transition-[border-color,box-shadow] duration-150 ${
          isDraggingWindow
            ? "border-[var(--border-strong)] shadow-[0_12px_28px_-6px_rgba(17,24,39,0.12)] dark:shadow-[0_20px_48px_-10px_rgba(0,0,0,0.75)]"
            : "border-[var(--border-hairline)] shadow-[0_8px_24px_-6px_rgba(17,24,39,0.08)] dark:shadow-[0_14px_36px_-8px_rgba(0,0,0,0.6)]"
        } rounded-xl w-full overflow-visible flex flex-col text-[var(--text-primary)] font-sans relative`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          onChange={handleFileInputChange}
          className="hidden"
        />

        {isDraggingOver && (
          <div className="absolute inset-0 z-30 bg-[var(--bg-surface)]/95 border-2 border-dashed border-[var(--accent-solid)] rounded-xl flex flex-col items-center justify-center text-[var(--text-primary)] pointer-events-none p-4">
            <UploadCloud className="w-6 h-6 text-[var(--accent-ink)] mb-1.5" strokeWidth={1.5} />
            <p className="text-xs font-medium text-[var(--text-primary)]">
              {isKo ? "이미지를 여기에 드롭하세요" : "Drop an image here"}
            </p>
          </div>
        )}

        {/* Slim Draggable Micro-Header */}
        <div
          onPointerDown={handleWindowDragStart}
          className="px-3.5 py-2 border-b border-[var(--border-hairline)] rounded-t-xl flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal className="w-3.5 h-3.5 text-[var(--text-muted)]/70 shrink-0" strokeWidth={1.5} />
            <Sparkles className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" strokeWidth={1.5} />
            <span className="text-[12px] font-semibold text-[var(--text-primary)] tracking-tight truncate">
              {isKo ? "AI 프롬프트" : "AI Prompt"}
            </span>
          </div>

          <div className="flex items-center gap-0.5 shrink-0" data-no-drag="true">
            {/* Borderless Subtle Model Selector */}
            <div className="relative" ref={modelMenuRef}>
              <Tooltip label={isKo ? "AI 모델 변경" : "Switch AI model"} side="top">
                <button
                  id="btn-ai-model-dropdown"
                  type="button"
                  onClick={() => {
                    const nextOpen = !modelMenuOpen;
                    setModelMenuOpen(nextOpen);
                    setToneMenuOpen(false);
                    if (nextOpen) {
                      void refreshLiveModels(false, aiConfig);
                    }
                  }}
                  className={`h-7 px-2 rounded-md text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    modelMenuOpen
                      ? "bg-[var(--hover-surface)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
                  }`}
                  aria-label={isKo ? "AI 모델 선택" : "Select AI Model"}
                  aria-expanded={modelMenuOpen}
                >
                  <Cpu className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                  <span className="max-w-[130px] truncate font-medium">
                    {activeModelDisplayLabel}
                  </span>
                  <ChevronDown
                    className={`w-3 h-3 text-[var(--text-muted)] shrink-0 transition-transform duration-150 ${
                      modelMenuOpen ? "rotate-180" : ""
                    }`}
                    strokeWidth={1.5}
                  />
                </button>
              </Tooltip>

              {modelMenuOpen && (
                <PopoverSurface
                  id="ai-model-dropdown-menu"
                  className="absolute right-0 top-full mt-1.5 w-60"
                >
                  <div className="px-3.5 py-1 flex items-center justify-between">
                    <span className="text-[10px] font-medium text-[var(--text-muted)]">
                      {isKo ? "AI 모델 선택" : "Select AI Model"}
                    </span>
                    <IconButton
                      type="button"
                      size="xs"
                      onClick={() => void refreshLiveModels(true, aiConfig)}
                      disabled={isLoadingModels}
                      tooltip={isKo ? "모델 목록 새로고침" : "Refresh models"}
                      aria-label={isKo ? "모델 목록 새로고침" : "Refresh models"}
                    >
                      <RefreshCw className={`w-3 h-3 ${isLoadingModels ? "animate-spin" : ""}`} strokeWidth={1.5} />
                    </IconButton>
                  </div>

                  {isLoadingModels && liveModels.length === 0 ? (
                    <div className="px-3.5 py-2 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--text-secondary)] shrink-0" />
                      <span>{isKo ? "연결된 모델 조회 중..." : "Discovering live models..."}</span>
                    </div>
                  ) : liveModels.length > 0 ? (
                    liveModels.map((m) => {
                      const isSelected =
                        m.provider === aiConfig.provider && m.modelName === aiConfig.modelName;
                      return (
                        <PopoverMenuItem
                          key={m.id}
                          active={isSelected}
                          onClick={() => handleLiveModelSelect(m)}
                          trailing={
                            isSelected ? (
                              <Check className="w-3.5 h-3.5 text-[var(--text-primary)]" strokeWidth={1.5} />
                            ) : undefined
                          }
                        >
                          {m.label}
                        </PopoverMenuItem>
                      );
                    })
                  ) : (
                    <PopoverSectionLabel className="py-2 text-xs font-normal">
                      {isKo ? "연결된 실시간 모델 없음" : "No live models connected"}
                    </PopoverSectionLabel>
                  )}

                  <PopoverMenuItem
                    active={aiConfig.provider === "offline-rule"}
                    onClick={handleOfflineRuleSelect}
                    trailing={
                      aiConfig.provider === "offline-rule" ? (
                        <Check className="w-3.5 h-3.5 text-[var(--text-primary)]" strokeWidth={1.5} />
                      ) : undefined
                    }
                  >
                    {isKo ? "오프라인 규칙 엔진" : "Offline Rules"}
                  </PopoverMenuItem>

                  <PopoverDivider />
                  <PopoverMenuItem
                    icon={<Settings2 className="w-3.5 h-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />}
                    onClick={() => {
                      setModelMenuOpen(false);
                      modalCtx.openModal("aiSettings");
                    }}
                  >
                    {isKo ? "AI 엔진·헌법 상세 설정..." : "Engine & Constitution Settings..."}
                  </PopoverMenuItem>
                </PopoverSurface>
              )}
            </div>

            <IconButton
              type="button"
              size="xs"
              onClick={() => modalCtx.closeModal("aiPromptBar")}
              disabled={isProcessing}
              tooltip={isKo ? "닫기" : "Close"}
              shortcut="Esc"
              aria-label={isKo ? "닫기" : "Close"}
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            </IconButton>
          </div>
        </div>

        {/* Whisper-Thin Contextual Target / Progress Strip (Only rendered when active) */}
        {isProcessing ? (
          <div className="px-3.5 py-1.5 bg-[var(--accent-tint)] border-b border-[var(--border-hairline)] flex items-center gap-2 text-[11.5px] font-medium text-[var(--accent-ink)]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-ink)] shrink-0" />
            <span className="truncate">{progressStep}</span>
          </div>
        ) : recognizedTarget ? (
          <div className="px-3.5 py-1.5 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[11.5px]">
            <div className="flex items-center gap-1.5 min-w-0">
              {recognizedTarget.kind === "overlay-element" &&
              recognizedTarget.element.type === "image" &&
              recognizedTarget.element.content ? (
                <img
                  src={recognizedTarget.element.content}
                  alt={isKo ? "선택된 이미지" : "Selected"}
                  className="w-4 h-4 rounded object-cover border border-[var(--border-strong)] shrink-0"
                />
              ) : (
                renderTargetIcon(recognizedTarget)
              )}
              <span className="font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0">
                {recognizedTarget.shortLabel}
              </span>
              {recognizedTarget.preview && (
                <>
                  <span className="text-[var(--text-muted)]/60 shrink-0" aria-hidden="true">·</span>
                  <span className="text-[var(--text-muted)] truncate">
                    {recognizedTarget.kind === "text-range"
                      ? `"${recognizedTarget.preview}"`
                      : recognizedTarget.preview}
                  </span>
                </>
              )}
            </div>

            <IconButton
              type="button"
              size="xs"
              onClick={handleClearSelection}
              tooltip={isKo ? "선택 인식 해제" : "Clear selection target"}
              aria-label={isKo ? "선택 인식 해제" : "Clear selection target"}
            >
              <X className="w-3 h-3" strokeWidth={1.5} />
            </IconButton>
          </div>
        ) : null}

        {/* Phase 1: Inline 3-Variant Style Redesign Preview Strip */}
        {redesignVariants && redesignVariants.length > 0 && !isProcessing && (
          <div className="px-3 py-2.5 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-primary)]">
                <Palette className="w-3.5 h-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
                <span>{isKo ? "스타일 시안 선택" : "Style Variants"}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRedesignApplyAll((prev) => !prev)}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium border transition-colors cursor-pointer ${
                    redesignApplyAll
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--text-primary)]"
                      : "bg-transparent text-[var(--text-muted)] border-[var(--border-hairline)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {isKo ? "전체 덱 적용" : "Apply All"}
                </button>
                <IconButton
                  type="button"
                  size="xs"
                  onClick={() => setRedesignVariants(null)}
                  tooltip={isKo ? "시안 닫기" : "Dismiss variants"}
                  aria-label={isKo ? "시안 닫기" : "Dismiss variants"}
                >
                  <X className="w-3 h-3" strokeWidth={1.5} />
                </IconButton>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {redesignVariants.map((variant) => {
                const isApplied = appliedVariantId === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => {
                      const activeSlide = slideCtx.activeSlide;
                      if (!activeSlide) return;
                      if (redesignApplyAll) {
                        const updatedAll = slideCtx.slides.map((s) => ({
                          ...s,
                          customBg: variant.customBg,
                          customAccentColor: variant.customAccentColor,
                          customAccentSecondary: variant.customAccentSecondary,
                          customBadgeBg: variant.customBadgeBg,
                          customBadgeText: variant.customBadgeText,
                        }));
                        slideCtx.setSlidesWithHistory(
                          updatedAll,
                          `AI ${isKo ? "전체 스타일 변경" : "Deck Style"}: ${isKo ? variant.nameKo : variant.nameEn}`,
                          slideCtx.activeSlideIndex,
                          true
                        );
                        slideCtx.triggerToast(
                          isKo
                            ? `"${variant.nameKo}" 스타일을 전체 슬라이드에 적용했습니다.`
                            : `Applied "${variant.nameEn}" across all slides.`
                        );
                      } else {
                        const updatedSlide: SlideData = {
                          ...activeSlide,
                          layout: (variant.layout as SlideLayout) || activeSlide.layout,
                          customBg: variant.customBg,
                          customAccentColor: variant.customAccentColor,
                          customAccentSecondary: variant.customAccentSecondary,
                          customBadgeBg: variant.customBadgeBg,
                          customBadgeText: variant.customBadgeText,
                        };
                        slideCtx.handleUpdateSlide(
                          updatedSlide,
                          true,
                          `AI ${isKo ? "스타일 리디자인" : "Redesign"}: ${isKo ? variant.nameKo : variant.nameEn}`
                        );
                        slideCtx.triggerToast(
                          isKo
                            ? `"${variant.nameKo}" 스타일 적용 완료`
                            : `Applied "${variant.nameEn}"`
                        );
                      }
                      setAppliedVariantId(variant.id);
                      setHasUnrevertedAiEdit(true);
                    }}
                    className={`text-left p-2 rounded-lg border transition-colors cursor-pointer bg-[var(--bg-surface)] ${
                      isApplied
                        ? "border-[var(--text-primary)] ring-1 ring-[var(--text-primary)]/20"
                        : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div
                      className="w-full h-9 rounded-md border border-black/10 dark:border-white/10 p-1.5 flex flex-col justify-between mb-1.5"
                      style={{ backgroundColor: variant.customBg }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="w-6 h-1.5 rounded-sm"
                          style={{ backgroundColor: variant.customBadgeBg }}
                        />
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: variant.customAccentColor }}
                        />
                      </div>
                      <div className="flex gap-1">
                        <span
                          className="flex-1 h-1 rounded-sm opacity-80"
                          style={{ backgroundColor: variant.customAccentColor }}
                        />
                        <span
                          className="w-4 h-1 rounded-sm opacity-50"
                          style={{ backgroundColor: variant.customAccentSecondary }}
                        />
                      </div>
                    </div>
                    <div className="text-[11px] font-medium text-[var(--text-primary)] truncate">
                      {isKo ? variant.nameKo : variant.nameEn}
                    </div>
                    <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                      {variant.layout}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Phase 2: Saved Template Design Injection Picker Strip */}
        {templatePickerOpen && !isProcessing && (
          <div className="px-3 py-2.5 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-primary)]">
                <LayoutTemplate className="w-3.5 h-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
                <span>{isKo ? "템플릿 디자인 주입" : "Inject Saved Template"}</span>
              </div>
              <IconButton
                type="button"
                size="xs"
                onClick={() => setTemplatePickerOpen(false)}
                tooltip={isKo ? "닫기" : "Close"}
                aria-label={isKo ? "닫기" : "Close"}
              >
                <X className="w-3 h-3" strokeWidth={1.5} />
              </IconButton>
            </div>

            {slideCtx.customTemplates.length === 0 ? (
              <div className="px-2.5 py-2 rounded-lg border border-dashed border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)]">
                {isKo
                  ? "아직 저장된 개인 템플릿이 없습니다. 하단 슬라이드 썸네일을 우클릭해 템플릿으로 저장한 뒤 바로 주입할 수 있습니다."
                  : "No saved templates yet. Right-click any slide thumbnail to save a reusable design template."}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 max-h-[140px] overflow-y-auto pr-0.5">
                {slideCtx.customTemplates.map((tpl) => {
                  const bg = tpl.slide.customBg || "#f8fafc";
                  const accent = tpl.slide.customAccentColor || "#2563eb";
                  const badge = tpl.slide.customBadgeBg || accent;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => void handleInjectTemplate(tpl)}
                      className="text-left p-2 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--bg-surface)] transition-colors cursor-pointer"
                    >
                      <div
                        className="w-full h-8 rounded-md border border-black/10 dark:border-white/10 p-1.5 flex flex-col justify-between mb-1.5"
                        style={{ backgroundColor: bg }}
                      >
                        <span className="w-5 h-1 rounded-sm" style={{ backgroundColor: badge }} />
                        <span className="w-full h-1 rounded-sm opacity-80" style={{ backgroundColor: accent }} />
                      </div>
                      <div className="text-[11px] font-medium text-[var(--text-primary)] truncate">
                        {tpl.name}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                        {tpl.slide.layout}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Phase 2: Vision Reference Style Extraction Preview Strip */}
        {extractedStyle && !isProcessing && (
          <div className="px-3 py-2.5 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex items-center -space-x-1 shrink-0">
                  {[
                    extractedStyle.customBg,
                    extractedStyle.customAccentColor,
                    extractedStyle.customAccentSecondary,
                    extractedStyle.customBadgeBg,
                  ].map((hex, i) => (
                    <span
                      key={i}
                      className="w-3.5 h-3.5 rounded-full border border-black/15 dark:border-white/20"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <div className="min-w-0">
                  <div className="text-[11.5px] font-semibold text-[var(--text-primary)] truncate">
                    {isKo ? extractedStyle.styleNameKo : extractedStyle.styleNameEn}
                  </div>
                </div>
              </div>
              <IconButton
                type="button"
                size="xs"
                onClick={() => setExtractedStyle(null)}
                tooltip={isKo ? "닫기" : "Dismiss"}
                aria-label={isKo ? "닫기" : "Dismiss"}
              >
                <X className="w-3 h-3" strokeWidth={1.5} />
              </IconButton>
            </div>

            {(extractedStyle.rationaleKo || extractedStyle.rationaleEn) && (
              <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                {isKo ? extractedStyle.rationaleKo : extractedStyle.rationaleEn}
              </p>
            )}

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const activeSlide = slideCtx.activeSlide;
                  if (!activeSlide) return;
                  slideCtx.handleUpdateSlide(
                    {
                      ...activeSlide,
                      layout: (extractedStyle.layout as SlideLayout) || activeSlide.layout,
                      customBg: extractedStyle.customBg,
                      customAccentColor: extractedStyle.customAccentColor,
                      customAccentSecondary: extractedStyle.customAccentSecondary,
                      customBadgeBg: extractedStyle.customBadgeBg,
                      customBadgeText: extractedStyle.customBadgeText,
                    },
                    true,
                    `AI ${isKo ? "레퍼런스 스타일 적용" : "Ref Style"}: ${extractedStyle.styleNameKo}`
                  );
                  setExtractedAppliedMode("slide");
                  setHasUnrevertedAiEdit(true);
                  slideCtx.triggerToast(
                    isKo ? "현재 슬라이드에 추출 스타일을 적용했습니다." : "Applied extracted style to slide."
                  );
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  extractedAppliedMode === "slide"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--text-primary)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {isKo ? "현재 슬라이드" : "This Slide"}
              </button>

              <button
                type="button"
                onClick={() => {
                  const updatedAll = slideCtx.slides.map((s) => ({
                    ...s,
                    customBg: extractedStyle.customBg,
                    customAccentColor: extractedStyle.customAccentColor,
                    customAccentSecondary: extractedStyle.customAccentSecondary,
                    customBadgeBg: extractedStyle.customBadgeBg,
                    customBadgeText: extractedStyle.customBadgeText,
                  }));
                  slideCtx.setSlidesWithHistory(
                    updatedAll,
                    `AI ${isKo ? "전체 레퍼런스 스타일 적용" : "Deck Ref Style"}: ${extractedStyle.styleNameKo}`,
                    slideCtx.activeSlideIndex,
                    true
                  );
                  setExtractedAppliedMode("deck");
                  setHasUnrevertedAiEdit(true);
                  slideCtx.triggerToast(
                    isKo ? "전체 슬라이드에 추출 스타일을 적용했습니다." : "Applied extracted style to deck."
                  );
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  extractedAppliedMode === "deck"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--text-primary)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {isKo ? "전체 덱 적용" : "Whole Deck"}
              </button>

              <button
                type="button"
                onClick={() => {
                  const now = Date.now();
                  const kit: BrandKit = {
                    id: `bk_ai_${now}`,
                    name: isKo ? extractedStyle.styleNameKo : extractedStyle.styleNameEn,
                    primaryColor: extractedStyle.customBg,
                    secondaryColor: extractedStyle.customAccentSecondary,
                    accentColor: extractedStyle.customAccentColor,
                    headingFont: slideCtx.displayedTheme.headingFont || "Pretendard",
                    bodyFont: slideCtx.displayedTheme.bodyFont || "Pretendard",
                    logoPosition: "top-right",
                    surfaceMode: extractedStyle.surfaceMode,
                    createdAt: now,
                    updatedAt: now,
                  };
                  void slideCtx.saveBrandKit(kit).then(() => {
                    slideCtx.triggerToast(
                      isKo
                        ? `"${kit.name}" 브랜드 키트로 저장되었습니다.`
                        : `Saved "${kit.name}" to Brand Kits.`
                    );
                  });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-[var(--border-hairline)] bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <BookmarkPlus className="w-3 h-3" strokeWidth={1.5} />
                <span>{isKo ? "브랜드 키트 저장" : "Save Brand Kit"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Seamless Flush Prompt Composer (Zero nested bordered boxes) */}
        <form onSubmit={handleExecutePrompt} className="flex flex-col">
          <div className="px-3.5 pt-3 pb-2.5">
            <textarea
              ref={inputRef}
              rows={1}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
              readOnly={isProcessing}
              placeholder={placeholderText}
              className={`w-full max-h-[108px] overflow-y-auto resize-none bg-transparent border-0 p-0 text-[13px] leading-[1.5] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/80 focus:outline-none font-sans ${
                isProcessing ? "opacity-65 cursor-wait" : ""
              }`}
            />

            {attachedImage && (
              <div className="mt-2 pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[11.5px] text-[var(--text-secondary)]">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={attachedImage.previewUrl}
                    alt={isKo ? "첨부 이미지" : "Attached"}
                    className="w-6 h-6 object-cover rounded border border-[var(--border-strong)] shrink-0"
                  />
                  <span className="truncate font-medium">{attachedImage.name}</span>
                  <span className="text-[10.5px] font-mono text-[var(--text-muted)] tabular-nums shrink-0">
                    {attachedImage.sizeFormatted}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void handleExtractStyleFromAttachment()}
                    className="px-2 py-0.5 rounded-md text-[10.5px] font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isKo ? "스타일 추출" : "Extract Style"}
                  </button>
                  <IconButton
                    type="button"
                    size="xs"
                    onClick={() => setAttachedImage(null)}
                    tooltip={isKo ? "첨부 이미지 삭제" : "Remove attachment"}
                    aria-label={isKo ? "첨부 이미지 삭제" : "Remove attachment"}
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </IconButton>
                </div>
              </div>
            )}
          </div>

          {/* Unified Compact Bottom Bar: Scope Segments (Left) + Icon Utilities & Send (Right) */}
          <div className="px-2.5 py-2 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] rounded-b-xl flex items-center justify-between gap-2">
            {/* Compact Scope Segmented Tabs */}
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--hover-surface)] border border-[var(--border-hairline)] min-w-0">
              {recognizedTarget && (
                <button
                  type="button"
                  onClick={() => setTargetScope("selected-target")}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap max-w-[100px] truncate ${
                    targetScope === "selected-target"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent"
                  }`}
                >
                  {recognizedTarget.shortLabel}
                </button>
              )}

              <button
                type="button"
                onClick={() => setTargetScope("current-slide")}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  targetScope === "current-slide"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent"
                }`}
              >
                {isKo ? `슬라이드 ${slideCtx.activeSlideIndex + 1}` : `Slide ${slideCtx.activeSlideIndex + 1}`}
              </button>

              <button
                type="button"
                onClick={() => setTargetScope("next-slide")}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  targetScope === "next-slide"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent"
                }`}
              >
                {isKo ? "새 슬라이드" : "Next Slide"}
              </button>
            </div>

            {/* Right Icon Utility & Send Cluster */}
            <div className="flex items-center gap-1 shrink-0">
              <IconButton
                type="button"
                size="xs"
                onClick={() => {
                  setPromptInput((prev) =>
                    prev.trim().startsWith("이미지:") || prev.trim().toLowerCase().startsWith("image:")
                      ? prev
                      : isKo
                      ? "이미지: "
                      : "Image: "
                  );
                  focusInputSoon();
                }}
                disabled={isProcessing}
                tooltip={isKo ? "프롬프트 이미지 생성" : "Generate image"}
                aria-label={isKo ? "프롬프트 이미지 생성" : "Generate image"}
              >
                <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
              </IconButton>

              <IconButton
                type="button"
                size="xs"
                onClick={() => {
                  setPromptInput((prev) =>
                    prev.trim().startsWith("차트:") || prev.trim().toLowerCase().startsWith("chart:")
                      ? prev
                      : isKo
                      ? "차트: "
                      : "Chart: "
                  );
                  focusInputSoon();
                }}
                disabled={isProcessing}
                tooltip={isKo ? "프롬프트 차트 위젯 삽입" : "Insert chart widget"}
                aria-label={isKo ? "프롬프트 차트 위젯 삽입" : "Insert chart widget"}
              >
                <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.5} />
              </IconButton>

              <IconButton
                type="button"
                size="xs"
                active={templatePickerOpen}
                onClick={() => {
                  setTemplatePickerOpen((prev) => !prev);
                  setRedesignVariants(null);
                  setExtractedStyle(null);
                }}
                disabled={isProcessing}
                tooltip={isKo ? "저장된 템플릿 디자인 주입" : "Inject saved template"}
                aria-label={isKo ? "저장된 템플릿 디자인 주입" : "Inject saved template"}
              >
                <LayoutTemplate className="w-3.5 h-3.5" strokeWidth={1.5} />
              </IconButton>

              <IconButton
                type="button"
                size="xs"
                active={Boolean(redesignVariants?.length)}
                onClick={() => {
                  if (isProcessing || !slideCtx.activeSlide) return;
                  setTemplatePickerOpen(false);
                  setExtractedStyle(null);
                  void runInstruction({
                    instruction: isKo ? "스타일 리디자인 3종 추천" : "Suggest 3 style redesigns",
                    scope: "current-slide",
                    tone: selectedTone,
                    attachedPayload: null,
                  });
                }}
                disabled={isProcessing}
                tooltip={isKo ? "AI 스타일 시안 3종" : "AI style redesign (3 variants)"}
                aria-label={isKo ? "AI 스타일 시안 3종" : "AI style redesign (3 variants)"}
              >
                <Palette className="w-3.5 h-3.5" strokeWidth={1.5} />
              </IconButton>

              <IconButton
                type="button"
                size="xs"
                active={Boolean(attachedImage)}
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                tooltip={isKo ? "이미지 첨부" : "Attach image"}
                aria-label={isKo ? "이미지 첨부" : "Attach image"}
              >
                <Paperclip className="w-3.5 h-3.5" strokeWidth={1.5} />
              </IconButton>

              <IconButton
                type="button"
                size="xs"
                onClick={handleInlineUndo}
                disabled={isProcessing || !slideCtx.canUndo}
                tooltip={isKo ? "되돌리기" : "Undo"}
                shortcut="⌘Z"
                aria-label={isKo ? "되돌리기" : "Undo"}
              >
                <Undo2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              </IconButton>

              <IconButton
                type="button"
                size="xs"
                onClick={handleInlineRetry}
                disabled={isProcessing || !lastExecution}
                tooltip={isKo ? "다시 실행" : "Retry"}
                aria-label={isKo ? "다시 실행" : "Retry"}
              >
                <RotateCw className="w-3.5 h-3.5" strokeWidth={1.5} />
              </IconButton>

              {/* Tone Popover Menu Trigger */}
              <div className="relative" ref={toneMenuRef}>
                <IconButton
                  type="button"
                  size="xs"
                  hasDropdown
                  active={toneMenuOpen || selectedTone !== "quiet-luxury"}
                  onClick={() => {
                    setToneMenuOpen((prev) => !prev);
                    setModelMenuOpen(false);
                  }}
                  disabled={isProcessing}
                  tooltip={
                    isKo
                      ? `어조 · ${activeToneObj.badge}`
                      : `Tone · ${activeToneObj.labelEn}`
                  }
                  aria-label={isKo ? "어조 선택" : "Tone options"}
                  aria-expanded={toneMenuOpen}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />
                </IconButton>

                {toneMenuOpen && (
                  <PopoverSurface className="absolute right-0 bottom-full mb-2 w-56">
                    <PopoverSectionLabel>
                      {isKo ? "문체·어조 프리셋" : "Tone Preset"}
                    </PopoverSectionLabel>
                    {TONE_PRESETS.map((t) => {
                      const isActive = selectedTone === t.id;
                      return (
                        <PopoverMenuItem
                          key={t.id}
                          active={isActive}
                          onClick={() => {
                            handleToneSelect(t.id);
                            setToneMenuOpen(false);
                            focusInputSoon();
                          }}
                          trailing={
                            isActive ? (
                              <Check className="w-3.5 h-3.5 text-[var(--text-primary)]" strokeWidth={1.5} />
                            ) : undefined
                          }
                        >
                          {isKo ? t.labelKo : t.labelEn}
                        </PopoverMenuItem>
                      );
                    })}
                  </PopoverSurface>
                )}
              </div>

              <div className="w-px h-3.5 bg-[var(--border-hairline)] mx-0.5" aria-hidden="true" />

              <Tooltip
                label={isProcessing ? (isKo ? "적용 중..." : "Applying...") : isKo ? "실행" : "Run"}
                shortcut="↵"
                side="top"
              >
                <button
                  type="submit"
                  disabled={(!promptInput.trim() && !attachedImage) || isProcessing}
                  className="w-7 h-7 rounded-lg bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-white transition disabled:opacity-35 cursor-pointer flex items-center justify-center shrink-0"
                  aria-label={isKo ? "프롬프트 실행" : "Run prompt"}
                >
                  {isProcessing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ArrowUp className="w-3.5 h-3.5" strokeWidth={2} />
                  )}
                </button>
              </Tooltip>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
