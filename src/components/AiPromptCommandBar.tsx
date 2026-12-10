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
} from "lucide-react";
import { useSlideContext } from "../context/SlideContext";
import { useModalContext } from "../context/ModalContext";
import {
  aiSlideAssist,
  aiGenerateNextSlide,
  polishElementWithAi,
  aiOverlayElementAssist,
  AttachedImagePayload,
  DiscoveredAiModel,
  fetchLiveGeminiModels,
  fetchLiveOllamaModels,
} from "../utils/api";
import { loadAiModelConfig, saveAiModelConfig, TONE_PRESETS } from "../utils/aiModelConfig";
import { detectLayoutMorphCommand, morphSlideToLayout } from "../utils/slideMorpher";
import {
  AiModelConfig,
  AiTonePreset,
  CanvasElement,
  SelectedCanvasText,
  SlideData,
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
      if (scope === "next-slide") {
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
        className={`bg-[var(--bg-surface)]/95 backdrop-blur-2xl border transition-shadow duration-150 ${
          isDraggingWindow
            ? "border-[var(--accent-solid)]/70 shadow-[0_24px_60px_-12px_rgba(24,23,21,0.28)] dark:shadow-[0_28px_70px_-12px_rgba(0,0,0,0.9)]"
            : "border-[var(--border-strong)] shadow-[0_18px_48px_-12px_rgba(24,23,21,0.18)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)]"
        } rounded-2xl w-full overflow-visible flex flex-col text-[var(--text-primary)] font-sans relative`}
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
          <div className="absolute inset-0 z-30 bg-[var(--bg-surface)]/95 border-2 border-dashed border-[var(--accent-solid)] rounded-2xl flex flex-col items-center justify-center text-[var(--text-primary)] pointer-events-none p-4">
            <UploadCloud className="w-6 h-6 text-[var(--accent-ink)] mb-1.5" strokeWidth={1.5} />
            <p className="text-xs font-medium text-[var(--text-primary)]">
              {isKo ? "이미지를 여기에 드롭하세요" : "Drop an image here"}
            </p>
          </div>
        )}

        {/* Slim Draggable Micro-Header */}
        <div
          onPointerDown={handleWindowDragStart}
          className="px-3.5 py-2 border-b border-[var(--border-hairline)] rounded-t-2xl flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal className="w-3.5 h-3.5 text-[var(--text-muted)]/70 shrink-0" strokeWidth={1.5} />
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" strokeWidth={1.5} />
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
                  className={`h-6 px-2 rounded-md text-[11px] flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                    modelMenuOpen
                      ? "bg-[var(--accent-tint)] text-[var(--accent-ink)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
                  }`}
                  aria-label={isKo ? "AI 모델 선택" : "Select AI Model"}
                  aria-expanded={modelMenuOpen}
                >
                  <Cpu className="w-3 h-3 text-[var(--accent-ink)] shrink-0" strokeWidth={1.5} />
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
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-ink)] shrink-0" />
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
                              <Check className="w-3.5 h-3.5 text-[var(--accent-ink)]" strokeWidth={1.5} />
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
                        <Check className="w-3.5 h-3.5 text-[var(--accent-ink)]" strokeWidth={1.5} />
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
          <div className="px-3.5 py-1.5 bg-[var(--accent-tint)]/75 border-b border-[var(--border-hairline)] flex items-center gap-2 text-[11.5px] font-medium text-[var(--accent-ink)]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-ink)] shrink-0" />
            <span className="truncate">{progressStep}</span>
          </div>
        ) : recognizedTarget ? (
          <div className="px-3.5 py-1.5 bg-[var(--bg-subtle)]/70 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[11.5px]">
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
              <span className="font-medium text-[var(--accent-ink)] whitespace-nowrap shrink-0">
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
            )}
          </div>

          {/* Unified Compact Bottom Bar: Scope Segments (Left) + Icon Utilities & Send (Right) */}
          <div className="px-2.5 py-2 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 rounded-b-2xl flex items-center justify-between gap-2">
            {/* Compact Scope Segmented Tabs */}
            <div className="flex items-center gap-0.5 min-w-0">
              {recognizedTarget && (
                <button
                  type="button"
                  onClick={() => setTargetScope("selected-target")}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition cursor-pointer whitespace-nowrap max-w-[100px] truncate ${
                    targetScope === "selected-target"
                      ? "bg-[var(--accent-tint)] text-[var(--accent-ink)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
                  }`}
                >
                  {recognizedTarget.shortLabel}
                </button>
              )}

              <button
                type="button"
                onClick={() => setTargetScope("current-slide")}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition cursor-pointer whitespace-nowrap tabular-nums ${
                  targetScope === "current-slide"
                    ? "bg-[var(--accent-tint)] text-[var(--accent-ink)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
                }`}
              >
                {isKo ? `슬라이드 ${slideCtx.activeSlideIndex + 1}` : `Slide ${slideCtx.activeSlideIndex + 1}`}
              </button>

              <button
                type="button"
                onClick={() => setTargetScope("next-slide")}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition cursor-pointer whitespace-nowrap ${
                  targetScope === "next-slide"
                    ? "bg-[var(--accent-tint)] text-[var(--accent-ink)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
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
                              <Check className="w-3.5 h-3.5 text-[var(--accent-ink)]" strokeWidth={1.5} />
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
                  className="w-7 h-7 rounded-lg bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-white transition disabled:opacity-35 cursor-pointer flex items-center justify-center shrink-0 shadow-xs"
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
