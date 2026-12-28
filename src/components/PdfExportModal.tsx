import React, { useState, useRef } from "react";
import { Download, Printer, AlertCircle, FileDown, Loader2 } from "lucide-react";
import { SlideData, Language, PresentationTheme } from "../types";
import { SlideCanvas } from "./SlideCanvas";
import {
  exportSlidesToPdf,
  parseSlideRange,
  PdfExportOptions,
} from "../utils/pdfExport";
import { useSlideContext } from "../context/SlideContext";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { Input, SegmentedControl, Switch } from "./ui/FormControls";

interface PdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  slides: SlideData[];
  currentSlideIndex: number;
  currentLanguage: Language;
  currentTheme: PresentationTheme;
  onTriggerNativePrint: () => void;
}

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  isOpen,
  onClose,
  slides,
  currentSlideIndex,
  currentLanguage,
  currentTheme,
  onTriggerNativePrint,
}) => {
  const { language: uiLanguage } = useSlideContext();
  const isKo = uiLanguage === "ko";
  const [fileName, setFileName] = useState<string>(() => {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    return `presentation_${today}`;
  });
  const [format, setFormat] = useState<"16:9" | "a4-landscape" | "letter-landscape">("16:9");
  const [exportLanguage, setExportLanguage] = useState<Language>(currentLanguage);
  const [qualityScale, setQualityScale] = useState<number>(2);
  const [slideRange, setSlideRange] = useState<"all" | "current" | "custom">("all");
  const [customRangeText, setCustomRangeText] = useState<string>("1-5");
  const [includeNotes, setIncludeNotes] = useState<boolean>(false);

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ current: number; total: number; statusText: string }>({
    current: 0,
    total: 0,
    statusText: "",
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const renderContainerRef = useRef<HTMLDivElement | null>(null);

  if (!isOpen) return null;

  const targetIndices = parseSlideRange(
    slideRange,
    slides.length,
    currentSlideIndex,
    customRangeText
  );
  const selectedSlides = targetIndices.map((idx) => ({
    slide: slides[idx],
    index: idx,
  }));

  const handleExportPdf = async () => {
    if (!renderContainerRef.current) return;
    setIsExporting(true);
    setErrorMsg(null);
    setProgress({
      current: 0,
      total: selectedSlides.length,
      statusText: isKo ? "슬라이드 준비 중..." : "Preparing slides...",
    });

    try {
      await new Promise((resolve) => setTimeout(resolve, 300));

      const options: PdfExportOptions = {
        fileName,
        format,
        language: exportLanguage,
        qualityScale,
        slideRange,
        customRangeText,
        includeNotes,
        theme: currentTheme,
        onProgress: (current, total, statusText) => {
          setProgress({ current, total, statusText });
        },
      };

      await exportSlidesToPdf(renderContainerRef.current, selectedSlides, options);
      setIsExporting(false);
      onClose();
    } catch (err: any) {
      console.error("PDF Export failed:", err);
      setErrorMsg(
        err?.message || (isKo ? "PDF 내보내기 중 오류가 발생했습니다." : "Failed to export PDF.")
      );
      setIsExporting(false);
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      canClose={!isExporting}
      size="xl"
      height="lg"
      ariaLabel={isKo ? "PDF 파일로 내보내기" : "Export to PDF"}
      afterDialog={
        <div
          ref={renderContainerRef}
          style={{
            position: "fixed",
            left: "-9999px",
            top: 0,
            width: "1920px",
            height: "auto",
            opacity: 0,
            pointerEvents: "none",
            zIndex: -1,
          }}
        >
          {selectedSlides.map(({ slide, index }) => (
            <div
              key={`pdf-render-${slide.id}-${index}`}
              data-pdf-slide="true"
              style={{
                width: "1920px",
                height: "1080px",
                overflow: "hidden",
                marginBottom: "40px",
              }}
            >
              <SlideCanvas
                slide={slide}
                language={exportLanguage}
                theme={currentTheme}
                totalSlides={slides.length}
                currentSlideIndex={index}
                scale={1}
              />
            </div>
          ))}
        </div>
      }
    >
      <ModalHeader
        icon={FileDown}
        title={isKo ? "PDF 파일로 내보내기" : "Export to PDF"}
        helpText={
          isKo
            ? "16:9 와이드스크린, A4, 레터 규격과 슬라이드 범위·렌더 화질·발표자 노트 포함 여부를 설정해 PDF로 저장하거나 브라우저 인쇄를 실행합니다."
            : "Configure 16:9 widescreen, A4, or Letter format along with slide range, render scale, and speaker notes for PDF export or printing."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        closeDisabled={isExporting}
        onClose={onClose}
      />

      {/* Body */}
      <ModalBody className="space-y-5">
          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* File Name */}
          <div className="space-y-1.5">
            <label className="font-medium text-[var(--text-secondary)] block">
              {isKo ? "파일 이름" : "File Name"}
            </label>
            <Input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder={isKo ? "파일명 입력" : "Enter file name"}
              disabled={isExporting}
              trailingElement={<span className="text-xs text-[var(--text-muted)] font-mono">.pdf</span>}
            />
          </div>

          {/* Page Format */}
          <div className="space-y-2">
            <label className="font-medium text-[var(--text-secondary)] block">
              {isKo ? "페이지 규격" : "Page Size"}
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setFormat("16:9")}
                disabled={isExporting}
                className={`p-3 rounded-lg border text-left transition cursor-pointer ${
                  format === "16:9"
                    ? "bg-[var(--bg-subtle)] border-[var(--text-primary)] text-[var(--text-primary)]"
                    : "bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
                }`}
              >
                <div className="font-medium text-[var(--text-primary)]">
                  {isKo ? "16:9 와이드스크린" : "16:9 Widescreen"}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-1 tabular-nums">297 × 167 mm</div>
              </button>

              <button
                type="button"
                onClick={() => setFormat("a4-landscape")}
                disabled={isExporting}
                className={`p-3 rounded-lg border text-left transition cursor-pointer ${
                  format === "a4-landscape"
                    ? "bg-[var(--bg-subtle)] border-[var(--text-primary)] text-[var(--text-primary)]"
                    : "bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
                }`}
              >
                <div className="font-medium text-[var(--text-primary)]">
                  {isKo ? "A4 가로형" : "A4 Landscape"}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-1 tabular-nums">297 × 210 mm</div>
              </button>

              <button
                type="button"
                onClick={() => setFormat("letter-landscape")}
                disabled={isExporting}
                className={`p-3 rounded-lg border text-left transition cursor-pointer ${
                  format === "letter-landscape"
                    ? "bg-[var(--bg-subtle)] border-[var(--text-primary)] text-[var(--text-primary)]"
                    : "bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
                }`}
              >
                <div className="font-medium text-[var(--text-primary)]">
                  {isKo ? "레터 가로형" : "Letter Landscape"}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-1 tabular-nums">279.4 × 215.9 mm</div>
              </button>
            </div>
          </div>

          {/* Slide Range */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-medium text-[var(--text-secondary)]">
                {isKo ? "내보낼 슬라이드 범위" : "Slide Range"}
              </label>
              <span className="text-[var(--text-secondary)] font-mono tabular-nums text-[11px]">
                {isKo ? `${selectedSlides.length}장 선택됨` : `${selectedSlides.length} selected`}
              </span>
            </div>

            <SegmentedControl
              size="md"
              fullWidth
              value={slideRange}
              onChange={setSlideRange}
              options={[
                {
                  value: "all",
                  label: isKo ? `전체 (1~${slides.length})` : `All (1-${slides.length})`,
                  disabled: isExporting,
                },
                {
                  value: "current",
                  label: isKo
                    ? `현재 슬라이드 (${currentSlideIndex + 1})`
                    : `Current (${currentSlideIndex + 1})`,
                  disabled: isExporting,
                },
                {
                  value: "custom",
                  label: isKo ? "직접 지정" : "Custom",
                  disabled: isExporting,
                },
              ]}
            />

            {slideRange === "custom" && (
              <Input
                type="text"
                mono
                value={customRangeText}
                onChange={(e) => setCustomRangeText(e.target.value)}
                placeholder={isKo ? "예: 1-3, 5, 7-10" : "e.g. 1-3, 5, 7-10"}
                disabled={isExporting}
              />
            )}
          </div>

          {/* Language & Resolution Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-medium text-[var(--text-secondary)] block">
                {isKo ? "출력 언어" : "Output Language"}
              </label>
              <SegmentedControl
                size="md"
                fullWidth
                value={exportLanguage}
                onChange={(lang) => setExportLanguage(lang)}
                options={[
                  { value: "en", label: isKo ? "영어" : "EN", disabled: isExporting },
                  { value: "ko", label: isKo ? "한국어" : "KO", disabled: isExporting },
                  { value: "id", label: isKo ? "인니어" : "ID", disabled: isExporting },
                  { value: "both", label: isKo ? "이중" : "Dual", disabled: isExporting },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-medium text-[var(--text-secondary)] block">
                {isKo ? "출력 해상도" : "Resolution"}
              </label>
              <SegmentedControl
                size="md"
                fullWidth
                value={String(qualityScale)}
                onChange={(v) => setQualityScale(Number(v))}
                options={[
                  { value: "2", label: isKo ? "고화질 2배" : "High (2x)", disabled: isExporting },
                  { value: "3", label: isKo ? "초고화질 3배" : "Ultra (3x)", disabled: isExporting },
                ]}
              />
            </div>
          </div>

          {/* Flat Speaker Notes Row */}
          <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between">
            <div>
              <div className="font-medium text-[var(--text-primary)]">
                {isKo ? "발표자 노트 포함" : "Include Speaker Notes"}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                {isKo
                  ? "각 슬라이드 뒤에 발표 대본 페이지를 함께 출력합니다."
                  : "Appends speaker script pages after each slide."}
              </div>
            </div>
            <Switch
              checked={includeNotes}
              onChange={setIncludeNotes}
              disabled={isExporting}
              ariaLabel={isKo ? "발표자 노트 포함" : "Include Speaker Notes"}
            />
          </div>

          {isExporting && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs font-medium text-[var(--accent-ink)]">
                <span className="flex items-center space-x-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-ink)]" />
                  <span>{progress.statusText}</span>
                </span>
                <span className="tabular-nums">
                  {progress.current} / {progress.total}
                </span>
              </div>
              <div className="w-full bg-[var(--bg-subtle)] rounded-full h-2 overflow-hidden border border-[var(--border-hairline)]">
                <div
                  className="bg-[var(--accent-solid)] h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          )}
      </ModalBody>

      <ModalFooter
        left={
          <Button
            type="button"
            variant="subtle"
            size="md"
            onClick={() => {
              onClose();
              onTriggerNativePrint();
            }}
            disabled={isExporting}
            icon={<Printer className="w-3.5 h-3.5 text-[var(--text-secondary)]" />}
          >
            {isKo ? "브라우저 인쇄" : "Browser Print"}
          </Button>
        }
      >
        <Button type="button" variant="ghost" size="md" onClick={onClose} disabled={isExporting}>
          {isKo ? "취소" : "Cancel"}
        </Button>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={handleExportPdf}
          disabled={isExporting || selectedSlides.length === 0}
          icon={
            isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )
          }
        >
          {isExporting
            ? isKo ? "생성 중..." : "Exporting..."
            : isKo ? "PDF 다운로드" : "Download PDF"}
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
