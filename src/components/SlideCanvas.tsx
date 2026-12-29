import React, { useMemo, useState, useEffect, useLayoutEffect, useRef } from "react";
import { motion } from "motion/react";
import { Loader2, Minimize2, Scissors } from "lucide-react";
import { SlideData, Language, PresentationTheme, SlideTransition } from "../types";
import { PRESENTATION_THEMES } from "../data/themes";
import { getAccessibleTheme } from "../utils/luminosity";
import { getJapaneseFallbackText } from "../utils/translationDictionary";
import { InlineEditableText } from "./InlineEditableText";
import { FloatingToolbar, PolishElementCallbackParams } from "./FloatingToolbar";
import { CoverLayout } from "./canvas/CoverLayout";
import { FullImageLayout } from "./canvas/FullImageLayout";
import { SlideFrameHeader } from "./canvas/SlideFrameHeader";
import { SlideFrameFooter } from "./canvas/SlideFrameFooter";
import { CanvasOverlays } from "./canvas/CanvasOverlays";
import { FreeFormOverlay, ConnectorDraftProp } from "./canvas/FreeFormOverlay";
import { LayoutDispatcher } from "./canvas/layouts/LayoutDispatcher";
import { useCanvasInteractions } from "./canvas/hooks/useCanvasInteractions";
import { aiSlideAssist, polishElementWithAi } from "../utils/api";
import { loadAiModelConfig } from "../utils/aiModelConfig";
import { CollabCursorsOverlay } from "./canvas/CollabCursorsOverlay";
import { useCollabContext } from "../context/CollabContext";
import { formatCssFontFamily, loadGoogleFont } from "../utils/googleFonts";
import { isSafeImageUrl } from "../utils/security";
import { canSplitSlide, computeSlideDensity } from "./canvas/slideDensity";

interface SlideCanvasProps {
  slide: SlideData;
  language: Language;
  theme: PresentationTheme;
  totalSlides: number;
  currentSlideIndex: number;
  scale?: number;
  buildInStep?: number;
  onEditField?: (field: keyof SlideData, value: any) => void;
  highlightedField?: string | null;
  previewTransition?: SlideTransition | null;
  onCanvasElementClick?: (field: string, index?: number) => void;
  onUpdateSlide?: (updatedSlide: SlideData, pushHistory?: boolean, actionName?: string) => void;
  onHighlightedFieldChange?: (field: string | null) => void;
  onClearTextSelection?: () => void;
  onLanguageChange?: (lang: Language) => void;
  selectedOverlayId?: string | null;
  onSelectOverlayId?: (id: string | null) => void;
  connectorDraft?: ConnectorDraftProp | null;
  onSetConnectorDraft?: React.Dispatch<React.SetStateAction<ConnectorDraftProp | null>>;
  onSplitSlide?: () => void;
}

