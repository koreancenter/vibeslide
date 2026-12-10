import React, { useState } from "react";
import { ArrowRight, Check, FileText, GitCompareArrows, Sparkles } from "lucide-react";
import { RagPatchSuggestion, SlideData } from "../types";
import { SAMPLE_INTRANET_DOCUMENTS } from "../utils/ragDiffEngine";
import { useSlideContext } from "../context/SlideContext";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { Textarea } from "./ui/FormControls";

interface RagDiffReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  suggestions: RagPatchSuggestion[];
  slides: SlideData[];
  sourceDocumentTitle: string | null;
  onApplySinglePatch: (patch: RagPatchSuggestion) => void;
  onApplyAllPatches: () => void;
  onRunDiffWithDocument?: (content: string, title: string) => Promise<void>;
  isAnalyzing?: boolean;
}

export const RagDiffReviewModal: React.FC<RagDiffReviewModalProps> = ({
  isOpen,
  onClose,
  suggestions,
  slides,
  sourceDocumentTitle,
  onApplySinglePatch,
  onApplyAllPatches,
  onRunDiffWithDocument,
  isAnalyzing = false,
}) => {
  const { language } = useSlideContext();
  const isKo = language === "ko";
  const [selectedDocId, setSelectedDocId] = useState<string>(SAMPLE_INTRANET_DOCUMENTS[0].id);
  const [customText, setCustomText] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"review" | "source">("review");

  if (!isOpen) return null;

  const affectedSlideIndices = Array.from(new Set(suggestions.map((s) => s.slideIndex)));
  const unappliedCount = suggestions.filter((s) => !s.applied).length;

  const handleTestPreset = async (doc: typeof SAMPLE_INTRANET_DOCUMENTS[0]) => {
    setSelectedDocId(doc.id);
    if (onRunDiffWithDocument) {
      await onRunDiffWithDocument(doc.content, doc.title);
    }
  };

  const handleRunCustomDiff = async () => {
    if (!customText.trim() || !onRunDiffWithDocument) return;
    await onRunDiffWithDocument(customText, isKo ? "사용자 입력 참조 문서" : "Custom Reference Text");
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      size="3xl"
      height="xl"
      ariaLabel={isKo ? "참조 문서 비교 분석" : "Reference Document Diff Review"}
    >
      <ModalHeader
        icon={GitCompareArrows}
        title={isKo ? "참조 문서 비교 분석" : "Reference Document Diff Review"}
        helpText={
          isKo
            ? "사내 참조 문서나 직접 입력한 텍스트와 현재 슬라이드 수치를 비교해 차이점을 감지하고 원클릭으로 패치를 반영합니다."
            : "Compare current slide metrics against preset reference documents or custom text to review and apply updates in one click."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        onClose={onClose}
        actions={
          <Button
            type="button"
            size="sm"
            variant={activeTab === "source" ? "accent" : "subtle"}
            onClick={() => setActiveTab(activeTab === "review" ? "source" : "review")}
            icon={<FileText className="w-3.5 h-3.5" />}
          >
            {activeTab === "source"
              ? isKo
                ? "패치 검토로 돌아가기"
                : "Back to Review"
              : isKo
              ? "참조 문서 변경"
              : "Change Reference"}
          </Button>
        }
      />

      {/* Body */}
      <ModalBody className="space-y-5">
          {activeTab === "source" ? (
            <div className="space-y-6 divide-y divide-[var(--border-hairline)]">
              {/* Preset Document List */}
              <div className="pb-5 space-y-3">
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  {isKo ? "인트라넷 참조 문서 선택" : "Select Preset Reference Document"}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {SAMPLE_INTRANET_DOCUMENTS.map((doc) => (
                    <button
                      type="button"
                      key={doc.id}
                      onClick={() => handleTestPreset(doc)}
                      className={`p-3.5 rounded-xl border text-left cursor-pointer transition ${
                        selectedDocId === doc.id
                          ? "bg-[var(--accent-tint)] border-[var(--accent-solid)] text-[var(--text-primary)]"
                          : "bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="text-xs font-medium text-[var(--text-primary)] line-clamp-1 mb-1">
                        {doc.title}
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] leading-relaxed line-clamp-2">
                        {doc.snippet}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Text Input */}
              <div className="pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    {isKo ? "참조 텍스트 직접 입력" : "Custom Reference Text"}
                  </label>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
                    {customText.length} {isKo ? "자" : "chars"}
                  </span>
                </div>
                <Textarea
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder={
                    isKo
                      ? "최신 예산 협약, 변경된 마일스톤, 참여 기관 수치 등을 붙여넣으세요..."
                      : "Paste updated budget figures, milestones, or metrics to compare..."
                  }
                  className="h-32 resize-none"
                />
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handleRunCustomDiff}
                  disabled={!customText.trim() || isAnalyzing}
                  icon={<Sparkles className="w-3.5 h-3.5" />}
                >
                  {isAnalyzing
                    ? isKo
                      ? "분석 중..."
                      : "Analyzing..."
                    : isKo
                    ? "비교 분석 실행"
                    : "Run Comparison"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {suggestions.length === 0 ? (
                <div className="py-14 text-center text-[var(--text-muted)] space-y-2">
                  <div className="font-sans text-base font-semibold text-[var(--text-primary)] tracking-tight">
                    {isKo ? "모든 슬라이드가 최신 참조 문서와 일치합니다" : "All slides match the reference document"}
                  </div>
                  <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                    {isKo
                      ? "업데이트가 필요한 수치 차이가 발견되지 않았습니다. 상단의 참조 문서 변경 버튼으로 다른 문서를 비교할 수 있습니다."
                      : "No discrepancies found. Use Change Reference above to compare another document."}
                  </p>
                </div>
              ) : (
                <>
                  {/* Flat Summary Strip */}
                  <div className="pb-3 border-b border-[var(--border-hairline)] flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)] tabular-nums">
                      {sourceDocumentTitle ? `${sourceDocumentTitle} · ` : ""}
                      {isKo
                        ? `총 ${affectedSlideIndices.length}개 슬라이드에서 ${suggestions.length}건의 변경 제안 감지`
                        : `${suggestions.length} suggested updates across ${affectedSlideIndices.length} slides`}
                    </span>
                    <span className="text-[var(--accent-ink)] font-mono tabular-nums">
                      {isKo ? `미반영 ${unappliedCount}건` : `${unappliedCount} pending`}
                    </span>
                  </div>

                  {/* Flat Divide List of Suggestions */}
                  <div className="divide-y divide-[var(--border-hairline)]">
                    {suggestions.map((suggestion, idx) => {
                      const slide = slides[suggestion.slideIndex];
                      const slideTitle = slide
                        ? (isKo ? slide.titleKo : slide.titleId) || slide.titleKo || slide.titleId
                        : isKo
                        ? `슬라이드 ${suggestion.slideIndex + 1}`
                        : `Slide ${suggestion.slideIndex + 1}`;

                      return (
                        <div
                          key={suggestion.id || `sugg-${idx}`}
                          className={`py-4 space-y-3 transition ${
                            suggestion.applied ? "opacity-55" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-[var(--text-primary)] tabular-nums">
                              {isKo ? "슬라이드" : "Slide"} {suggestion.slideIndex + 1} · {slideTitle}
                            </span>
                            <span className="text-[11px] font-mono text-[var(--accent-ink)]">
                              {suggestion.targetField}
                            </span>
                          </div>

                          {/* Flat Diff Row */}
                          <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-center">
                            <div className="sm:col-span-5">
                              <div className="text-[11px] text-[var(--text-muted)] mb-1">
                                {isKo ? "현재 값" : "Current"}
                              </div>
                              <div className="text-xs font-mono text-[var(--text-muted)] line-through bg-[var(--bg-surface)] px-3 py-2 rounded-lg border border-[var(--border-hairline)] break-all">
                                {suggestion.oldValue || (isKo ? "비어 있음" : "Empty")}
                              </div>
                            </div>

                            <div className="sm:col-span-1 flex justify-center text-[var(--accent-ink)] pt-4">
                              <ArrowRight className="w-4 h-4" />
                            </div>

                            <div className="sm:col-span-5">
                              <div className="text-[11px] text-[var(--accent-ink)] mb-1">
                                {isKo ? "참조 문서 값" : "Reference"}
                              </div>
                              <div className="text-xs font-mono text-[var(--accent-ink)] font-semibold bg-[var(--accent-tint)] px-3 py-2 rounded-lg border border-[var(--accent-solid)] break-all">
                                {suggestion.newValue}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                              {suggestion.rationale}
                            </span>

                            <Button
                              type="button"
                              size="sm"
                              variant="subtle"
                              onClick={() => onApplySinglePatch(suggestion)}
                              disabled={suggestion.applied}
                              icon={suggestion.applied ? <Check className="w-3.5 h-3.5" /> : undefined}
                              className={
                                !suggestion.applied
                                  ? "hover:bg-[var(--accent-solid)] hover:border-[var(--accent-solid)] hover:text-white"
                                  : ""
                              }
                            >
                              {suggestion.applied
                                ? isKo
                                  ? "반영 완료"
                                  : "Applied"
                                : isKo
                                ? "패치 적용"
                                : "Apply Patch"}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
      </ModalBody>

      <ModalFooter>
        <Button type="button" variant="subtle" size="lg" onClick={onClose}>
          {isKo ? "닫기" : "Close"}
        </Button>
        {suggestions.length > 0 && (
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={onApplyAllPatches}
            disabled={unappliedCount === 0}
            icon={<Check className="w-3.5 h-3.5" />}
            className="tabular-nums"
          >
            {isKo ? `전체 패치 반영 (${unappliedCount}건)` : `Apply All (${unappliedCount})`}
          </Button>
        )}
      </ModalFooter>
    </ModalShell>
  );
};
