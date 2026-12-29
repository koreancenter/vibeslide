import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from "react";
import { CanvasElement, SlideData } from "../../types";
import { parseMarkdownToSlides, slidesToMarkdown } from "../../utils/markdownParser";
import { useSlideContext } from "../../context/SlideContext";
import { useModalContext } from "../../context/ModalContext";
import { aiSlideAssist, generateChartWithAi, generateImageWithAi } from "../../utils/api";
import { loadAiModelConfig } from "../../utils/aiModelConfig";
import { isLightBackground } from "../../utils/luminosity";
import { evaluateSlideHealth } from "./slideHealth";
import {
  Wand2,
  RefreshCw,
  AlertTriangle,
  BarChart3,
  Image as ImageIcon,
  Table2,
  Quote,
  Gauge,
  PlusSquare,
  UploadCloud,
  Orbit,
  Mic,
  X,
} from "lucide-react";

interface MarkdownPaneProps {
  slides: SlideData[];
  activeSlideIndex: number;
  onSelectSlide: (index: number) => void;
  onUpdateSlide?: (updated: SlideData, immediate?: boolean, actionDesc?: string) => void;
  onUpdateAllSlides?: (slides: SlideData[]) => void;
  onSyncMarkdownToSlides?: (slides: SlideData[]) => void;
  highlightedField?: string | null;
  onHighlightedFieldChange?: (field: string | null) => void;
  onOpenNotesTab?: () => void;
}

type SlashCommandItem = {
  key: string;
  trigger: string;
  aliases: string[];
  labelKo: string;
  labelEn: string;
  hintKo: string;
  hintEn: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
  kind: "ai-chart" | "ai-image" | "snippet" | "open-notes";
  snippet?: string;
};

const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    key: "chart",
    trigger: "/차트",
    aliases: ["chart", "graph", "차트", "그래프"],
    labelKo: "AI 차트 위젯",
    labelEn: "AI Chart Widget",
    hintKo: "예: /차트 Q1 120, Q2 155, Q3 190",
    hintEn: "e.g. /chart Q1 120, Q2 155, Q3 190",
    icon: BarChart3,
    kind: "ai-chart",
  },
  {
    key: "image",
    trigger: "/이미지",
    aliases: ["image", "photo", "img", "이미지", "사진"],
    labelKo: "AI 이미지 생성",
    labelEn: "AI Image",
    hintKo: "예: /이미지 미니멀 클라우드 네트워크",
    hintEn: "e.g. /image minimal cloud network",
    icon: ImageIcon,
    kind: "ai-image",
  },
  {
    key: "notes",
    trigger: "/노트",
    aliases: ["notes", "note", "script", "노트", "대본", "발표"],
    labelKo: "발표자 노트 편집",
    labelEn: "Open Speaker Notes",
    hintKo: "발표 노트 탭으로 이동해 AI 대본 작성",
    hintEn: "Switch to Speaker Notes tab",
    icon: Mic,
    kind: "open-notes",
  },
  {
    key: "callout",
    trigger: "/콜아웃",
    aliases: ["callout", "takeaway", "결론", "콜아웃", "시사점"],
    labelKo: "핵심 결론 문구",
    labelEn: "Key Takeaway",
    hintKo: "하단 시사점 강조 블록 삽입",
    hintEn: "Insert bottom takeaway block",
    icon: Quote,
    kind: "snippet",
    snippet: "> 핵심 시사점: 핵심 결론 한 줄을 입력하세요.",
  },
  {
    key: "table",
    trigger: "/비교표",
    aliases: ["table", "compare", "표", "비교표"],
    labelKo: "비교표 템플릿",
    labelEn: "Comparison Table",
    hintKo: "3열 마크다운 비교표 삽입",
    hintEn: "Insert 3-column table",
    icon: Table2,
    kind: "snippet",
    snippet: "| 구분 | 기존 방식 | 제안 방식 |\n| --- | --- | --- |\n| 속도 | 보통 | 3배 향상 |\n| 비용 | 높음 | 40% 절감 |",
  },
  {
    key: "kpi",
    trigger: "/통계",
    aliases: ["kpi", "stats", "통계", "지표", "수치"],
    labelKo: "핵심 지표(KPI)",
    labelEn: "KPI Bullets",
    hintKo: "수치 강조 항목 3개 삽입",
    hintEn: "Insert 3 KPI items",
    icon: Gauge,
    kind: "snippet",
    snippet: "- 매출 성장률: +42% 전년 대비\n- 고객 유지율: 94.8% 기록\n- 도입 기간: 평균 2주 단축",
  },
  {
    key: "slide",
    trigger: "/슬라이드",
    aliases: ["slide", "new", "break", "슬라이드", "새장"],
    labelKo: "새 슬라이드 구분",
    labelEn: "New Slide Break",
    hintKo: "--- 구분선과 새 제목 삽입",
    hintEn: "Insert --- page break",
    icon: PlusSquare,
    kind: "snippet",
    snippet: "\n---\n\n# 새 슬라이드 제목\n## 핵심 부제목을 입력하세요\n- 포인트 1\n- 포인트 2",
  },
];

function serializeSingleSlide(slide: SlideData): string {
  return slidesToMarkdown([slide]).trim();
}