export const SlideCanvas: React.FC<SlideCanvasProps> = ({
  slide,
  language,
  theme: rawTheme,
  totalSlides,
  currentSlideIndex,
  scale,
  buildInStep,
  onEditField,
  highlightedField,
  previewTransition,
  onCanvasElementClick,
  onUpdateSlide,
  onHighlightedFieldChange,
  onClearTextSelection,
  onLanguageChange,
  selectedOverlayId,
  onSelectOverlayId,
  connectorDraft,
  onSetConnectorDraft,
  onSplitSlide,
}) => {
  const canvasRef = React.useRef<HTMLDivElement>(null);
  const bodyViewportRef = useRef<HTMLDivElement>(null);
  const bodyContentRef = useRef<HTMLDivElement>(null);
  const collab = useCollabContext();

  const density = useMemo(() => computeSlideDensity(slide, language), [slide, language]);
  const [autoFitScale, setAutoFitScale] = useState(1);
  const [isOverflowClipped, setIsOverflowClipped] = useState(false);
  const [overflowPopoverOpen, setOverflowPopoverOpen] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressError, setCompressError] = useState<string | null>(null);

  const isContentFrame = slide.layout !== "cover" && slide.layout !== "full-image";

  // Close overflow popover when switching slides
  useEffect(() => {
    setOverflowPopoverOpen(false);
    setCompressError(null);
  }, [slide.id]);

  // Measure natural content height against available 16:9 body height and auto-fit cleanly
  useLayoutEffect(() => {
    if (!isContentFrame) {
      setAutoFitScale(1);
      setIsOverflowClipped(false);
      return;
    }

    const measure = () => {
      const vp = bodyViewportRef.current;
      const content = bodyContentRef.current;
      if (!vp || !content) return;
      const availH = vp.clientHeight;
      if (availH <= 0) return;
      const naturalH = content.scrollHeight;
      if (naturalH > availH + 2) {
        const rawScale = availH / naturalH;
        const clamped = Math.max(0.72, Math.min(1, rawScale));
        setAutoFitScale(Number(clamped.toFixed(3)));
        setIsOverflowClipped(rawScale < 0.72);
      } else {
        setAutoFitScale(1);
        setIsOverflowClipped(false);
      }
    };

    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && bodyViewportRef.current) ro.observe(bodyViewportRef.current);
    if (ro && bodyContentRef.current) ro.observe(bodyContentRef.current);
    return () => ro?.disconnect();
  }, [
    isContentFrame,
    slide.id,
    slide.layout,
    slide.bullets,
    slide.stats,
    slide.titleKo,
    slide.titleId,
    slide.subtitleKo,
    slide.subtitleId,
    language,
    density,
  ]);

  const handleAiCompressSlide = async () => {
    if (!onUpdateSlide || isCompressing) return;
    setIsCompressing(true);
    setCompressError(null);
    const isKo = language === "ko";
    try {
      const modelConfig = loadAiModelConfig();
      const updated = await aiSlideAssist(
        "condense",
        slide,
        isKo
          ? "핵심 수치와 의미는 유지하면서 16:9 한 장 안에 여유 있게 들어가도록 각 카드·불릿 설명을 1~2줄 이내로 간결하게 압축해 주세요."
          : "Keep all key facts and metrics, and condense each bullet/card description to 1–2 concise lines so everything fits comfortably on one 16:9 slide.",
        "concise",
        modelConfig
      );
      onUpdateSlide(
        { ...slide, ...updated, id: slide.id, layout: slide.layout },
        true,
        isKo ? "AI 문구 압축" : "AI Compress Slide Copy"
      );
      setOverflowPopoverOpen(false);
    } catch (err: any) {
      setCompressError(
        err?.message || (isKo ? "문구 압축 중 오류가 발생했습니다." : "Failed to compress slide copy.")
      );
    } finally {
      setIsCompressing(false);
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canvasRef.current || !collab.broadcastCursor) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      collab.broadcastCursor(x, y, currentSlideIndex);
    }
  };

  // Canvas Drag & Selection interaction hook
  const interactions = useCanvasInteractions({
    slide,
    onUpdateSlide,
    onCanvasElementClick,
    externalSelectedOverlayId: selectedOverlayId,
    onSelectOverlayId: (id) => {
      onSelectOverlayId?.(id);
      if (id) {
        onHighlightedFieldChange?.(null);
        onClearTextSelection?.();
      }
    },
  });

  useEffect(() => {
    interactions.resetSelection();
    interactions.setIsColliding(false);
  }, [slide.id]);

  const effectiveRawTheme = useMemo(() => {
    if (slide.themeOverride) {
      return PRESENTATION_THEMES.find((t) => t.id === slide.themeOverride) || rawTheme;
    }
    return rawTheme;
  }, [rawTheme, slide.themeOverride]);

  const theme = useMemo(() => {
    const baseTheme = getAccessibleTheme(effectiveRawTheme, slide.customBg);
    return {
      ...baseTheme,
      accentColor: slide.customAccentColor || baseTheme.accentColor,
      accentSecondary: slide.customAccentSecondary || baseTheme.accentSecondary,
      badgeBg: slide.customBadgeBg || baseTheme.badgeBg,
      badgeText: slide.customBadgeText || baseTheme.badgeText,
    };
  }, [
    effectiveRawTheme,
    slide.customBg,
    slide.customAccentColor,
    slide.customAccentSecondary,
    slide.customBadgeBg,
    slide.customBadgeText,
  ]);

  const activeBodyFont =
    slide.brandWatermark?.bodyFont || theme.bodyFont || theme.fontFamily;
  const activeHeadingFont =
    slide.brandWatermark?.headingFont || theme.headingFont || activeBodyFont;

  useEffect(() => {
    if (activeBodyFont) loadGoogleFont(activeBodyFont);
    if (activeHeadingFont && activeHeadingFont !== activeBodyFont) {
      loadGoogleFont(activeHeadingFont);
    }
  }, [activeBodyFont, activeHeadingFont]);

  const bodyFontCss = activeBodyFont
    ? formatCssFontFamily(activeBodyFont, "sans-serif")
    : undefined;
  const headingFontCss = activeHeadingFont
    ? formatCssFontFamily(activeHeadingFont, "sans-serif")
    : undefined;

  const brandLogoUrl = slide.brandWatermark?.logoUrl ?? theme.brandLogoUrl;
  const rawLogoPosition =
    slide.brandWatermark?.logoPosition ?? theme.brandLogoPosition ?? "top-right";
  const hideLogoOnTitle =
    Boolean(slide.brandWatermark?.hideOnTitleSlide) ||
    Boolean(theme.hideLogoOnTitleSlide) ||
    rawLogoPosition === "hidden-on-title";
  const shouldRenderBrandLogo =
    Boolean(brandLogoUrl && isSafeImageUrl(brandLogoUrl)) &&
    !(slide.layout === "cover" && hideLogoOnTitle);

  const logoPositionClass = useMemo(() => {
    if (rawLogoPosition === "top-left") {
      return slide.layout === "cover"
        ? "top-7 sm:top-10 left-8 sm:left-12"
        : "top-5 sm:top-6 left-6 sm:left-8";
    }
    if (rawLogoPosition === "bottom-right") {
      return slide.layout === "cover"
        ? "bottom-12 right-8 sm:right-12"
        : "bottom-10 sm:bottom-11 right-6 sm:right-8";
    }
    return slide.layout === "cover"
      ? "top-7 sm:top-10 right-56 sm:right-60"
      : "top-5 sm:top-6 right-24 sm:right-28";
  }, [rawLogoPosition, slide.layout]);

  const getText = (ko: string = "", id: string = "", ja?: string) => {
    if (language === "ko") return ko || id;
    if (language === "ja") return ja || getJapaneseFallbackText(ko || id) || id || ko;
    if (language === "id") return id || ko;
    if (language === "en") return id || ko;
    if (!ko && !id) return "";
    return id || ko;
  };

  const getRawText = (ko: string = "", id: string = "", ja?: string) => {
    if (language === "ko") return ko || id;
    if (language === "ja") return ja || getJapaneseFallbackText(ko || id) || id || ko;
    if (language === "id") return id || ko;
    if (language === "en") return id || ko;
    return `${ko} / ${id}`;
  };

  const currentTitle =
    language === "ko"
      ? (slide.titleKo || slide.titleId || "")
      : language === "ja"
      ? (slide.titleJa || getJapaneseFallbackText(slide.titleKo || slide.titleId) || slide.titleId || slide.titleKo || "")
      : (slide.titleId || slide.titleKo || "");

  const currentSubtitle =
    language === "ko"
      ? (slide.subtitleKo || slide.subtitleId || "")
      : language === "ja"
      ? (slide.subtitleJa || getJapaneseFallbackText(slide.subtitleKo || slide.subtitleId) || slide.subtitleId || slide.subtitleKo || "")
      : (slide.subtitleId || slide.subtitleKo || "");

  const cleanBullets = useMemo(() => {
    if (!slide.bullets || !Array.isArray(slide.bullets)) return [];
    return slide.bullets.filter((b) => {
      const bTitle = (
        language === "ko"
          ? (b.titleKo || b.titleId)
          : language === "ja"
          ? (b.titleJa || getJapaneseFallbackText(b.titleKo || b.titleId) || b.titleId || b.titleKo)
          : (b.titleId || b.titleKo) || ""
      ).trim();
      const bDesc = (
        language === "ko"
          ? (b.descKo || b.descId)
          : language === "ja"
          ? (b.descJa || getJapaneseFallbackText(b.descKo || b.descId) || b.descId || b.descKo)
          : (b.descId || b.descKo) || ""
      ).trim();
      const isDupTitle = bTitle && bTitle === currentTitle.trim();
      const isDupDesc = !bDesc || bDesc === currentSubtitle.trim();
      if (isDupTitle && isDupDesc) return false;
      return Boolean(bTitle || bDesc);
    });
  }, [slide.bullets, currentTitle, currentSubtitle, language]);

  const handleTitleChange = (val: string) => {
    if (onEditField) {
      if (language === "ko") onEditField("titleKo", val);
      else if (language === "ja") onEditField("titleJa", val);
      else onEditField("titleId", val);
    }
  };

  const handleSubtitleChange = (val: string) => {
    if (onEditField) {
      if (language === "ko") onEditField("subtitleKo", val);
      else if (language === "ja") onEditField("subtitleJa", val);
      else onEditField("subtitleId", val);
    }
  };

  const handleBulletTitleChange = (idx: number, val: string) => {
    if (onEditField && slide.bullets) {
      const newBullets = [...slide.bullets];
      newBullets[idx] = { ...newBullets[idx] };
      if (language === "ko") newBullets[idx].titleKo = val;
      else if (language === "ja") newBullets[idx].titleJa = val;
      else newBullets[idx].titleId = val;
      onEditField("bullets", newBullets);
    }
  };

  const handleBulletDescChange = (idx: number, val: string) => {
    if (onEditField && slide.bullets) {
      const newBullets = [...slide.bullets];
      newBullets[idx] = { ...newBullets[idx] };
      if (language === "ko") newBullets[idx].descKo = val;
      else if (language === "ja") newBullets[idx].descJa = val;
      else newBullets[idx].descId = val;
      onEditField("bullets", newBullets);
    }
  };

  const [imageUrlPopoverOpen, setImageUrlPopoverOpen] = useState(false);
  const [imageUrlDraft, setImageUrlDraft] = useState("");
  const [imageUrlError, setImageUrlError] = useState<string | null>(null);

  const handleImageChange = () => {
    setImageUrlDraft(slide.image?.url || "");
    setImageUrlError(null);
    setImageUrlPopoverOpen(true);
  };

  const handleImageUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isKo = language === "ko";
    const trimmed = imageUrlDraft.trim();
    if (!trimmed) {
      setImageUrlError(isKo ? "이미지 URL을 입력해 주세요." : "Please enter an image URL.");
      return;
    }
    if (!isSafeImageUrl(trimmed)) {
      setImageUrlError(
        isKo
          ? "안전한 https://, http:// 또는 이미지 data URL만 허용됩니다."
          : "Only safe https://, http://, or image data URLs are allowed."
      );
      return;
    }
    if (onEditField) {
      onEditField("image", {
        ...slide.image,
        url: trimmed,
        captionKo: slide.image?.captionKo || (isKo ? "시각 자료" : "Visual Asset"),
        captionId: slide.image?.captionId || "Visual Asset",
      });
    }
    setImageUrlPopoverOpen(false);
    setImageUrlError(null);
  };

  // Floating toolbar commands
  const handleBold = () => document.execCommand("bold", false);
  const handleItalic = () => document.execCommand("italic", false);
  const handleAlign = (align: "left" | "center" | "right") => {
    if (align === "left") document.execCommand("justifyLeft", false);
    if (align === "center") document.execCommand("justifyCenter", false);
    if (align === "right") document.execCommand("justifyRight", false);
  };
  const handleColorChange = (color: string) => document.execCommand("foreColor", false, color);

  // Target-Specific Element Polishing with Optimistic UI Patch
  const handlePolishElement = async (params: PolishElementCallbackParams) => {
    const { selectedText, fieldType, bulletIndex, instructions, tone } = params;
    if (!selectedText || !selectedText.trim()) return;

    const isKo = language === "ko";
    const isJa = language === "ja";
    const langKey = isKo ? "Ko" : isJa ? "Ja" : "Id";

    // 1. Resolve exact target field type and index
    let resolvedFieldType = fieldType;
    let resolvedBulletIndex = bulletIndex;

    if (!resolvedFieldType || resolvedFieldType === "text") {
      const curTitle = (slide[`title${langKey}` as keyof SlideData] as string) || (slide.titleKo || slide.titleId || "");
      const curSub = (slide[`subtitle${langKey}` as keyof SlideData] as string) || (slide.subtitleKo || slide.subtitleId || "");
      if (curTitle.includes(selectedText)) {
        resolvedFieldType = "title";
      } else if (curSub.includes(selectedText)) {
        resolvedFieldType = "subtitle";
      } else if (slide.bullets) {
        slide.bullets.forEach((b, idx) => {
          const descVal = (b[`desc${langKey}` as keyof typeof b] as string) || (b.descKo || b.descId || "");
          const titleVal = (b[`title${langKey}` as keyof typeof b] as string) || (b.titleKo || b.titleId || "");
          if (descVal.includes(selectedText)) {
            resolvedFieldType = "bullet-desc";
            resolvedBulletIndex = idx;
          } else if (titleVal.includes(selectedText)) {
            resolvedFieldType = "bullet-title";
            resolvedBulletIndex = idx;
          }
        });
      }
    }

    const computeReplaced = (existing: string, replacement: string) => {
      if (selectedText && existing && existing.includes(selectedText) && selectedText.length < existing.length) {
        return existing.replace(selectedText, replacement);
      }
      return replacement;
    };

    // Optimistic UI patch:
    // Update ONLY the corresponding field in SlideData without re-rendering the full slide array!
    const applyPatch = (text: string) => {
      if (resolvedFieldType === "title") {
        const key = `title${langKey}` as keyof SlideData;
        const currentVal = (slide[key] as string) || (slide.titleKo || slide.titleId || "");
        onEditField?.(key, computeReplaced(currentVal, text));
      } else if (resolvedFieldType === "subtitle") {
        const key = `subtitle${langKey}` as keyof SlideData;
        const currentVal = (slide[key] as string) || (slide.subtitleKo || slide.subtitleId || "");
        onEditField?.(key, computeReplaced(currentVal, text));
      } else if (resolvedFieldType === "bullet-title" && resolvedBulletIndex !== undefined && slide.bullets) {
        const newBullets = [...slide.bullets];
        if (newBullets[resolvedBulletIndex]) {
          const b = { ...newBullets[resolvedBulletIndex] };
          const key = `title${langKey}` as "titleKo" | "titleId" | "titleJa";
          b[key] = computeReplaced(b[key] || "", text);
          newBullets[resolvedBulletIndex] = b;
          onEditField?.("bullets", newBullets);
        }
      } else if (resolvedFieldType === "bullet-desc" && resolvedBulletIndex !== undefined && slide.bullets) {
        const newBullets = [...slide.bullets];
        if (newBullets[resolvedBulletIndex]) {
          const b = { ...newBullets[resolvedBulletIndex] };
          const key = `desc${langKey}` as "descKo" | "descId" | "descJa";
          b[key] = computeReplaced(b[key] || "", text);
          newBullets[resolvedBulletIndex] = b;
          onEditField?.("bullets", newBullets);
        }
      } else {
        const curTitle = (slide[`title${langKey}` as keyof SlideData] as string) || (slide.titleKo || "");
        const curSub = (slide[`subtitle${langKey}` as keyof SlideData] as string) || (slide.subtitleKo || "");
        if (curTitle.includes(selectedText)) {
          const key = `title${langKey}` as keyof SlideData;
          onEditField?.(key, computeReplaced(curTitle, text));
        } else if (curSub.includes(selectedText)) {
          const key = `subtitle${langKey}` as keyof SlideData;
          onEditField?.(key, computeReplaced(curSub, text));
        }
      }
    };

    // 1. Optimistic patch immediately (applies clean trimmed version instantly)
    const optimisticDraft = selectedText.trim();
    applyPatch(optimisticDraft);

    // 2. Call backend endpoint
    const slideContext = {
      category: isKo ? slide.categoryKo : slide.categoryId,
      title: isKo ? slide.titleKo : slide.titleId,
      subtitle: isKo ? slide.subtitleKo : slide.subtitleId,
      layout: slide.layout,
    };

    try {
      const revisedText = await polishElementWithAi({
        selectedText,
        fieldType: resolvedFieldType,
        slideContext,
        instructions,
        tone: tone || "quiet-luxury",
      });

      if (revisedText && revisedText.trim() && revisedText.trim() !== optimisticDraft) {
        applyPatch(revisedText.trim());
      }
    } catch (err: any) {
      console.warn("AI polish element notice:", err?.message || err);
    }
  };

  const transitionToPlay = previewTransition || slide.transition || "fade";

  const variants = {
    fade: { opacity: [0, 1], scale: 1, x: 0, rotateY: 0, clipPath: "inset(0 0% 0 0)" },
    "slide-in": { opacity: [0, 1], x: [-60, 0], scale: 1, rotateY: 0, clipPath: "inset(0 0% 0 0)" },
    wipe: { opacity: [0, 1], clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"], scale: 1, x: 0, rotateY: 0 },
    zoom: { opacity: [0, 1], scale: [0.94, 1], x: 0, rotateY: 0, clipPath: "inset(0 0% 0 0)" },
    flip: { opacity: [0, 1], rotateY: [90, 0], scale: 1, x: 0, clipPath: "inset(0 0% 0 0)" },
    none: { opacity: 1, scale: 1, x: 0, rotateY: 0, clipPath: "inset(0 0% 0 0)" },
  };

  const getTransitionProps = () => {
    if (transitionToPlay === "none") return { duration: 0 };
    return { duration: 0.35, ease: "easeInOut" };
  };

  return (
    <div
      ref={canvasRef}
      onMouseMove={handleCanvasMouseMove}
      onPointerDown={(e) => {
        const target = e.target as HTMLElement;
        if (!target.closest("[data-overlay-id]")) {
          if (connectorDraft?.active && onSetConnectorDraft) {
            onSetConnectorDraft(null);
          }
          if (interactions.selectedOverlayId) {
            interactions.setSelectedOverlayId(null);
          }
          if (interactions.editingOverlayId) {
            interactions.setEditingOverlayId(null);
          }
          if (
            !target.closest("[data-field-type]") &&
            !target.closest('[data-collision-zone="static"]') &&
            !target.closest("[data-slide-block]")
          ) {
            onHighlightedFieldChange?.(null);
            onClearTextSelection?.();
          }
        }
      }}
      className="relative w-full h-full slide-brand-scope overflow-hidden group/canvas"
      style={
        {
          perspective: "1000px",
          ...(bodyFontCss ? { "--slide-body-font": bodyFontCss } : {}),
          ...(headingFontCss ? { "--slide-heading-font": headingFontCss } : {}),
        } as React.CSSProperties
      }
      onDragOver={(e) => {
        if (interactions.draggedIndex !== null) {
          const colliding = interactions.checkCollision(e.clientX, e.clientY);
          if (colliding !== interactions.isColliding) {
            interactions.setIsColliding(colliding);
          }
          if (colliding) {
            interactions.setDragOverIndex(null);
            interactions.setSnappedCol(null);
            interactions.setSnappedRow(null);
          }
        }
      }}
    >
      {/* Floating Formatting Toolbar with AI Polish (editor canvas only) */}
      {(onEditField || onUpdateSlide) && (
        <FloatingToolbar
          containerRef={canvasRef}
          onBold={handleBold}
          onItalic={handleItalic}
          onAlign={handleAlign}
          onColorChange={handleColorChange}
          onPolishElement={handlePolishElement}
        />
      )}

      {/* Background (Solid or Image) */}
      <div
        className="absolute inset-0 transition-colors"
        style={{
          backgroundColor: slide.customBg || theme.canvasBg,
          backgroundImage: slide.customBg ? "none" : theme.backgroundImage,
        }}
      />

      <motion.div
        key={`${slide.id}-${transitionToPlay}`}
        animate="animate"
        variants={{
          animate: variants[transitionToPlay] || variants.fade,
        }}
        transition={getTransitionProps()}
        className="w-full h-full relative"
      >
        {/* Render Cover Layout */}
        {slide.layout === "cover" && (
          <CoverLayout
            slide={slide}
            theme={theme}
            totalSlides={totalSlides}
            currentSlideIndex={currentSlideIndex}
            currentTitle={currentTitle}
            currentSubtitle={currentSubtitle}
            onTitleChange={handleTitleChange}
            onSubtitleChange={handleSubtitleChange}
            highlightedField={highlightedField}
            onCanvasElementClick={onCanvasElementClick}
            getRawText={getRawText}
            language={language}
            onLanguageChange={onLanguageChange}
          />
        )}

        {/* Render Full-Image Layout */}
        {slide.layout === "full-image" && (
          <FullImageLayout
            slide={slide}
            theme={theme}
            totalSlides={totalSlides}
            currentSlideIndex={currentSlideIndex}
            currentTitle={currentTitle}
            currentSubtitle={currentSubtitle}
            onTitleChange={handleTitleChange}
            onSubtitleChange={handleSubtitleChange}
            onImageChange={handleImageChange}
            highlightedField={highlightedField}
            onCanvasElementClick={onCanvasElementClick}
            getRawText={getRawText}
            getText={getText}
            language={language}
          />
        )}

        {/* Render Other Layouts via Strategy Dispatcher */}
        {slide.layout !== "cover" && slide.layout !== "full-image" && (
          <div
            className={`w-full h-full aspect-video rounded-xl flex flex-col justify-between relative overflow-hidden shadow-[var(--shadow-float)] select-text ${
              density === "normal" ? "p-5 sm:p-7" : "p-4 sm:p-6"
            }`}
            style={{
              backgroundColor: theme.canvasBg,
              backgroundImage: slide.customBg ? "none" : theme.backgroundImage,
              color: theme.textColor,
              borderColor: theme.borderColor,
              borderWidth: 1,
            }}
          >
            {/* Header */}
            <SlideFrameHeader
              slide={slide}
              theme={theme}
              totalSlides={totalSlides}
              currentSlideIndex={currentSlideIndex}
              onImageChange={handleImageChange}
              getRawText={getRawText}
              language={language}
            />

            {/* Main Title & Subtitle */}
            <div className={`shrink-0 ${density === "tight" ? "my-1.5 space-y-0.5" : density === "compact" ? "my-2 space-y-1" : "my-2.5 space-y-1"}`}>
              <div
                className={`transition-all duration-150 rounded-lg p-1 -m-1 cursor-pointer ${
                  highlightedField === "title"
                    ? "ring-1.5 ring-blue-500/90 bg-blue-500/[0.08]"
                    : "hover:bg-black/[0.03]"
                }`}
                onClick={() => onCanvasElementClick?.("title")}
                data-collision-zone="static"
              >
                <InlineEditableText
                  value={currentTitle}
                  onChange={handleTitleChange}
                  tag="h2"
                  className={`font-bold tracking-tight ${
                    density === "tight"
                      ? "text-lg sm:text-xl mb-0.5"
                      : density === "compact"
                      ? "text-lg sm:text-[22px] mb-0.5"
                      : "text-xl sm:text-2xl mb-0.5"
                  }`}
                  fieldType="title"
                />
              </div>
              <div
                className={`transition-all duration-150 rounded-lg p-1 -m-1 cursor-pointer ${
                  highlightedField === "subtitle"
                    ? "ring-1.5 ring-blue-500/90 bg-blue-500/[0.08]"
                    : "hover:bg-black/[0.03]"
                }`}
                onClick={() => onCanvasElementClick?.("subtitle")}
                data-collision-zone="static"
              >
                <InlineEditableText
                  value={currentSubtitle}
                  onChange={handleSubtitleChange}
                  tag="p"
                  className={`${density === "tight" ? "text-[11px] sm:text-xs" : "text-xs sm:text-sm"} opacity-80`}
                  placeholder={language === "ko" ? "부제목을 입력하세요..." : "Enter subtitle..."}
                  fieldType="subtitle"
                />
              </div>
            </div>

            {/* Modular Content Body (min-h-0 prevents pushing footer off 16:9 canvas + Auto-Fit scaling) */}
            <div
              ref={bodyViewportRef}
              className={`flex-1 min-h-0 w-full flex flex-col my-1.5 overflow-hidden relative ${
                autoFitScale < 1 ? "justify-start" : "justify-center"
              }`}
            >
              <div
                ref={bodyContentRef}
                className={`w-full ${slide.layout === "split-info" && autoFitScale === 1 ? "h-full min-h-0" : ""}`}
                style={
                  autoFitScale < 1
                    ? {
                        width: `${100 / autoFitScale}%`,
                        transform: `scale(${autoFitScale})`,
                        transformOrigin: "top left",
                      }
                    : undefined
                }
              >
                <LayoutDispatcher
                  slide={slide}
                  theme={theme}
                  language={language}
                  getText={getText}
                  getRawText={getRawText}
                  highlightedField={highlightedField}
                  onCanvasElementClick={onCanvasElementClick}
                  onBulletTitleChange={handleBulletTitleChange}
                  onBulletDescChange={handleBulletDescChange}
                  onImageChange={handleImageChange}
                  selectedIndices={interactions.selectedIndices}
                  selectedType={interactions.selectedType}
                  draggedIndex={interactions.draggedIndex}
                  draggedType={interactions.draggedType}
                  dragOverIndex={interactions.dragOverIndex}
                  snappedCol={interactions.snappedCol}
                  snappedRow={interactions.snappedRow}
                  handleDragStart={interactions.handleDragStart}
                  handleDragOver={interactions.handleDragOver}
                  handleDrop={interactions.handleDrop}
                  handleDragEnd={interactions.handleDragEnd}
                  handleItemClick={interactions.handleItemClick}
                  cleanBullets={cleanBullets}
                  buildInStep={buildInStep}
                  buildInConfig={slide.buildInConfig}
                  density={density}
                />
              </div>
            </div>

            {/* Footer */}
            <SlideFrameFooter slide={slide} theme={theme} language={language} />

            {/* Stage 3: Quiet Overflow Indicator & Quick Fix Popover (Editable mode only) */}
            {Boolean(onUpdateSlide) && (autoFitScale < 0.96 || isOverflowClipped) && (
              <div className="absolute bottom-2 right-4 z-40">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOverflowPopoverOpen((v) => !v);
                    setCompressError(null);
                  }}
                  title={
                    language === "ko"
                      ? `내용 자동 맞춤 (${Math.round(autoFitScale * 100)}%) — 클릭하여 압축 또는 분할`
                      : `Auto-fit active (${Math.round(autoFitScale * 100)}%) — Click to condense or split`
                  }
                  aria-label={language === "ko" ? "슬라이드 넘침 해결 옵션 열기" : "Open slide overflow actions"}
                  className="inline-flex items-center gap-1.5 h-6 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 backdrop-blur-sm text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] shadow-sm transition-colors cursor-pointer"
                >
                  <span
                    className={`sb-jewel-dot ${isOverflowClipped ? "sb-jewel-rose" : "sb-jewel-amber"}`}
                    aria-hidden="true"
                  />
                  <span className="tnum">{Math.round(autoFitScale * 100)}%</span>
                </button>

                {overflowPopoverOpen && (
                  <div
                    className="sb-glass-popover absolute bottom-8 right-0 w-64 rounded-xl p-3 space-y-2.5 text-[var(--text-primary)] text-xs"
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    role="dialog"
                    aria-label={language === "ko" ? "슬라이드 넘침 정리" : "Fix slide overflow"}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 font-semibold text-xs">
                        <span
                          className={`sb-jewel-dot ${isOverflowClipped ? "sb-jewel-rose" : "sb-jewel-amber"}`}
                          aria-hidden="true"
                        />
                        <span>
                          {isOverflowClipped
                            ? language === "ko"
                              ? "내용이 16:9 영역을 초과함"
                              : "Content exceeds 16:9 bounds"
                            : language === "ko"
                            ? `자동 축소 적용 중 (${Math.round(autoFitScale * 100)}%)`
                            : `Auto-fitted to ${Math.round(autoFitScale * 100)}%`}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                        {language === "ko"
                          ? "가독성을 유지하려면 문구를 압축하거나 두 장으로 나누세요."
                          : "Condense copy or split into two slides for crisp readability."}
                      </p>
                    </div>

                    {compressError && (
                      <p className="text-[11px] text-red-600 dark:text-red-400 leading-snug">
                        {compressError}
                      </p>
                    )}

                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        disabled={isCompressing}
                        onClick={handleAiCompressSlide}
                        className="w-full h-8 px-2.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-60 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {isCompressing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Minimize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        )}
                        <span>
                          {isCompressing
                            ? language === "ko"
                              ? "압축 중..."
                              : "Compressing..."
                            : language === "ko"
                            ? "AI로 문구 압축"
                            : "Compress Copy with AI"}
                        </span>
                      </button>

                      {onSplitSlide && canSplitSlide(slide) && (
                        <button
                          type="button"
                          disabled={isCompressing}
                          onClick={() => {
                            setOverflowPopoverOpen(false);
                            onSplitSlide();
                          }}
                          className="w-full h-8 px-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--hover-surface)] disabled:opacity-60 text-[var(--text-primary)] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Scissors className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>{language === "ko" ? "2장으로 분할" : "Split into 2 Slides"}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Brand Kit Logo Watermark Overlay */}
        {shouldRenderBrandLogo && brandLogoUrl && (
          <div
            data-brand-watermark="true"
            className={`pointer-events-none select-none absolute z-20 flex items-center ${logoPositionClass}`}
          >
            <img
              src={brandLogoUrl}
              alt={slide.brandWatermark?.brandKitName || theme.name || "Brand Logo"}
              className="h-5 sm:h-6 max-w-[96px] sm:max-w-[112px] object-contain opacity-90 drop-shadow-sm"
            />
          </div>
        )}

        {/* Free-Form Canvas Overlay Layer (on top of active preset layout) */}
        <FreeFormOverlay
          elements={slide.overlayElements || []}
          slide={slide}
          buildInStep={buildInStep}
          canvasRef={canvasRef}
          theme={theme}
          editable={Boolean(onUpdateSlide)}
          selectedOverlayId={interactions.selectedOverlayId}
          editingOverlayId={interactions.editingOverlayId}
          draftOverlayElement={interactions.draftOverlayElement}
          activeSnapGuides={interactions.activeSnapGuides}
          isManipulatingOverlay={interactions.isManipulatingOverlay}
          liveRotationAngle={interactions.liveRotationAngle}
          connectorDraft={connectorDraft}
          onConnectorNodeClick={(elementId) => {
            if (!connectorDraft?.active || !onSetConnectorDraft) return;
            if (!connectorDraft.sourceId) {
              onSetConnectorDraft({ ...connectorDraft, sourceId: elementId });
            } else if (connectorDraft.sourceId === elementId) {
              onSetConnectorDraft({ ...connectorDraft, sourceId: null });
            } else {
              interactions.createSmartConnector(
                connectorDraft.sourceId,
                elementId,
                connectorDraft.connectorType,
                theme.accentColor || "#3b82f6"
              );
              onSetConnectorDraft(null);
            }
          }}
          onSelectOverlay={interactions.setSelectedOverlayId}
          onStartEditOverlay={interactions.setEditingOverlayId}
          onStartDrag={interactions.startOverlayDrag}
          onStartResize={interactions.startOverlayResize}
          onStartRotate={interactions.startOverlayRotate}
          onUpdateContent={interactions.updateOverlayContent}
          onUpdateStyle={interactions.updateOverlayStyle}
          onUpdateConnector={interactions.updateOverlayConnector}
          onBringToFront={interactions.bringOverlayToFront}
          onSendToBack={interactions.sendOverlayToBack}
          onBringForward={interactions.bringOverlayForward}
          onSendBackward={interactions.sendOverlayBackward}
          onAlignElement={interactions.alignOverlayElement}
          onDuplicateElement={interactions.duplicateOverlayElement}
          onDeleteElement={interactions.deleteOverlayElement}
          onNudgeElement={interactions.nudgeOverlayElement}
        />
      </motion.div>

      {/* Collaboration Live Peer Cursors Overlay */}
      <CollabCursorsOverlay currentSlideIndex={currentSlideIndex} />

      {/* Canvas Overlays (Grid & Collision) */}
      <CanvasOverlays
        slide={slide}
        draggedIndex={interactions.draggedIndex}
        snappedCol={interactions.snappedCol}
        snappedRow={interactions.snappedRow}
        isColliding={interactions.isColliding}
      />

      {/* Safe Inline Image URL Popover (replaces window.prompt) */}
      {imageUrlPopoverOpen && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
          onClick={() => setImageUrlPopoverOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={language === "ko" ? "이미지 URL 변경" : "Update image URL"}
        >
          <form
            onSubmit={handleImageUrlSubmit}
            onClick={(e) => e.stopPropagation()}
            className="sb-glass-popover w-full max-w-md rounded-xl p-4 space-y-3 text-[var(--text-primary)]"
          >
            <div className="text-sm font-semibold">
              {language === "ko" ? "이미지 URL 변경" : "Update image URL"}
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {language === "ko"
                ? "이미지 URL을 입력하거나 AI 프롬프트(Cmd+K)에서 이미지를 생성·첨부하세요."
                : "Enter an image URL, or generate/attach an image via AI Prompt (Cmd+K)."}
            </p>
            <input
              type="url"
              value={imageUrlDraft}
              onChange={(e) => {
                setImageUrlDraft(e.target.value);
                if (imageUrlError) setImageUrlError(null);
              }}
              placeholder="https://example.com/image.png"
              autoFocus
              className="w-full h-10 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
            />
            {imageUrlError && (
              <p className="text-xs text-red-600 dark:text-red-400">{imageUrlError}</p>
            )}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setImageUrlPopoverOpen(false)}
                className="h-8 px-3 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--hover-surface)] cursor-pointer transition-colors"
              >
                {language === "ko" ? "취소" : "Cancel"}
              </button>
              <button
                type="submit"
                className="h-8 px-3.5 rounded-lg text-xs font-semibold bg-[#2563eb] hover:bg-[#1d4ed8] text-white cursor-pointer transition-colors"
              >
                {language === "ko" ? "적용" : "Apply"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
