import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
  Wrench,
} from "lucide-react";
import { useSlideContext } from "../context/SlideContext";
import { useModalContext } from "../context/ModalContext";
import {
  auditDeckWithAi,
  generateSpeakerNotesWithAi,
  DeckAuditIssue,
  DeckAuditResponse,
} from "../utils/api";
import { loadAiModelConfig } from "../utils/aiModelConfig";
import { ModalShell } from "./ui/ModalShell";
import { ModalHeader } from "./ui/ModalHeader";
import { Button } from "./ui/Button";

export const AiDeckAuditModal: React.FC = () => {
  const slideCtx = useSlideContext();
  const modalCtx = useModalContext();
  const isKo = slideCtx.language === "ko";

  const [report, setReport] = useState<DeckAuditResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [fixingId, setFixingId] = useState<string | null>(null);
  const [fixingAll, setFixingAll] = useState<boolean>(false);
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(new Set());
  const [errorText, setErrorText] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<"all" | "high" | "medium" | "low">("all");

  const runAudit = useCallback(async () => {
    setLoading(true);
    setErrorText(null);
    setResolvedIds(new Set());
    try {
      const res = await auditDeckWithAi({
        slides: slideCtx.slides,
        modelConfig: loadAiModelConfig(),
        constitution: slideCtx.constitution,
      });
      setReport(res);
    } catch (err: any) {
      setErrorText(
        err?.message || (isKo ? "덱 진단에 실패했습니다." : "Failed to run deck audit.")
      );
    } finally {
      setLoading(false);
    }
  }, [isKo, slideCtx.constitution, slideCtx.slides]);

  useEffect(() => {
    void runAudit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const remainingIssues = useMemo(() => {
    if (!report) return [];
    return report.issues.filter((i) => !resolvedIds.has(i.id));
  }, [report, resolvedIds]);

  const filteredIssues = useMemo(() => {
    if (severityFilter === "all") return remainingIssues;
    return remainingIssues.filter((i) => i.severity === severityFilter);
  }, [remainingIssues, severityFilter]);

  const handleApplySingleFix = useCallback(
    async (issue: DeckAuditIssue) => {
      if (issue.fixType === "none") return;
      const targetSlide = slideCtx.slides[issue.slideIndex];
      if (!targetSlide) return;

      setFixingId(issue.id);
      try {
        if (issue.fixType === "generate-notes") {
          const config = loadAiModelConfig();
          const res = await generateSpeakerNotesWithAi({
            slides: [targetSlide],
            tone: config.tone,
            modelConfig: config,
            constitution: slideCtx.constitution,
          });
          const note = res.notes[0];
          if (note) {
            const nextSlides = slideCtx.slides.map((s, idx) =>
              idx === issue.slideIndex
                ? { ...s, notesKo: note.notesKo, notesId: note.notesId }
                : s
            );
            slideCtx.setSlidesWithHistory(
              nextSlides,
              isKo
                ? `AI 발표자 노트 생성 (슬라이드 ${issue.slideIndex + 1})`
                : `AI speaker notes (Slide ${issue.slideIndex + 1})`,
              issue.slideIndex,
              true
            );
          }
        } else if (issue.patch) {
          const nextSlides = slideCtx.slides.map((s, idx) =>
            idx === issue.slideIndex ? { ...s, ...issue.patch } : s
          );
          slideCtx.setSlidesWithHistory(
            nextSlides,
            isKo
              ? `AI 자동 보정: ${issue.titleKo}`
              : `AI auto-fix: ${issue.titleEn}`,
            issue.slideIndex,
            true
          );
        }

        setResolvedIds((prev) => new Set(prev).add(issue.id));
        slideCtx.triggerToast(
          isKo
            ? `슬라이드 ${issue.slideIndex + 1}: "${issue.fixLabelKo}" 완료`
            : `Slide ${issue.slideIndex + 1}: ${issue.fixLabelEn} applied`
        );
      } catch (err: any) {
        slideCtx.triggerToast(
          err?.message || (isKo ? "보정 적용 중 오류가 발생했습니다." : "Failed to apply fix.")
        );
      } finally {
        setFixingId(null);
      }
    },
    [isKo, slideCtx]
  );

  const handleFixAllSafe = useCallback(async () => {
    const patchable = remainingIssues.filter((i) => i.fixType !== "none");
    if (patchable.length === 0) return;

    setFixingAll(true);
    try {
      let nextSlides = [...slideCtx.slides];
      const newlyResolved = new Set(resolvedIds);

      // 1. Apply deterministic patches first
      patchable
        .filter((i) => i.fixType !== "generate-notes" && i.patch)
        .forEach((issue) => {
          const cur = nextSlides[issue.slideIndex];
          if (cur && issue.patch) {
            nextSlides[issue.slideIndex] = { ...cur, ...issue.patch };
            newlyResolved.add(issue.id);
          }
        });

      // 2. Batch-generate missing speaker notes in a single API call
      const noteIssues = patchable.filter((i) => i.fixType === "generate-notes");
      if (noteIssues.length > 0) {
        const slidesForNotes = noteIssues
          .map((i) => nextSlides[i.slideIndex])
          .filter(Boolean);
        if (slidesForNotes.length > 0) {
          const config = loadAiModelConfig();
          const res = await generateSpeakerNotesWithAi({
            slides: slidesForNotes,
            tone: config.tone,
            modelConfig: config,
            constitution: slideCtx.constitution,
          });
          const noteMap = new Map(res.notes.map((n) => [n.slideId, n]));
          noteIssues.forEach((issue) => {
            const cur = nextSlides[issue.slideIndex];
            const hit = cur ? noteMap.get(cur.id) : undefined;
            if (cur && hit) {
              nextSlides[issue.slideIndex] = {
                ...cur,
                notesKo: hit.notesKo,
                notesId: hit.notesId,
              };
              newlyResolved.add(issue.id);
            }
          });
        }
      }

      slideCtx.setSlidesWithHistory(
        nextSlides,
        isKo ? "AI 전체 덱 자동 보정" : "AI Fix All Safe Issues",
        slideCtx.activeSlideIndex,
        true
      );
      setResolvedIds(newlyResolved);
      slideCtx.triggerToast(
        isKo
          ? `${newlyResolved.size - resolvedIds.size}건의 개선 항목을 일괄 보정했습니다.`
          : `Fixed ${newlyResolved.size - resolvedIds.size} issue(s) across the deck.`
      );
    } catch (err: any) {
      slideCtx.triggerToast(
        err?.message || (isKo ? "일괄 보정 중 오류가 발생했습니다." : "Batch fix failed.")
      );
    } finally {
      setFixingAll(false);
    }
  }, [isKo, remainingIssues, resolvedIds, slideCtx]);

  const severityMeta = (severity: DeckAuditIssue["severity"]) => {
    if (severity === "high") {
      return {
        label: isKo ? "높음" : "High",
        cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60",
      };
    }
    if (severity === "medium") {
      return {
        label: isKo ? "보통" : "Medium",
        cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60",
      };
    }
    return {
      label: isKo ? "권장" : "Low",
      cls: "bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-hairline)]",
    };
  };

  return (
    <ModalShell
      onClose={() => modalCtx.closeModal("deckAudit")}
      size="2xl"
      height="lg"
      ariaLabel={isKo ? "AI 덱 품질 진단 및 자동 보정" : "AI Deck Quality Audit"}
    >
      <ModalHeader
        title={isKo ? "AI 덱 진단 및 자동 보정" : "AI Deck Quality Audit"}
        subtitle={
          isKo
            ? "텍스트 밀도, 명도 대비, 강조색 일관성, 핵심 결론 및 발표자 노트를 한 번에 점검합니다."
            : "Checks density, contrast, accent consistency, key takeaways, and speaker notes."
        }
        onClose={() => modalCtx.closeModal("deckAudit")}
      />

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-5 bg-[var(--bg-surface)]">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--text-secondary)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--text-primary)]" strokeWidth={1.5} />
            <p className="text-sm">
              {isKo
                ? `${slideCtx.slides.length}장의 슬라이드를 분석하는 중...`
                : `Auditing ${slideCtx.slides.length} slides...`}
            </p>
          </div>
        ) : errorText ? (
          <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-red-700 dark:bg-red-950/30 dark:border-red-900/60 dark:text-red-300 text-sm flex items-center justify-between gap-4">
            <span>{errorText}</span>
            <Button variant="secondary" size="sm" onClick={() => void runAudit()}>
              {isKo ? "다시 시도" : "Retry"}
            </Button>
          </div>
        ) : report ? (
          <>
            {/* Top Score Summary Card */}
            <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-16 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col items-center justify-center shrink-0">
                  <span className="text-2xl font-bold tabular-nums leading-none text-[var(--text-primary)]">
                    {remainingIssues.length === 0 ? 100 : Math.min(100, report.score + resolvedIds.size * 3)}
                  </span>
                  <span className="text-[10px] font-medium text-[var(--text-muted)] mt-1">
                    / 100
                  </span>
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {remainingIssues.length === 0
                      ? isKo
                        ? "모든 점검 항목 통과"
                        : "Deck Ready to Present"
                      : isKo
                      ? `남은 개선 권장 항목 ${remainingIssues.length}건`
                      : `${remainingIssues.length} remaining suggestion(s)`}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {isKo ? report.summaryKo : report.summaryEn}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void runAudit()}
                  disabled={fixingAll}
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
                  {isKo ? "재검사" : "Re-scan"}
                </Button>
              </div>
            </div>

            {/* Filter Bar */}
            {remainingIssues.length > 0 && (
              <div className="flex items-center gap-1.5 border-b border-[var(--border-hairline)] pb-3">
                {(["all", "high", "medium", "low"] as const).map((sev) => {
                  const count =
                    sev === "all"
                      ? remainingIssues.length
                      : remainingIssues.filter((i) => i.severity === sev).length;
                  const active = severityFilter === sev;
                  const label =
                    sev === "all"
                      ? isKo
                        ? "전체"
                        : "All"
                      : sev === "high"
                      ? isKo
                        ? "높음"
                        : "High"
                      : sev === "medium"
                      ? isKo
                        ? "보통"
                        : "Medium"
                      : isKo
                      ? "권장"
                      : "Low";
                  return (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverityFilter(sev)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer tabular-nums ${
                        active
                          ? "bg-[var(--text-primary)] text-[var(--bg-surface)]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
                      }`}
                    >
                      {label} ({count})
                    </button>
                  );
                })}
              </div>
            )}

            {/* Issue List */}
            {remainingIssues.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-center border border-dashed border-[var(--border-hairline)] rounded-xl">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {isKo
                    ? "수정할 항목이 없습니다. 바로 발표하셔도 좋습니다."
                    : "No remaining issues. Your presentation is polished."}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-xl overflow-hidden bg-[var(--bg-surface)]">
                {filteredIssues.map((issue) => {
                  const meta = severityMeta(issue.severity);
                  const isBusy = fixingId === issue.id || fixingAll;
                  return (
                    <div
                      key={issue.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--bg-canvas)]/70 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border ${meta.cls}`}
                          >
                            {meta.label}
                          </span>
                          <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                            #{issue.slideIndex + 1}
                          </span>
                          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {isKo ? issue.titleKo : issue.titleEn}
                          </span>
                          <span className="text-xs text-[var(--text-muted)] truncate">
                            · {issue.slideTitle}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {isKo ? issue.descriptionKo : issue.descriptionEn}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            slideCtx.setActiveSlideIndex(issue.slideIndex);
                            modalCtx.closeModal("deckAudit");
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] transition-colors cursor-pointer"
                        >
                          <span>{isKo ? "이동" : "Go"}</span>
                          <ArrowRight className="w-3 h-3" strokeWidth={1.5} />
                        </button>
                        {issue.fixType !== "none" && (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleApplySingleFix(issue)}
                          >
                            {fixingId === issue.id ? (
                              <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" strokeWidth={1.5} />
                            ) : (
                              <Wrench className="w-3.5 h-3.5 mr-1" strokeWidth={1.5} />
                            )}
                            {isKo ? issue.fixLabelKo : issue.fixLabelEn}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : null}
      </div>

      {/* Footer */}
      <div className="px-6 py-3.5 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center justify-between gap-3">
        <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>
            {isKo
              ? "모든 자동 보정은 실행 취소(⌘Z)로 되돌릴 수 있습니다."
              : "Every auto-fix can be undone anytime with ⌘Z."}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => modalCtx.closeModal("deckAudit")}
          >
            {isKo ? "닫기" : "Close"}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={loading || fixingAll || remainingIssues.length === 0}
            onClick={() => void handleFixAllSafe()}
          >
            {fixingAll ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" strokeWidth={1.5} />
            ) : (
              <Sparkles className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
            )}
            {isKo ? "전체 자동 보정" : "Fix All Safe Issues"}
          </Button>
        </div>
      </div>
    </ModalShell>
  );
};
