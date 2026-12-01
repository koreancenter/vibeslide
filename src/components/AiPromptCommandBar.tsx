import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  ArrowRight,
  Loader2,
  X,
  Cpu,
  Wand2,
  CheckCircle2,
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
  Minimize2,
  Maximize2,
  SlidersHorizontal,
  Check,
  Settings2,
} from "lucide-react";
import { useSlideContext } from "../context/SlideContext";
import { useModalContext } from "../context/ModalContext";
import {
  aiSlideAssist,
  aiGenerateNextSlide,
  polishElementWithAi,
  aiOverlayElementAssist,
  AttachedImagePayload,
} from "../utils/api";
import { loadAiModelConfig, saveAiModelConfig, TONE_PRESETS } from "../utils/aiModelConfig";
import { detectLayoutMorphCommand, morphSlideToLayout } from "../utils/slideMorpher";
import {
  AiModelConfig,
  AiProviderType,
  AiTonePreset,
  CanvasElement,
  SelectedCanvasText,
  SlideData,
} from "../types";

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

interface QuickModelOption {
  id: string;
  provider: AiProviderType;
  modelName: string;
  labelKo: string;
  labelEn: string;
  subKo: string;
  subEn: string;
}

const AI_MODEL_OPTIONS: QuickModelOption[] = [
  {
    id: "gemini-4-hydrogen",
    provider: "gemini-cloud",
    modelName: "gemini-4-hydrogen",
    labelKo: "Gemini 4 Hydrogen",
    labelEn: "Gemini 4 Hydrogen",
    subKo: "기본 고속 클라우드 모델",
    subEn: "Fast default cloud model",
  },
  {
    id: "gemini-3.1-flash-lite",
    provider: "gemini-cloud",
    modelName: "gemini-3.1-flash-lite",
    labelKo: "Gemini 3.1 Flash Lite",
    labelEn: "Gemini 3.1 Flash Lite",
    subKo: "초고속 경량 모델",
    subEn: "Ultra-fast lightweight",
  },
  {
    id: "local-ollama",
    provider: "local-ollama",
    modelName: "llama3.2",
    labelKo: "로컬 프라이빗 (Ollama)",
    labelEn: "Local Private (Ollama)",
    subKo: "사내 로컬 엔드포인트",
    subEn: "Local Ollama endpoint",
  },
  {
    id: "offline-rule",
    provider: "offline-rule",
    modelName: "offline-rule",
    labelKo: "오프라인 규칙 엔진",
    labelEn: "Offline Rules",
    subKo: "네트워크 없이 즉시 실행",
    subEn: "Built-in local rules",
  },
];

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
        return clampPosition(parsed.x, parsed.y, 480, 320);
      }
    }
  } catch {
    // Ignore storage read error
  }
  const defaultWidth = Math.min(480, window.innerWidth - 24);
  const defaultX = window.innerWidth > 980 ? window.innerWidth - defaultWidth - 24 : Math.round((window.innerWidth - defaultWidth) / 2);
  const defaultY = Math.max(64, window.innerHeight - 360);
  return clampPosition(defaultX, defaultY, defaultWidth, 320);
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

  const [isCompact, setIsCompact] = useState<boolean>(true);
  const [modelMenuOpen, setModelMenuOpen] = useState<boolean>(false);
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
  const dragSessionRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    width: number;
    height: number;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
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

  // Refresh AI config when opened or when settings modal closes
  useEffect(() => {
    if (isOpen && !isAiSettingsOpen) {
      const cfg = loadAiModelConfig();
      setAiConfig(cfg);
      setSelectedTone(cfg.tone || "quiet-luxury");
    }
  }, [isOpen, isAiSettingsOpen]);

  // Sync posRef with React windowPos
  useEffect(() => {
    posRef.current = windowPos;
  }, [windowPos]);

  // Initial focus only on mount/open
  useEffect(() => {
    if (isOpen) {
      const clamped = clampPosition(
        posRef.current.x,
        posRef.current.y,
        windowRef.current?.offsetWidth || 480,
        windowRef.current?.offsetHeight || 260
      );
      posRef.current = clamped;
      setWindowPos(clamped);
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setModelMenuOpen(false);
    }
  }, [isOpen]);

  // Clamp window inside viewport on resize or expand/compact toggle
  useEffect(() => {
    if (!isOpen) return;
    const syncClamp = () => {
      const w = windowRef.current?.offsetWidth || (isCompact ? 450 : 490);
      const h = windowRef.current?.offsetHeight || (isCompact ? 180 : 280);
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
  }, [isOpen, isCompact, recognizedTarget?.kind]);

  // Close AI model dropdown on outside click
  useEffect(() => {
    if (!modelMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [modelMenuOpen]);

  // Esc closes model dropdown first, or floating window if focus is inside
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (modelMenuOpen) {
          e.preventDefault();
          e.stopPropagation();
          setModelMenuOpen(false);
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
  }, [isOpen, isProcessing, modelMenuOpen, modalCtx]);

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

  const handleModelOptionSelect = (option: QuickModelOption) => {
    const nextConfig: AiModelConfig = {
      ...aiConfig,
      provider: option.provider,
      modelName:
        option.provider === "local-ollama"
          ? aiConfig.provider === "local-ollama" && aiConfig.modelName
            ? aiConfig.modelName
            : option.modelName
          : option.modelName,
    };
    setAiConfig(nextConfig);
    saveAiModelConfig(nextConfig);
    setModelMenuOpen(false);
    focusInputSoon();
  };

  const activeModelDisplayLabel = useMemo(() => {
    if (aiConfig.provider === "local-ollama") {
      return `Ollama · ${aiConfig.modelName || "llama3.2"}`;
    }
    if (aiConfig.provider === "offline-rule") {
      return isKo ? "오프라인 규칙" : "Offline Rules";
    }
    const matched = AI_MODEL_OPTIONS.find(
      (opt) => opt.provider === "gemini-cloud" && opt.modelName === aiConfig.modelName
    );
    if (matched) return isKo ? matched.labelKo : matched.labelEn;
    return "Gemini 4 Hydrogen";
  }, [aiConfig.provider, aiConfig.modelName, isKo]);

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
      return <Type className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
    }
    if (target.kind === "overlay-element") {
      if (target.element.type === "shape") return <Square className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
      if (target.element.type === "icon") return <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
      if (target.element.type === "image") return <ImageIcon className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
      if (target.element.type === "connector") return <GitCommitHorizontal className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
      return <Type className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
    }
    return <Layers className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
  };

  const placeholderText =
    targetScope === "selected-target" && recognizedTarget
      ? isKo
        ? `선택된 '${recognizedTarget.shortLabel}' 수정 지시 입력...`
        : `Describe how to edit selected ${recognizedTarget.shortLabel}...`
      : isCompact
      ? isKo
        ? "AI 프롬프트 입력 (슬라이드 또는 선택 대상)..."
        : "Enter AI instruction..."
      : attachedImage
      ? isKo
        ? "첨부 이미지와 함께 실행할 지시사항 입력..."
        : "Enter instruction for the attached image..."
      : isKo
      ? "슬라이드 수정 또는 생성 내용을 입력하세요..."
      : "Describe how to edit or generate a slide...";

  return (
    <div
      ref={windowRef}
      data-ai-floating-window="true"
      style={{
        left: `${windowPos.x}px`,
        top: `${windowPos.y}px`,
      }}
      className={`fixed z-40 pointer-events-auto ${
        isCompact ? "w-[440px] sm:w-[480px]" : "w-[470px] sm:w-[510px]"
      } max-w-[calc(100vw-16px)]`}
    >
      <div
        className={`bg-[#0e1118]/95 backdrop-blur-xl border ${
          isDraggingWindow
            ? "border-blue-500/60 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
            : "border-white/[0.12] shadow-2xl"
        } rounded-2xl w-full overflow-visible flex flex-col text-slate-200 font-sans relative`}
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
          <div className="absolute inset-0 z-30 bg-[#090b0f]/95 border-2 border-dashed border-blue-400 rounded-2xl flex flex-col items-center justify-center text-white pointer-events-none p-5">
            <UploadCloud className="w-8 h-8 text-blue-400 mb-2" />
            <p className="text-sm font-semibold text-white">
              {isKo ? "이미지를 여기에 드롭하세요" : "Drop an image here"}
            </p>
          </div>
        )}

        {/* Draggable Floating Window Title Bar */}
        <div
          onPointerDown={handleWindowDragStart}
          className="px-4 py-2.5 bg-[#121620] border-b border-white/[0.08] rounded-t-2xl flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
          title={isKo ? "드래그하여 창 이동" : "Drag to move window"}
        >
          <div className="flex items-center space-x-2 min-w-0">
            <GripHorizontal className="w-4 h-4 text-slate-500 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-white tracking-tight truncate">
              {isKo ? "AI 명령어 프롬프트" : "AI Command Prompt"}
            </span>
          </div>

          <div className="flex items-center space-x-1 shrink-0" data-no-drag="true">
            {/* Direct AI Model Dropdown Selector */}
            <div className="relative" ref={modelMenuRef}>
              <button
                id="btn-ai-model-dropdown"
                type="button"
                onClick={() => setModelMenuOpen((prev) => !prev)}
                className={`text-[11px] px-2 py-1 rounded-lg border flex items-center space-x-1.5 transition cursor-pointer whitespace-nowrap ${
                  modelMenuOpen
                    ? "bg-blue-600/15 border-blue-500/45 text-white"
                    : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-slate-200 hover:text-white"
                }`}
                title={isKo ? "AI 모델 선택" : "Select AI Model"}
                aria-label={isKo ? "AI 모델 선택" : "Select AI Model"}
                aria-expanded={modelMenuOpen}
              >
                <Cpu className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span className="max-w-[130px] truncate font-medium">
                  {activeModelDisplayLabel}
                </span>
                <ChevronDown
                  className={`w-3 h-3 text-slate-400 shrink-0 transition-transform ${
                    modelMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {modelMenuOpen && (
                <div
                  id="ai-model-dropdown-menu"
                  className="absolute right-0 top-full mt-1.5 w-60 bg-[#121620] border border-white/[0.12] rounded-xl shadow-2xl py-1.5 z-50 text-slate-200"
                >
                  <div className="px-3 py-1 text-[10px] font-medium text-slate-500">
                    {isKo ? "AI 모델 선택" : "Select AI Model"}
                  </div>
                  {AI_MODEL_OPTIONS.map((opt) => {
                    const isSelected =
                      opt.provider === aiConfig.provider &&
                      (opt.provider !== "gemini-cloud" ||
                        (aiConfig.modelName || "gemini-4-hydrogen") === opt.modelName);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleModelOptionSelect(opt)}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs transition cursor-pointer ${
                          isSelected
                            ? "bg-blue-600/15 text-white"
                            : "hover:bg-white/[0.06] text-slate-300 hover:text-white"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-medium truncate">
                            {isKo ? opt.labelKo : opt.labelEn}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {isKo ? opt.subKo : opt.subEn}
                          </div>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                      </button>
                    );
                  })}

                  <div className="my-1 border-t border-white/[0.08]" />
                  <button
                    type="button"
                    onClick={() => {
                      setModelMenuOpen(false);
                      modalCtx.openModal("aiSettings");
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-white/[0.06] text-slate-300 hover:text-white flex items-center gap-2 text-[11px] transition cursor-pointer"
                  >
                    <Settings2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{isKo ? "AI 엔진·헌법 상세 설정..." : "Engine & Constitution Settings..."}</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setIsCompact((prev) => !prev);
                focusInputSoon();
              }}
              className="p-1.5 rounded-lg hover:bg-white/[0.08] text-slate-400 hover:text-white transition cursor-pointer"
              title={isCompact ? (isKo ? "어조 옵션 펼치기" : "Show tone options") : isKo ? "창 접기" : "Collapse options"}
              aria-label={isCompact ? (isKo ? "어조 옵션 펼치기" : "Expand") : isKo ? "창 접기" : "Minimize"}
            >
              {isCompact ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => modalCtx.closeModal("aiPromptBar")}
              disabled={isProcessing}
              className="p-1.5 rounded-lg hover:bg-white/[0.08] text-slate-400 hover:text-white transition cursor-pointer disabled:opacity-40"
              title={isKo ? "닫기" : "Close"}
              aria-label={isKo ? "닫기" : "Close"}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Selection Recognition Banner */}
        {recognizedTarget && (
          <div className="px-4 py-2 bg-blue-600/[0.08] border-b border-blue-500/25 flex items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              {recognizedTarget.kind === "overlay-element" &&
              recognizedTarget.element.type === "image" &&
              recognizedTarget.element.content ? (
                <img
                  src={recognizedTarget.element.content}
                  alt={isKo ? "선택된 이미지" : "Selected"}
                  className="w-6 h-6 rounded object-cover border border-white/15 shrink-0"
                />
              ) : (
                <div className="w-6 h-6 rounded-md bg-blue-600/20 border border-blue-500/35 flex items-center justify-center shrink-0">
                  {renderTargetIcon(recognizedTarget)}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-blue-200 truncate">
                  {recognizedTarget.label}
                </div>
                {recognizedTarget.preview && (
                  <div className="text-[11px] text-slate-400 truncate max-w-[330px]">
                    {recognizedTarget.kind === "text-range"
                      ? `"${recognizedTarget.preview}"`
                      : recognizedTarget.preview}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleClearSelection}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.08] transition cursor-pointer shrink-0"
              title={isKo ? "선택 인식 해제" : "Clear selection target"}
              aria-label={isKo ? "선택 인식 해제" : "Clear selection target"}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Inline Progress Strip */}
        {isProcessing && (
          <div className="px-4 py-1.5 bg-blue-600/15 border-b border-blue-500/25 flex items-center space-x-2 text-xs text-blue-200">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400 shrink-0" />
            <span className="truncate">{progressStep}</span>
          </div>
        )}

        {/* Prompt Input Form */}
        <form
          onSubmit={handleExecutePrompt}
          className={`p-3.5 bg-[#090b0f] ${!isCompact ? "border-b border-white/[0.08]" : ""}`}
        >
          <div className="relative flex items-center">
            {isProcessing ? (
              <Loader2 className="absolute left-3.5 w-4 h-4 text-blue-400 animate-spin pointer-events-none" />
            ) : (
              <Wand2 className="absolute left-3.5 w-4 h-4 text-blue-400 pointer-events-none" />
            )}
            <input
              ref={inputRef}
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              readOnly={isProcessing}
              placeholder={placeholderText}
              className={`w-full pl-10 pr-20 py-2.5 text-xs sm:text-sm bg-white/[0.04] border border-white/[0.1] focus:border-blue-500 rounded-xl text-white placeholder-slate-500 focus:outline-none transition font-sans ${
                isProcessing ? "opacity-70 cursor-wait" : ""
              }`}
            />

            <div className="absolute right-1.5 flex items-center space-x-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className={`p-1.5 rounded-lg transition cursor-pointer flex items-center justify-center ${
                  attachedImage
                    ? "text-blue-300 bg-blue-600/20 border border-blue-500/40"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.08]"
                }`}
                title={isKo ? "이미지 첨부" : "Attach image"}
                aria-label={isKo ? "이미지 첨부" : "Attach image"}
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <button
                type="submit"
                disabled={(!promptInput.trim() && !attachedImage) || isProcessing}
                className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition disabled:opacity-40 cursor-pointer flex items-center justify-center shrink-0"
                title={isProcessing ? (isKo ? "적용 중..." : "Applying...") : isKo ? "실행 (Enter)" : "Run (Enter)"}
                aria-label={isKo ? "프롬프트 실행" : "Run prompt"}
              >
                {isProcessing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {attachedImage && (
            <div className="mt-2.5 flex items-center justify-between text-xs text-slate-300">
              <div className="flex items-center space-x-2.5 min-w-0">
                <img
                  src={attachedImage.previewUrl}
                  alt={isKo ? "첨부 이미지" : "Attached"}
                  className="w-8 h-8 object-cover rounded-lg border border-white/[0.12] shrink-0"
                />
                <span className="truncate">{attachedImage.name}</span>
                <span className="text-[11px] font-mono text-blue-300 tabular-nums shrink-0">
                  {attachedImage.sizeFormatted}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 transition cursor-pointer"
                title={isKo ? "첨부 이미지 삭제" : "Remove attachment"}
                aria-label={isKo ? "첨부 이미지 삭제" : "Remove attachment"}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Scope Selector */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2.5 text-xs">
            <span className="text-slate-400 text-[11px] mr-0.5">{isKo ? "적용 대상" : "Scope"}</span>

            {recognizedTarget && (
              <button
                type="button"
                onClick={() => setTargetScope("selected-target")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer whitespace-nowrap border ${
                  targetScope === "selected-target"
                    ? "bg-blue-600/20 text-blue-200 border-blue-500/50"
                    : "bg-white/[0.04] text-slate-400 hover:text-white border-transparent"
                }`}
              >
                {isKo ? `선택: ${recognizedTarget.shortLabel}` : `Selected: ${recognizedTarget.shortLabel}`}
              </button>
            )}

            <button
              type="button"
              onClick={() => setTargetScope("current-slide")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer whitespace-nowrap tabular-nums border ${
                targetScope === "current-slide"
                  ? "bg-blue-600/15 text-blue-200 border-blue-500/45"
                  : "bg-white/[0.04] text-slate-400 hover:text-white border-transparent"
              }`}
            >
              {isKo ? `현재 슬라이드 ${slideCtx.activeSlideIndex + 1}` : `Current Slide ${slideCtx.activeSlideIndex + 1}`}
            </button>

            <button
              type="button"
              onClick={() => setTargetScope("next-slide")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer whitespace-nowrap border ${
                targetScope === "next-slide"
                  ? "bg-blue-600/15 text-blue-200 border-blue-500/45"
                  : "bg-white/[0.04] text-slate-400 hover:text-white border-transparent"
              }`}
            >
              {isKo ? "다음 슬라이드 생성" : "New Next Slide"}
            </button>
          </div>
        </form>

        {/* Optional Tone Panel when expanded */}
        {!isCompact && (
          <div className="p-3.5 bg-[#0e1118]">
            <div className="text-[11px] font-medium text-slate-400 mb-2">
              {isKo ? "어조 선택" : "Tone"}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TONE_PRESETS.map((t) => {
                const isActive = selectedTone === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleToneSelect(t.id)}
                    className={`p-2 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                      isActive
                        ? "bg-blue-600/15 border-blue-500/50 text-white"
                        : "bg-[#090b0f] border-white/[0.08] hover:border-white/20 text-slate-300"
                    }`}
                  >
                    <span className="text-xs font-medium truncate">
                      {isKo ? t.labelKo : t.labelEn}
                    </span>
                    {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Unified Icon-Only Bottom Action Bar (No small helper text) */}
        <div className="px-3.5 py-2 bg-[#121620] border-t border-white/[0.08] rounded-b-2xl flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={handleInlineUndo}
            disabled={isProcessing || !slideCtx.canUndo}
            className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-slate-200 disabled:opacity-35 disabled:pointer-events-none transition flex items-center justify-center cursor-pointer"
            title={isKo ? "되돌리기" : "Undo"}
            aria-label={isKo ? "되돌리기" : "Undo"}
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleInlineRetry}
            disabled={isProcessing || !lastExecution}
            className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-slate-200 disabled:opacity-35 disabled:pointer-events-none transition flex items-center justify-center cursor-pointer"
            title={isKo ? "다시 실행" : "Retry"}
            aria-label={isKo ? "다시 실행" : "Retry"}
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setIsCompact((prev) => !prev);
              focusInputSoon();
            }}
            disabled={isProcessing}
            className={`p-1.5 rounded-lg border transition flex items-center justify-center cursor-pointer disabled:opacity-40 ${
              !isCompact
                ? "bg-blue-600/20 border-blue-500/50 text-blue-200"
                : "bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.1] text-slate-200"
            }`}
            title={isKo ? "어조 옵션" : "Tone Options"}
            aria-label={isKo ? "어조 옵션" : "Tone Options"}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