export const MarkdownPane: React.FC<MarkdownPaneProps> = ({
  slides,
  activeSlideIndex,
  onSelectSlide,
  onUpdateSlide,
  onUpdateAllSlides,
  onSyncMarkdownToSlides,
  highlightedField,
  onHighlightedFieldChange,
  onOpenNotesTab,
}) => {
  const slideCtx = useSlideContext();
  const modalCtx = useModalContext();
  const { constitution, language } = slideCtx;
  const isKo = language === "ko";
  const activeSlide = slides[activeSlideIndex];

  // Scope: edit active slide only (safe focus) or full deck markdown
  const [scope, setScope] = useState<"slide" | "deck">("slide");
  const [rawMarkdown, setRawMarkdown] = useState<string>("");
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineGutterRef = useRef<HTMLDivElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const [activeLine, setActiveLine] = useState<number>(1);
  const [lineHeights, setLineHeights] = useState<number[]>([24]);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isRefiningSlide, setIsRefiningSlide] = useState<boolean>(false);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const [pendingDrop, setPendingDrop] = useState<{
    fileName: string;
    content: string;
    parsedSlides: SlideData[];
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [statusType, setStatusType] = useState<"info" | "warning" | "error">("info");

  // Slash command menu state
  const [slashQuery, setSlashQuery] = useState<string | null>(null);
  const [slashActiveIdx, setSlashActiveIdx] = useState<number>(0);

  const lines = useMemo(
    () => (rawMarkdown ? rawMarkdown.split("\n") : [""]),
    [rawMarkdown]
  );

  // Compute live slide health dots mapped to each heading line in the gutter
  const lineHealthDots = useMemo(() => {
    const map = new Map<number, ReturnType<typeof evaluateSlideHealth>>();
    if (scope === "slide") {
      if (activeSlide) {
        map.set(1, evaluateSlideHealth(activeSlide, activeSlideIndex, isKo));
      }
      return map;
    }

    let currentSlideIdx = 0;
    let expectHeading = true;
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed === "---") {
        currentSlideIdx += 1;
        expectHeading = true;
        return;
      }
      if (expectHeading && trimmed.startsWith("# ") && slides[currentSlideIdx]) {
        map.set(idx + 1, evaluateSlideHealth(slides[currentSlideIdx], currentSlideIdx, isKo));
        expectHeading = false;
      }
    });
    return map;
  }, [scope, activeSlide, activeSlideIndex, isKo, lines, slides]);

  const filteredSlashCommands = useMemo(() => {
    if (slashQuery === null) return [];
    const q = slashQuery.trim().toLowerCase();
    if (!q) return SLASH_COMMANDS;
    return SLASH_COMMANDS.filter(
      (cmd) =>
        cmd.trigger.toLowerCase().includes(q) ||
        cmd.aliases.some((a) => a.toLowerCase().includes(q)) ||
        cmd.labelKo.toLowerCase().includes(q) ||
        cmd.labelEn.toLowerCase().includes(q)
    );
  }, [slashQuery]);

  // Measure visual line heights (accounting for soft wraps)
  const measureLineHeights = useCallback(() => {
    const ta = textareaRef.current;
    const mirror = mirrorRef.current;
    if (!ta || !mirror) return;

    const cs = window.getComputedStyle(ta);
    const baseLineHeight = parseFloat(cs.lineHeight) || 24;

    mirror.style.width = `${ta.clientWidth}px`;
    mirror.style.fontFamily = cs.fontFamily;
    mirror.style.fontSize = cs.fontSize;
    mirror.style.fontWeight = cs.fontWeight;
    mirror.style.fontStyle = cs.fontStyle;
    mirror.style.lineHeight = cs.lineHeight;
    mirror.style.letterSpacing = cs.letterSpacing;
    mirror.style.fontFeatureSettings = cs.fontFeatureSettings;
    mirror.style.tabSize = cs.tabSize;
    mirror.style.paddingLeft = cs.paddingLeft;
    mirror.style.paddingRight = cs.paddingRight;
    mirror.style.wordBreak = cs.wordBreak;
    mirror.style.overflowWrap = cs.overflowWrap || "break-word";

    const nextHeights: number[] = [];
    const children = mirror.children;
    for (let i = 0; i < children.length; i++) {
      const rect = (children[i] as HTMLElement).getBoundingClientRect();
      nextHeights.push(Math.max(baseLineHeight, rect.height));
    }

    setLineHeights((prev) => {
      if (
        prev.length === nextHeights.length &&
        prev.every((h, idx) => Math.abs(h - nextHeights[idx]) < 0.1)
      ) {
        return prev;
      }
      return nextHeights;
    });

    if (lineGutterRef.current) {
      lineGutterRef.current.scrollTop = ta.scrollTop;
    }
  }, []);

  useLayoutEffect(() => {
    measureLineHeights();
  }, [lines, measureLineHeights]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;

    const observer = new ResizeObserver(() => measureLineHeights());
    observer.observe(ta);

    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measureLineHeights();
      });
    }

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [measureLineHeights]);

  // Sync slides -> rawMarkdown when not actively typing
  useEffect(() => {
    if (isFocused) return;
    if (scope === "slide" && activeSlide) {
      const md = serializeSingleSlide(activeSlide);
      if (md !== rawMarkdown) setRawMarkdown(md);
    } else if (scope === "deck" && slides.length > 0) {
      const md = slidesToMarkdown(slides);
      if (md !== rawMarkdown) setRawMarkdown(md);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slides, activeSlideIndex, scope, isFocused]);

  const commitMarkdownToSlides = useCallback(
    (mdText: string) => {
      if (scope === "slide") {
        if (!activeSlide || !onUpdateSlide) return;
        const parsed = parseMarkdownToSlides(mdText);
        if (parsed.length === 0) return;
        const p = parsed[0];
        const structureChanged =
          activeSlide.titleKo !== p.titleKo ||
          activeSlide.subtitleKo !== p.subtitleKo ||
          activeSlide.bullets?.length !== p.bullets?.length ||
          Boolean(activeSlide.customTable) !== Boolean(p.customTable) ||
          Boolean(activeSlide.image) !== Boolean(p.image);
        onUpdateSlide(
          {
            ...activeSlide,
            ...p,
            layout: structureChanged ? p.layout : activeSlide.layout || p.layout,
            id: activeSlide.id,
            slideNumber: activeSlide.slideNumber,
            overlayElements: activeSlide.overlayElements,
            customBg: activeSlide.customBg,
            customAccentColor: activeSlide.customAccentColor,
            customAccentSecondary: activeSlide.customAccentSecondary,
            customBadgeBg: activeSlide.customBadgeBg,
            customBadgeText: activeSlide.customBadgeText,
            brandWatermark: activeSlide.brandWatermark,
          },
          false
        );
        return;
      }

      if (!onSyncMarkdownToSlides) return;
      const parsed = parseMarkdownToSlides(mdText);
      const mergedSlides = parsed.map((p, i) => {
        const existing = slides[i] || {};
        const structureChanged =
          existing.titleKo !== p.titleKo ||
          existing.subtitleKo !== p.subtitleKo ||
          existing.bullets?.length !== p.bullets?.length ||
          Boolean(existing.customTable) !== Boolean(p.customTable) ||
          Boolean(existing.image) !== Boolean(p.image);

        return {
          ...existing,
          ...p,
          layout: structureChanged ? p.layout : existing.layout || p.layout,
          id: existing.id || p.id,
        } as SlideData;
      });
      onSyncMarkdownToSlides(mergedSlides);
    },
    [scope, activeSlide, onUpdateSlide, onSyncMarkdownToSlides, slides]
  );

  // Debounced sync while editing
  useEffect(() => {
    if (!isFocused) return;
    const handler = setTimeout(() => {
      commitMarkdownToSlides(rawMarkdown);
    }, 320);
    return () => clearTimeout(handler);
  }, [rawMarkdown, isFocused, commitMarkdownToSlides]);

  // Listen to highlightedField from canvas click-to-sync
  useEffect(() => {
    if (!highlightedField || !textareaRef.current || isFocused) return;
    const ta = textareaRef.current;
    const text = ta.value;

    let slideStartIndex = 0;
    let currentSlideText = text;
    if (scope === "deck") {
      const slideBlocks = text.split(/(?:^|\n)\s*---\s*(?:\n|$)/);
      for (let i = 0; i < activeSlideIndex; i++) {
        if (slideBlocks[i] !== undefined) {
          const sepMatch = text.slice(slideStartIndex).match(/(?:^|\n)\s*---\s*(?:\n|$)/);
          slideStartIndex += slideBlocks[i].length + (sepMatch ? sepMatch[0].length : 4);
        }
      }
      currentSlideText = slideBlocks[activeSlideIndex] || "";
    }

    let localIndex = -1;
    if (highlightedField === "title") {
      const match = currentSlideText.match(/(?:^|\n)#\s+/);
      if (match && match.index !== undefined) localIndex = match.index + (match[0].startsWith("\n") ? 1 : 0);
    } else if (highlightedField === "subtitle") {
      const match = currentSlideText.match(/(?:^|\n)##\s+/);
      if (match && match.index !== undefined) localIndex = match.index + (match[0].startsWith("\n") ? 1 : 0);
    } else if (highlightedField.startsWith("bullets-")) {
      const bulletIdx = parseInt(highlightedField.split("-")[1], 10);
      const regex = /(?:^|\n)[-*]\s+/g;
      let match;
      let count = 0;
      while ((match = regex.exec(currentSlideText)) !== null) {
        if (count === bulletIdx) {
          localIndex = match.index + (match[0].startsWith("\n") ? 1 : 0);
          break;
        }
        count++;
      }
    }

    if (localIndex !== -1) {
      const globalIndex = slideStartIndex + localIndex;
      const lineNum = text.substring(0, globalIndex).split("\n").length;
      setActiveLine(lineNum);
      let yOffset = 0;
      for (let i = 0; i < lineNum - 1 && i < lineHeights.length; i++) {
        yOffset += lineHeights[i] ?? 24;
      }
      ta.scrollTop = Math.max(0, yOffset - 72);
      if (lineGutterRef.current) lineGutterRef.current.scrollTop = ta.scrollTop;
    }
  }, [highlightedField, activeSlideIndex, isFocused, lineHeights, scope]);

  const syncCursorPosition = useCallback(
    (ta: HTMLTextAreaElement | null) => {
      if (!ta) return;
      const pos = ta.selectionStart;
      const textBefore = ta.value.substring(0, pos);
      const currentLineNum = textBefore.split("\n").length;
      setActiveLine(currentLineNum);

      if (scope === "deck") {
        const sections = textBefore.split(/\n\s*---\s*\n/);
        const targetIdx = Math.min(sections.length - 1, slides.length - 1);
        if (targetIdx >= 0 && targetIdx !== activeSlideIndex && onSelectSlide) {
          onSelectSlide(targetIdx);
        }
      }

      if (lineGutterRef.current) lineGutterRef.current.scrollTop = ta.scrollTop;

      // Detect slash command on the current logical line
      const allLines = ta.value.split("\n");
      const currentLineText = allLines[currentLineNum - 1] ?? "";
      const slashMatch = currentLineText.match(/^\/([^\s]*)$/);
      if (slashMatch) {
        setSlashQuery(slashMatch[1]);
        setSlashActiveIdx(0);
      } else {
        setSlashQuery(null);
      }

      // Bidirectional canvas highlighting
      let field: string | null = null;
      if (currentLineText.trim().startsWith("# ")) field = "title";
      else if (currentLineText.trim().startsWith("## ")) field = "subtitle";
      else if (currentLineText.trim().startsWith("- ") || currentLineText.trim().startsWith("* ")) {
        const sectionBefore =
          scope === "deck" ? textBefore.split(/\n\s*---\s*\n/).pop() || "" : textBefore;
        const bulletsCount = (sectionBefore.match(/^[-*]\s+/gm) || []).length;
        if (bulletsCount > 0) field = `bullets-${bulletsCount - 1}`;
      }
      onHighlightedFieldChange?.(field);
    },
    [scope, slides.length, activeSlideIndex, onSelectSlide, onHighlightedFieldChange]
  );

  const replaceCurrentLine = (newText: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const docLines = rawMarkdown.split("\n");
    const lineIdx = Math.max(0, Math.min(activeLine - 1, docLines.length - 1));
    docLines[lineIdx] = newText;
    const nextVal = docLines.join("\n");
    setRawMarkdown(nextVal);
    setSlashQuery(null);
    commitMarkdownToSlides(nextVal);
    requestAnimationFrame(() => ta.focus());
  };

  const executeInlineAiSlash = async (rawLine: string): Promise<boolean> => {
    const trimmed = rawLine.trim();
    const chartMatch = trimmed.match(/^\/(차트|chart)\s+(.+)/i);
    const imgMatch = trimmed.match(/^\/(이미지|image)\s+(.+)/i);

    if (!chartMatch && !imgMatch) return false;
    if (!activeSlide || !onUpdateSlide) return false;

    setSlashQuery(null);
    setIsRefiningSlide(true);
    setStatusType("info");

    try {
      if (chartMatch) {
        const chartPrompt = chartMatch[2].trim();
        setStatusMessage(isKo ? "AI 차트 위젯을 생성하는 중..." : "Generating chart widget...");
        const res = await generateChartWithAi({
          prompt: chartPrompt,
          slideContext: {
            title: isKo ? activeSlide.titleKo : activeSlide.titleId,
            stats: activeSlide.stats,
            bullets: activeSlide.bullets,
          },
          modelConfig: loadAiModelConfig(),
          constitution,
        });
        const existing = activeSlide.overlayElements || [];
        const maxZ = existing.reduce((m, el) => Math.max(m, el.zIndex || 0), 0);
        const themeBg = activeSlide.customBg || slideCtx.displayedTheme.canvasBg || "#ffffff";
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
            accentColor: activeSlide.customAccentColor || slideCtx.displayedTheme.accentColor,
            accentSecondary: activeSlide.customAccentSecondary || slideCtx.displayedTheme.accentSecondary,
          },
          style: {
            backgroundColor: lightCanvas ? "rgba(255,255,255,0.92)" : "rgba(24,24,27,0.78)",
            borderColor: lightCanvas ? "rgba(24,24,27,0.12)" : "rgba(255,255,255,0.14)",
            borderWidth: 1,
            borderRadius: 12,
            opacity: 1,
          },
        };
        onUpdateSlide(
          { ...activeSlide, overlayElements: [...existing, newChartEl] },
          true,
          isKo ? `슬래시 차트 삽입: ${res.chartData.title || "차트"}` : "Slash chart widget"
        );
        slideCtx.setSelectedOverlayId(newChartEl.id);
        replaceCurrentLine("");
        slideCtx.triggerToast(isKo ? "차트 위젯을 슬라이드에 삽입했습니다." : "Inserted chart widget.");
        return true;
      }

      if (imgMatch) {
        const imgPrompt = imgMatch[2].trim();
        setStatusMessage(isKo ? "AI 이미지를 생성하는 중..." : "Generating image...");
        const themeBg = activeSlide.customBg || slideCtx.displayedTheme.canvasBg || "#ffffff";
        const res = await generateImageWithAi({
          prompt: imgPrompt,
          aspectRatio: "4:3",
          insertionMode: "overlay",
          themeColors: {
            bgColor: themeBg,
            accentColor: activeSlide.customAccentColor || slideCtx.displayedTheme.accentColor,
            isDark: !isLightBackground(themeBg),
          },
          constitution,
        });
        const existing = activeSlide.overlayElements || [];
        const maxZ = existing.reduce((m, el) => Math.max(m, el.zIndex || 0), 0);
        const newImgEl: CanvasElement = {
          id: `ov_img_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          type: "image",
          x: 56,
          y: 22,
          width: 36,
          height: 44,
          rotation: 0,
          zIndex: maxZ + 1,
          content: res.imageUrl,
          style: { objectFit: "cover", borderRadius: 12, opacity: 1 },
        };
        onUpdateSlide(
          { ...activeSlide, overlayElements: [...existing, newImgEl] },
          true,
          isKo ? "슬래시 AI 이미지 삽입" : "Slash AI image"
        );
        slideCtx.setSelectedOverlayId(newImgEl.id);
        replaceCurrentLine("");
        slideCtx.triggerToast(isKo ? "AI 이미지를 슬라이드에 삽입했습니다." : "Inserted AI image.");
        return true;
      }
    } catch (err: any) {
      setStatusType("error");
      setStatusMessage(err?.message || (isKo ? "슬래시 명령 실행 실패" : "Slash command failed"));
    } finally {
      setIsRefiningSlide(false);
      setTimeout(() => setStatusMessage(""), 3500);
    }
    return false;
  };

  const applySlashCommand = (cmd: SlashCommandItem) => {
    if (cmd.kind === "open-notes") {
      setSlashQuery(null);
      const docLines = rawMarkdown.split("\n");
      const lineIdx = Math.max(0, Math.min(activeLine - 1, docLines.length - 1));
      if (/^\/[^\s]*$/.test(docLines[lineIdx]?.trim() || "")) {
        docLines[lineIdx] = "";
        setRawMarkdown(docLines.join("\n"));
      }
      onOpenNotesTab?.();
      return;
    }
    if (cmd.kind === "snippet" && cmd.snippet) {
      replaceCurrentLine(cmd.snippet);
      return;
    }
    // AI chart/image: prefill trigger prefix so user types description and presses Enter
    const prefix = cmd.kind === "ai-chart" ? (isKo ? "/차트 " : "/chart ") : isKo ? "/이미지 " : "/image ";
    const docLines = rawMarkdown.split("\n");
    const lineIdx = Math.max(0, Math.min(activeLine - 1, docLines.length - 1));
    docLines[lineIdx] = prefix;
    setRawMarkdown(docLines.join("\n"));
    setSlashQuery(null);
    requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      let cursorPos = 0;
      for (let i = 0; i <= lineIdx; i++) {
        cursorPos += docLines[i].length + (i < lineIdx ? 1 : 0);
      }
      ta.focus();
      ta.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleGutterLineClick = (lineNum: number) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const docLines = ta.value.split("\n");
    let charIndex = 0;
    for (let i = 0; i < lineNum - 1 && i < docLines.length; i++) {
      charIndex += docLines[i].length + 1;
    }
    ta.focus();
    ta.setSelectionRange(charIndex, charIndex);
    setActiveLine(lineNum);
    syncCursorPosition(ta);
  };

  const handleRefineCurrentSlide = async () => {
    if (!activeSlide || !onUpdateSlide || isGenerating || isRefiningSlide) return;
    setIsRefiningSlide(true);
    setStatusMessage(
      isKo ? "현재 슬라이드 문구와 레이아웃을 다듬는 중..." : "Polishing current slide..."
    );
    setStatusType("info");
    try {
      const refined = await aiSlideAssist(
        "polish",
        activeSlide,
        isKo
          ? "현재 슬라이드의 문구를 임원 보고용으로 간결하고 명확하게 다듬어 주세요."
          : "Polish this slide copy to be concise, clear, and executive-ready.",
        loadAiModelConfig().tone,
        loadAiModelConfig(),
        null,
        constitution
      );
      onUpdateSlide(
        {
          ...activeSlide,
          ...refined,
          id: activeSlide.id,
          slideNumber: activeSlide.slideNumber,
          overlayElements: activeSlide.overlayElements,
          customBg: activeSlide.customBg,
          customAccentColor: activeSlide.customAccentColor,
          customAccentSecondary: activeSlide.customAccentSecondary,
          customBadgeBg: activeSlide.customBadgeBg,
          customBadgeText: activeSlide.customBadgeText,
          brandWatermark: activeSlide.brandWatermark,
        },
        true,
        isKo ? `AI 장표 다듬기 (슬라이드 ${activeSlideIndex + 1})` : `AI polish slide ${activeSlideIndex + 1}`
      );
      setStatusMessage(isKo ? "현재 슬라이드 다듬기 완료" : "Slide polished");
      setTimeout(() => setStatusMessage(""), 3500);
    } catch (err: any) {
      setStatusType("error");
      setStatusMessage(err?.message || (isKo ? "슬라이드 다듬기 실패" : "Failed to polish slide"));
    } finally {
      setIsRefiningSlide(false);
    }
  };

  const handleGenerateAiSlides = async () => {
    const sourceText = scope === "deck" ? rawMarkdown : slidesToMarkdown(slides);
    if (!sourceText.trim()) return;
    setIsGenerating(true);
    setStatusMessage(
      isKo
        ? "AI가 전체 원고를 분석하고 최적 레이아웃을 생성 중입니다..."
        : "Analyzing deck script and generating optimal layouts..."
    );
    setStatusType("info");

    try {
      const response = await fetch("/api/generate-slides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawData: sourceText, constitution }),
      });
      const data = await response.json();

      if (data.slides && Array.isArray(data.slides) && data.slides.length > 0) {
        onUpdateAllSlides?.(data.slides);
        setStatusMessage(
          data.isFallback
            ? isKo
              ? `일반 파싱으로 ${data.slides.length}장 생성됨`
              : `Generated ${data.slides.length} slides (fallback).`
            : isKo
            ? `${data.slides.length}개의 AI 슬라이드가 생성되었습니다.`
            : `Generated ${data.slides.length} AI slides.`
        );
        setStatusType(data.isFallback ? "warning" : "info");
        setTimeout(() => {
          setStatusMessage("");
          setStatusType("info");
        }, 4500);
      } else {
        setStatusMessage(isKo ? "올바른 응답을 받지 못했습니다." : "Invalid response.");
        setStatusType("error");
      }
    } catch (err: any) {
      setStatusMessage((isKo ? "오류: " : "Error: ") + (err?.message || "Failed"));
      setStatusType("error");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleStageDroppedFile = async (file: File) => {
    const valid = /\.(md|txt|csv|json)$/i.test(file.name) || file.type.startsWith("text/");
    if (!valid) {
      slideCtx.triggerToast(
        isKo ? ".md, .txt, .csv, .json 텍스트 파일만 지원합니다." : "Only text/markdown/csv/json files supported."
      );
      return;
    }
    const content = await file.text();
    if (!content.trim()) return;

    const parsedSlides = parseMarkdownToSlides(content);
    setPendingDrop({
      fileName: file.name,
      content: content.trim(),
      parsedSlides,
    });
  };

  const handleConfirmDrop = (mode: "append" | "replace" | "insert") => {
    if (!pendingDrop) return;
    if (mode === "insert") {
      const nextText = rawMarkdown.trim()
        ? `${rawMarkdown.trim()}\n\n${pendingDrop.content}`
        : pendingDrop.content;
      setRawMarkdown(nextText);
      commitMarkdownToSlides(nextText);
      slideCtx.triggerToast(
        isKo ? `"${pendingDrop.fileName}" 내용을 원고에 삽입했습니다.` : `Inserted "${pendingDrop.fileName}".`
      );
    } else if (mode === "append" && pendingDrop.parsedSlides.length > 0 && onUpdateAllSlides) {
      const nextSlides = [
        ...slides,
        ...pendingDrop.parsedSlides.map((s, i) => ({
          ...s,
          id: `slide_drop_${Date.now()}_${i}`,
          slideNumber: slides.length + i + 1,
        })),
      ];
      onUpdateAllSlides(nextSlides);
      onSelectSlide(slides.length);
      slideCtx.triggerToast(
        isKo
          ? `"${pendingDrop.fileName}"에서 ${pendingDrop.parsedSlides.length}장을 뒤에 추가했습니다.`
          : `Appended ${pendingDrop.parsedSlides.length} slide(s) from "${pendingDrop.fileName}".`
      );
    } else if (mode === "replace" && pendingDrop.parsedSlides.length > 0 && onUpdateAllSlides) {
      onUpdateAllSlides(pendingDrop.parsedSlides);
      onSelectSlide(0);
      slideCtx.triggerToast(
        isKo
          ? `"${pendingDrop.fileName}"(${pendingDrop.parsedSlides.length}장)으로 교체했습니다.`
          : `Replaced deck with ${pendingDrop.parsedSlides.length} slide(s).`
      );
    }
    setPendingDrop(null);
  };

  return (
    <div
      className="flex-1 min-h-0 flex flex-col relative bg-[var(--bg-surface)]"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setIsDraggingFile(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDraggingFile(false);
        }
      }}
      onDrop={(e) => {
        if (e.dataTransfer.files?.length) {
          e.preventDefault();
          setIsDraggingFile(false);
          void handleStageDroppedFile(e.dataTransfer.files[0]);
        }
      }}
    >
      {/* File Drop Overlay */}
      {isDraggingFile && (
        <div className="absolute inset-2 z-30 rounded-xl border-2 border-dashed border-[var(--accent-solid)] bg-[var(--bg-surface)]/95 flex flex-col items-center justify-center gap-2 text-center pointer-events-none">
          <UploadCloud className="w-6 h-6 text-[var(--accent-ink)]" strokeWidth={1.5} />
          <p className="text-xs font-medium text-[var(--text-primary)]">
            {isKo ? ".md / .txt 파일을 놓아 가져오기 옵션 선택" : "Drop .md / .txt to choose import mode"}
          </p>
        </div>
      )}

      {/* Dropped File Confirmation Strip */}
      {pendingDrop && (
        <div className="px-3.5 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--accent-tint)]/60 space-y-2 shrink-0 animate-fadeIn">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[var(--text-primary)] truncate">
              {pendingDrop.fileName}{" "}
              <span className="text-[11px] font-mono text-[var(--text-muted)] tnum">
                · {isKo ? `${pendingDrop.parsedSlides.length}장 감지` : `${pendingDrop.parsedSlides.length} slides`}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setPendingDrop(null)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-0.5"
              aria-label={isKo ? "취소" : "Cancel"}
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => handleConfirmDrop("append")}
              className="h-7 px-2.5 rounded-md bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-white text-[11px] font-medium cursor-pointer whitespace-nowrap"
            >
              {isKo ? "뒤에 추가" : "Append"}
            </button>
            <button
              type="button"
              onClick={() => handleConfirmDrop("replace")}
              className="h-7 px-2.5 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--hover-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] text-[11px] font-medium cursor-pointer whitespace-nowrap"
            >
              {isKo ? "전체 교체" : "Replace Deck"}
            </button>
            <button
              type="button"
              onClick={() => handleConfirmDrop("insert")}
              className="h-7 px-2.5 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--hover-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-[11px] font-medium cursor-pointer whitespace-nowrap"
            >
              {isKo ? "원고에 삽입" : "Insert Text"}
            </button>
          </div>
        </div>
      )}

      {/* Compact Scope Bar: Current Slide vs Full Deck + Quick Slash Trigger */}
      <div className="px-3.5 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 flex items-center justify-between gap-2 shrink-0">
        <div className="inline-flex items-center p-0.5 rounded-md bg-[var(--hover-surface)] border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => {
              setScope("slide");
              setIsFocused(false);
            }}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap tnum ${
              scope === "slide"
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            {isKo ? `현재 #${activeSlideIndex + 1}` : `Slide #${activeSlideIndex + 1}`}
          </button>
          <button
            type="button"
            onClick={() => {
              setScope("deck");
              setIsFocused(false);
            }}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap tnum ${
              scope === "deck"
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            {isKo ? `전체 (${slides.length})` : `All (${slides.length})`}
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] text-[var(--text-muted)] whitespace-nowrap hidden sm:inline">
            {isFocused ? (isKo ? "편집 중" : "Editing") : isKo ? "동기화됨" : "Synced"}
          </span>
          <button
            type="button"
            onClick={() => {
              setSlashQuery((prev) => (prev === null ? "" : null));
              setSlashActiveIdx(0);
              textareaRef.current?.focus();
            }}
            className="h-6 px-2 rounded-md border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--bg-surface)] text-[10px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
            title={isKo ? "빠른 삽입 & AI 명령 메뉴 열기" : "Open quick insert & AI menu"}
          >
            {isKo ? "/ 삽입" : "/ Insert"}
          </button>
        </div>
      </div>

      {/* Editorial Script Editor with Gutter Health Dots */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative bg-transparent">
        {/* Hidden mirror for soft-wrap height sync */}
        <div
          ref={mirrorRef}
          aria-hidden="true"
          className="absolute top-0 left-0 invisible pointer-events-none -z-10 box-border whitespace-pre-wrap break-words"
        >
          {lines.map((line, idx) => (
            <div key={idx}>{line.length > 0 ? line : "\u200b"}</div>
          ))}
        </div>

        {/* Line Numbers Gutter + Health Dots */}
        <div
          ref={lineGutterRef}
          className="w-12 shrink-0 bg-[var(--bg-canvas)] border-r border-[var(--border-hairline)] py-3.5 text-right select-none text-[10px] text-[var(--text-muted)] font-mono overflow-hidden h-full"
        >
          {lines.map((_, idx) => {
            const num = idx + 1;
            const rowHeight = lineHeights[idx] ?? 24;
            const isActive = num === activeLine;
            const healthDot = lineHealthDots.get(num);
            return (
              <div
                key={num}
                onClick={() => handleGutterLineClick(num)}
                style={{ height: `${rowHeight}px` }}
                className={`w-full pr-2 pl-1 flex items-start justify-end gap-1 font-medium cursor-pointer select-none box-border border-r-2 tnum transition-colors ${
                  isActive
                    ? "text-[var(--text-primary)] bg-[var(--hover-surface)] font-semibold border-[var(--accent-ink)]"
                    : "border-transparent hover:text-[var(--text-primary)]"
                }`}
              >
                {healthDot && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (healthDot.level !== "ok") {
                        modalCtx.openModal("deckAudit");
                      } else {
                        handleGutterLineClick(num);
                      }
                    }}
                    className={`h-6 flex items-center cursor-pointer ${healthDot.jewelClass}`}
                    title={
                      healthDot.level !== "ok"
                        ? isKo
                          ? `${healthDot.reasonKo} · 클릭하여 진단 열기`
                          : `${healthDot.reasonEn} · Click to open audit`
                        : isKo
                        ? healthDot.reasonKo
                        : healthDot.reasonEn
                    }
                    aria-label={isKo ? healthDot.reasonKo : healthDot.reasonEn}
                  >
                    <span className="sb-jewel-dot" aria-hidden="true" />
                  </button>
                )}
                <span className="h-6 flex items-center leading-6">{num}</span>
              </div>
            );
          })}
        </div>

        <textarea
          ref={textareaRef}
          value={rawMarkdown}
          onChange={(e) => {
            setRawMarkdown(e.target.value);
            syncCursorPosition(e.target);
          }}
          onSelect={(e) => syncCursorPosition(e.currentTarget)}
          onKeyDown={(e) => {
            if (slashQuery !== null && filteredSlashCommands.length > 0) {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSlashActiveIdx((prev) => (prev + 1) % filteredSlashCommands.length);
                return;
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setSlashActiveIdx((prev) => (prev - 1 + filteredSlashCommands.length) % filteredSlashCommands.length);
                return;
              }
              if (e.key === "Enter" || e.key === "Tab") {
                e.preventDefault();
                applySlashCommand(filteredSlashCommands[slashActiveIdx]);
                return;
              }
              if (e.key === "Escape") {
                e.preventDefault();
                setSlashQuery(null);
                return;
              }
            }

            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              const docLines = rawMarkdown.split("\n");
              const curLine = docLines[activeLine - 1] ?? "";
              if (/^\/(차트|chart|이미지|image)\s+.+/i.test(curLine.trim())) {
                e.preventDefault();
                void executeInlineAiSlash(curLine);
                return;
              }
            }

            requestAnimationFrame(() => {
              if (textareaRef.current) syncCursorPosition(textareaRef.current);
            });
          }}
          onKeyUp={(e) => syncCursorPosition(e.currentTarget)}
          onClick={(e) => syncCursorPosition(e.currentTarget)}
          onScroll={(e) => {
            if (lineGutterRef.current) lineGutterRef.current.scrollTop = e.currentTarget.scrollTop;
          }}
          onFocus={(e) => {
            setIsFocused(true);
            syncCursorPosition(e.currentTarget);
          }}
          onBlur={() => {
            setIsFocused(false);
            onHighlightedFieldChange?.(null);
            commitMarkdownToSlides(rawMarkdown);
            setTimeout(() => setSlashQuery(null), 160);
          }}
          placeholder={
            isKo
              ? `# 슬라이드 제목\n## 부제목 설명\n- 핵심 항목 1\n- 핵심 항목 2\n\n/ 를 입력해 차트·이미지·비교표를 빠르게 삽입하세요.`
              : `# Slide Title\n## Subtitle\n- Point 1\n- Point 2\n\nType / to insert charts, images, or tables.`
          }
          className="flex-1 w-full bg-transparent p-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono leading-6 whitespace-pre-wrap break-words overflow-x-hidden overflow-y-auto resize-none custom-scrollbar [scroll-behavior:auto] focus:outline-none"
          spellCheck={false}
        />

        {/* Floating Slash Command Menu */}
        {slashQuery !== null && filteredSlashCommands.length > 0 && (
          <div className="sb-glass-popover absolute left-14 right-3 bottom-3 rounded-lg py-1.5 z-20 animate-fadeIn">
            <div className="px-3 py-1 text-[10px] font-medium text-[var(--text-muted)]">
              {isKo ? "빠른 삽입 & AI 명령" : "Quick Insert & AI"}
            </div>
            {filteredSlashCommands.map((cmd, idx) => {
              const Icon = cmd.icon;
              const active = idx === slashActiveIdx;
              return (
                <button
                  key={cmd.key}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applySlashCommand(cmd);
                  }}
                  className={`w-full px-3 py-1.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--accent-tint)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--hover-surface)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0 text-[var(--text-secondary)]" strokeWidth={1.5} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs font-medium">
                      <span className="font-mono text-[11px] text-[var(--accent-ink)]">{cmd.trigger}</span>
                      <span className="truncate">{isKo ? cmd.labelKo : cmd.labelEn}</span>
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] truncate">
                      {isKo ? cmd.hintKo : cmd.hintEn}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Safe Split Action Footer */}
      <div className="p-3 bg-[var(--bg-canvas)] border-t border-[var(--border-hairline)] space-y-2 shrink-0">
        {statusMessage && (
          <div
            className={`text-[11px] px-2.5 py-1.5 rounded-lg flex items-center gap-2 border ${
              statusType === "warning"
                ? "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300"
                : statusType === "error"
                ? "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300"
                : "bg-[var(--accent-tint)] border-[var(--border-hairline)] text-[var(--accent-ink)]"
            }`}
          >
            {(isGenerating || isRefiningSlide) && <RefreshCw className="w-3 h-3 animate-spin shrink-0" />}
            {statusType === "warning" && !isGenerating && <AlertTriangle className="w-3 h-3 shrink-0" />}
            <span className="truncate">{statusMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => void handleRefineCurrentSlide()}
            disabled={isGenerating || isRefiningSlide || !activeSlide}
            className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--hover-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-primary)] font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
          >
            {isRefiningSlide ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--accent-ink)]" strokeWidth={1.5} />
            ) : (
              <Orbit className="w-3.5 h-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
            )}
            <span>{isKo ? "이 장표 다듬기" : "Polish Slide"}</span>
          </button>

          <button
            type="button"
            id="btn-generate-ai-slides"
            onClick={() => void handleGenerateAiSlides()}
            disabled={isGenerating || isRefiningSlide || !rawMarkdown.trim()}
            className="h-8 px-2.5 rounded-lg bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-white font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
            title={isKo ? "전체 원고로 슬라이드 재생성" : "Rebuild deck from full script"}
          >
            {isGenerating ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
            ) : (
              <Wand2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
            <span>{isKo ? "전체 덱 생성" : "Rebuild Deck"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
