import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from "react";
import { SlideData } from "../../types";
import { parseMarkdownToSlides, slidesToMarkdown } from "../../utils/markdownParser";
import { useSlideContext } from "../../context/SlideContext";
import {
  Wand2,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

interface MarkdownPaneProps {
  slides: SlideData[];
  activeSlideIndex: number;
  onSelectSlide: (index: number) => void;
  onUpdateAllSlides?: (slides: SlideData[]) => void;
  onSyncMarkdownToSlides?: (slides: SlideData[]) => void;
  highlightedField?: string | null;
  onHighlightedFieldChange?: (field: string | null) => void;
}


export const MarkdownPane: React.FC<MarkdownPaneProps> = ({
  slides,
  activeSlideIndex,
  onSelectSlide,
  onUpdateAllSlides,
  onSyncMarkdownToSlides,
  highlightedField,
  onHighlightedFieldChange,
}) => {
  const { constitution, language } = useSlideContext();
  const isKo = language === "ko";
  const [rawMarkdown, setRawMarkdown] = useState<string>("");
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineGutterRef = useRef<HTMLDivElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const [activeLine, setActiveLine] = useState<number>(1);
  const [lineHeights, setLineHeights] = useState<number[]>([24]);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [statusType, setStatusType] = useState<"info" | "warning" | "error">("info");

  const lines = useMemo(
    () => (rawMarkdown ? rawMarkdown.split("\n") : [""]),
    [rawMarkdown]
  );

  // Measure the exact rendered visual height of each logical line (including soft wraps)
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

    const observer = new ResizeObserver(() => {
      measureLineHeights();
    });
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

  // Sync slides into rawMarkdown when not actively focused
  useEffect(() => {
    if (!isFocused && slides && slides.length > 0) {
      const md = slidesToMarkdown(slides);
      if (md !== rawMarkdown) {
        setRawMarkdown(md);
      }
    }
  }, [slides, isFocused]);

  // Debounced sync from rawMarkdown back to slides (300ms)
  useEffect(() => {
    if (isFocused && onSyncMarkdownToSlides) {
      const handler = setTimeout(() => {
        const parsed = parseMarkdownToSlides(rawMarkdown);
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
            layout: structureChanged ? p.layout : (existing.layout || p.layout),
            id: existing.id || p.id,
          } as SlideData;
        });
        onSyncMarkdownToSlides(mergedSlides);
      }, 300);
      return () => clearTimeout(handler);
    }
  }, [rawMarkdown, isFocused]);

  // Listen to highlightedField updates from parent (Canvas click-to-sync)
  useEffect(() => {
    if (!highlightedField || !textareaRef.current) return;
    if (isFocused) return;
    const ta = textareaRef.current;
    const text = ta.value;

    const slideBlocks = text.split(/(?:^|\n)\s*---\s*(?:\n|$)/);
    let slideStartIndex = 0;
    for (let i = 0; i < activeSlideIndex; i++) {
      if (slideBlocks[i] !== undefined) {
        const separatorMatch = text.slice(slideStartIndex).match(/(?:^|\n)\s*---\s*(?:\n|$)/);
        const sepLength = separatorMatch ? separatorMatch[0].length : 4;
        slideStartIndex += slideBlocks[i].length + sepLength;
      }
    }

    const currentSlideText = slideBlocks[activeSlideIndex] || "";
    let localIndex = -1;

    if (highlightedField === "title") {
      const match = currentSlideText.match(/(?:^|\n)#\s+/);
      if (match && match.index !== undefined) {
        localIndex = match.index + (match[0].startsWith("\n") ? 1 : 0);
      }
    } else if (highlightedField === "subtitle") {
      const match = currentSlideText.match(/(?:^|\n)##\s+/);
      if (match && match.index !== undefined) {
        localIndex = match.index + (match[0].startsWith("\n") ? 1 : 0);
      }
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
    } else if (highlightedField === "image") {
      const match = currentSlideText.match(/(?:^|\n)(?:!\[|http|\S+\.(?:png|jpg|jpeg|gif|svg))/);
      if (match && match.index !== undefined) {
        localIndex = match.index + (match[0].startsWith("\n") ? 1 : 0);
      }
    }

    if (localIndex !== -1) {
      const globalIndex = slideStartIndex + localIndex;
      const textBefore = text.substring(0, globalIndex);
      const lineNum = textBefore.split("\n").length;
      setActiveLine(lineNum);

      // Compute exact Y-offset accounting for wrapped line heights
      let yOffset = 0;
      for (let i = 0; i < lineNum - 1 && i < lineHeights.length; i++) {
        yOffset += lineHeights[i] ?? 24;
      }
      ta.scrollTop = Math.max(0, yOffset - 72);
      if (lineGutterRef.current) {
        lineGutterRef.current.scrollTop = ta.scrollTop;
      }

      // Only set selection if focus is already inside this editor
      if (document.activeElement === ta) {
        ta.setSelectionRange(globalIndex, globalIndex + 1);
      }
    }
  }, [highlightedField, activeSlideIndex, isFocused, lineHeights]);

  const syncCursorPosition = useCallback((ta: HTMLTextAreaElement | null) => {
    if (!ta) return;

    // Sync active slide with cursor line
    const pos = ta.selectionStart;
    const textBefore = ta.value.substring(0, pos);
    const sections = textBefore.split(/\n\s*---\s*\n/);
    const targetIdx = Math.min(sections.length - 1, slides.length - 1);
    if (targetIdx >= 0 && targetIdx !== activeSlideIndex && onSelectSlide) {
      onSelectSlide(targetIdx);
    }

    // Gutter active line highlight (1-indexed logical line)
    const currentLineNum = textBefore.split("\n").length;
    setActiveLine(currentLineNum);

    if (lineGutterRef.current) {
      lineGutterRef.current.scrollTop = ta.scrollTop;
    }

    // Bidirectional canvas highlighting sync using the full logical line
    const allLines = ta.value.split("\n");
    const currentLineText = allLines[currentLineNum - 1] ?? (textBefore.split("\n").pop() || "");
    let field: string | null = null;
    if (currentLineText.trim().startsWith("# ")) {
      field = "title";
    } else if (currentLineText.trim().startsWith("## ")) {
      field = "subtitle";
    } else if (currentLineText.trim().startsWith("- ") || currentLineText.trim().startsWith("* ")) {
      const activeSlideTextBeforeCursor = sections[sections.length - 1] || "";
      const bulletsCount = (activeSlideTextBeforeCursor.match(/^[-*]\s+/gm) || []).length;
      if (bulletsCount > 0) {
        field = `bullets-${bulletsCount - 1}`;
      }
    } else if (
      currentLineText.includes("http") ||
      currentLineText.includes("![") ||
      currentLineText.includes(".png") ||
      currentLineText.includes(".jpg")
    ) {
      field = "image";
    }
    onHighlightedFieldChange?.(field);

  }, [slides.length, activeSlideIndex, onSelectSlide, onHighlightedFieldChange]);

  const handleGutterLineClick = (lineNum: number) => {
    if (!textareaRef.current) return;
    const ta = textareaRef.current;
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

  const handleGenerateAiSlides = async () => {
    if (!rawMarkdown.trim()) return;
    setIsGenerating(true);
    setStatusMessage(
      isKo
        ? "AI가 텍스트를 분석하고 최적 레이아웃을 생성 중입니다..."
        : "Analyzing content and generating optimal layouts..."
    );
    setStatusType("info");

    try {
      const response = await fetch("/api/generate-slides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawData: rawMarkdown, constitution }),
      });

      const data = await response.json();

      if (data.slides && Array.isArray(data.slides) && data.slides.length > 0) {
        if (onUpdateAllSlides) {
          onUpdateAllSlides(data.slides);
        }

        if (data.isFallback) {
          setStatusMessage(
            isKo
              ? `할당량 초과로 일반 파싱 모드로 ${data.slides.length}개의 슬라이드가 생성되었습니다.`
              : `Generated ${data.slides.length} slides using standard parser fallback.`
          );
          setStatusType("warning");
        } else {
          setStatusMessage(
            isKo
              ? `성공적으로 ${data.slides.length}개의 AI 슬라이드가 생성되었습니다.`
              : `Successfully generated ${data.slides.length} AI slides.`
          );
          setStatusType("info");
        }
        setTimeout(() => {
          setStatusMessage("");
          setStatusType("info");
        }, 5000);
      } else {
        setStatusMessage(
          isKo
            ? "슬라이드 생성 실패: 올바른 응답을 받지 못했습니다."
            : "Failed to generate slides: invalid response."
        );
        setStatusType("error");
      }
    } catch (err: any) {
      setStatusMessage(
        (isKo ? "오류 발생: " : "Error: ") + (err?.message || (isKo ? "AI 파싱 실패" : "AI parsing failed"))
      );
      setStatusType("error");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      {/* Notion-like Raw Textarea Editor with Wrapped-Line-Synced Gutter */}
      <div className="flex-1 flex flex-col p-3.5 overflow-hidden relative bg-transparent">
        <div className="flex-1 flex overflow-hidden relative bg-[#0e1117]/60 border border-white/[0.08] rounded-lg">
          {/* Hidden mirror container matching textarea typography & clientWidth for exact soft-wrap height measurement */}
          <div
            ref={mirrorRef}
            aria-hidden="true"
            className="absolute top-0 left-0 invisible pointer-events-none -z-10 box-border whitespace-pre-wrap break-words"
          >
            {lines.map((line, idx) => (
              <div key={idx}>{line.length > 0 ? line : "\u200b"}</div>
            ))}
          </div>

          {/* Line Numbers Gutter */}
          <div
            ref={lineGutterRef}
            className="w-10 shrink-0 bg-transparent border-r border-white/[0.06] py-3 text-right select-none text-[10px] text-slate-500 font-mono overflow-hidden h-full"
          >
            {lines.map((_, idx) => {
              const num = idx + 1;
              const rowHeight = lineHeights[idx] ?? 24;
              const isActive = num === activeLine;
              return (
                <div
                  key={num}
                  onClick={() => handleGutterLineClick(num)}
                  style={{ height: `${rowHeight}px` }}
                  className={`w-full pr-1.5 flex items-start justify-end font-medium cursor-pointer select-none box-border border-r-2 tabular-nums ${
                    isActive
                      ? "text-slate-200 bg-white/[0.04] font-semibold border-white/30"
                      : "border-transparent hover:text-slate-300"
                  }`}
                >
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
            onKeyDown={() => {
              requestAnimationFrame(() => {
                if (textareaRef.current) {
                  syncCursorPosition(textareaRef.current);
                }
              });
            }}
            onKeyUp={(e) => syncCursorPosition(e.currentTarget)}
            onClick={(e) => syncCursorPosition(e.currentTarget)}
            onMouseDown={() => {
              requestAnimationFrame(() => {
                if (textareaRef.current) {
                  syncCursorPosition(textareaRef.current);
                }
              });
            }}
            onMouseUp={(e) => syncCursorPosition(e.currentTarget)}
            onScroll={(e) => {
              if (lineGutterRef.current) {
                lineGutterRef.current.scrollTop = e.currentTarget.scrollTop;
              }
            }}
            onFocus={(e) => {
              setIsFocused(true);
              syncCursorPosition(e.currentTarget);
            }}
            onBlur={() => {
              setIsFocused(false);
              onHighlightedFieldChange?.(null);
              if (onSyncMarkdownToSlides) {
                const parsed = parseMarkdownToSlides(rawMarkdown);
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
                    layout: structureChanged ? p.layout : (existing.layout || p.layout),
                    id: existing.id || p.id,
                  } as SlideData;
                });
                onSyncMarkdownToSlides(mergedSlides);
              }
            }}
            placeholder={
              isKo
                ? `# 슬라이드 제목\n## 부제목 설명\n- 핵심 항목 1\n- 핵심 항목 2\n\n---\n\n# 다음 슬라이드 제목...`
                : `# Slide Title\n## Subtitle description\n- Bullet point 1\n- Bullet point 2\n\n---\n\n# Next Slide Title...`
            }
            className="flex-1 w-full bg-transparent p-3 pl-3 text-xs text-slate-200 font-mono leading-6 whitespace-pre-wrap break-words overflow-x-hidden overflow-y-auto resize-none custom-scrollbar [scroll-behavior:auto] focus:outline-none"
            spellCheck={false}
          />
        </div>


      </div>

      {/* AI Parse & Auto Layout Button */}
      <div className="p-3.5 bg-transparent border-t border-white/[0.08] space-y-2">
        {statusMessage && (
          <div
            className={`text-[11px] px-3 py-2 rounded-lg flex items-center space-x-2 border shadow-sm ${
              statusType === "warning"
                ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                : statusType === "error"
                ? "bg-red-500/10 border-red-500/30 text-red-300"
                : "bg-blue-500/10 border-blue-500/25 text-blue-200"
            }`}
          >
            {isGenerating && <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />}
            {statusType === "warning" && !isGenerating && <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />}
            <span className="truncate">{statusMessage}</span>
          </div>
        )}

        <button
          type="button"
          id="btn-generate-ai-slides"
          onClick={handleGenerateAiSlides}
          disabled={isGenerating || !rawMarkdown.trim()}
          className="w-full py-2 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] text-slate-100 font-medium text-xs flex items-center justify-center space-x-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          title={isKo ? "AI 슬라이드 생성 및 업데이트" : "Generate & Sync AI Slides"}
          aria-label={isKo ? "AI 슬라이드 생성 및 업데이트" : "Generate & Sync AI Slides"}
        >
          {isGenerating ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
          ) : (
            <>
              <Wand2 className="w-3.5 h-3.5 text-slate-300" />
              <span>{isKo ? "AI 슬라이드 생성 및 업데이트" : "Generate & Sync AI Slides"}</span>
            </>
          )}
        </button>
      </div>
    </>
  );
};
