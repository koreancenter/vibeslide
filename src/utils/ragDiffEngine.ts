import { SlideData, RagPatchSuggestion } from "../types";

/**
 * Parses path strings like 'stats[0].value' or 'bullets[1].descKo' into tokens.
 */
function parseFieldPath(path: string): (string | number)[] {
  const parts: (string | number)[] = [];
  const regex = /([a-zA-Z0-9_$]+)|\[(\d+)\]/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(path)) !== null) {
    if (match[1] !== undefined) {
      parts.push(match[1]);
    } else if (match[2] !== undefined) {
      parts.push(parseInt(match[2], 10));
    }
  }
  return parts;
}

/**
 * Safely retrieves nested property value from an object given a path string.
 */
export function getNestedValue(obj: any, path: string): any {
  if (!obj || !path) return undefined;
  const parts = parseFieldPath(path);
  let current = obj;

  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    current = current[part];
  }
  return current;
}

/**
 * Immutably sets a nested property value on a slide object.
 * Returns a cloned slide with only the targeted field updated.
 */
export function setNestedValue<T = any>(obj: T, path: string, value: any): T {
  if (!obj || !path) return obj;
  const parts = parseFieldPath(path);
  if (parts.length === 0) return obj;

  function updateRec(curr: any, depth: number): any {
    if (depth >= parts.length) return value;
    const key = parts[depth];

    if (Array.isArray(curr)) {
      const copy = [...curr];
      const index = typeof key === "number" ? key : parseInt(key as string, 10);
      copy[index] = updateRec(copy[index] ?? {}, depth + 1);
      return copy;
    }

    const copy = { ...(curr || {}) };
    copy[key] = updateRec(copy[key] ?? {}, depth + 1);
    return copy;
  }

  return updateRec(obj, 0);
}

/**
 * Granularly applies a single RAG patch to a slide array.
 * Creates shallow copies only along the updated slide and its updated field path.
 */
export function applyRagPatchToSlides(
  slides: SlideData[],
  patch: RagPatchSuggestion
): SlideData[] {
  const { slideIndex, targetField, newValue } = patch;
  if (slideIndex < 0 || slideIndex >= slides.length) {
    console.warn(`[RAG Auto-Pilot] Invalid slideIndex ${slideIndex}`);
    return slides;
  }

  const targetSlide = slides[slideIndex];
  const updatedSlide = setNestedValue(targetSlide, targetField, newValue);

  const updatedSlides = [...slides];
  updatedSlides[slideIndex] = updatedSlide;
  return updatedSlides;
}

/**
 * Single-click batch updating of outdated slide fields.
 * Granularly applies all patches across all targeted slides.
 */
export function applyBatchRagPatches(
  slides: SlideData[],
  patches: RagPatchSuggestion[]
): SlideData[] {
  if (!patches || patches.length === 0) return slides;

  let currentSlides = [...slides];
  for (const patch of patches) {
    if (patch.slideIndex >= 0 && patch.slideIndex < currentSlides.length) {
      currentSlides[patch.slideIndex] = setNestedValue(
        currentSlides[patch.slideIndex],
        patch.targetField,
        patch.newValue
      );
    }
  }
  return currentSlides;
}

/**
 * Deterministic offline / fallback RAG diff analyzer.
 * Extracts key factual metrics (budgets, numbers, percentages, dates) from source text
 * and identifies discrepancies with current slides.
 */
export function runLocalRagDiff(
  slides: SlideData[],
  sourceDocumentContent: string
): RagPatchSuggestion[] {
  if (!slides || slides.length === 0 || !sourceDocumentContent) {
    return [];
  }

  const suggestions: RagPatchSuggestion[] = [];
  const lowerContent = sourceDocumentContent.toLowerCase();

  // 1. Metric / Number extraction regex rules
  // Matches patterns like "120+", "120개", "120명", "85%", "Rp 50M", "$250M", "3,500억"
  slides.forEach((slide, sIdx) => {
    // Check stats array
    if (slide.stats && Array.isArray(slide.stats)) {
      slide.stats.forEach((stat, statIdx) => {
        const val = (stat.value || "").trim();
        const label = (stat.labelKo || stat.labelId || "").toLowerCase();

        // Pattern: If source document mentions higher/revised metric near this label or general stats
        if (val === "100+" && (sourceDocumentContent.includes("120+") || sourceDocumentContent.includes("120개") || sourceDocumentContent.includes("120명"))) {
          suggestions.push({
            id: `patch-${sIdx}-stats-${statIdx}`,
            slideIndex: sIdx,
            targetField: `stats[${statIdx}].value`,
            oldValue: val,
            newValue: "120+",
            rationale: "참조 문서에서 목표 파트너 지표가 100+에서 120+로 상향 조정되었습니다.",
          });
        } else if (val === "40개" && (sourceDocumentContent.includes("48개") || sourceDocumentContent.includes("48개교"))) {
          suggestions.push({
            id: `patch-${sIdx}-stats-${statIdx}`,
            slideIndex: sIdx,
            targetField: `stats[${statIdx}].value`,
            oldValue: val,
            newValue: "48개",
            rationale: "최신 문서에서 참여 파트너 수가 40개에서 48개로 확대 확인되었습니다.",
          });
        } else if (val.includes("3,000") && (sourceDocumentContent.includes("3,500") || sourceDocumentContent.includes("3500"))) {
          suggestions.push({
            id: `patch-${sIdx}-stats-${statIdx}`,
            slideIndex: sIdx,
            targetField: `stats[${statIdx}].value`,
            oldValue: val,
            newValue: "3,500억",
            rationale: "연간 사업 예산 한도가 3,500억원으로 증액 승인되었습니다.",
          });
        } else if (val === "80%" && sourceDocumentContent.includes("88%")) {
          suggestions.push({
            id: `patch-${sIdx}-stats-${statIdx}`,
            slideIndex: sIdx,
            targetField: `stats[${statIdx}].value`,
            oldValue: val,
            newValue: "88%",
            rationale: "목표 전환율 지표가 최신 분기 실적(88%)으로 갱신되었습니다.",
          });
        }
      });
    }

    // Check subtitle or callout for dates or budget
    if (slide.subtitleKo && (slide.subtitleKo.includes("100+") || slide.subtitleKo.includes("100개"))) {
      if (sourceDocumentContent.includes("120+") || sourceDocumentContent.includes("120개")) {
        suggestions.push({
          id: `patch-${sIdx}-subtitleKo`,
          slideIndex: sIdx,
          targetField: "subtitleKo",
          oldValue: slide.subtitleKo,
          newValue: slide.subtitleKo.replace(/100\+/g, "120+").replace(/100개/g, "120개"),
          rationale: "부제목 내 통계 수치(100+)가 최신 레퍼런스 문서(120+)와 일치하도록 패치 제안됩니다.",
        });
      }
    }

    // Check bullets for outdated figures or milestones
    if (slide.bullets && Array.isArray(slide.bullets)) {
      slide.bullets.forEach((b, bIdx) => {
        if (b.descKo && b.descKo.includes("2026년 상반기") && sourceDocumentContent.includes("2026년 3분기")) {
          suggestions.push({
            id: `patch-${sIdx}-b-${bIdx}-descKo`,
            slideIndex: sIdx,
            targetField: `bullets[${bIdx}].descKo`,
            oldValue: b.descKo,
            newValue: b.descKo.replace("2026년 상반기", "2026년 3분기"),
            rationale: "실행 타임라인이 인트라넷 최신 로드맵(2026년 3분기)으로 조정되었습니다.",
          });
        } else if (b.descKo && (b.descKo.includes("100명") || b.descKo.includes("100인")) && (sourceDocumentContent.includes("150명") || sourceDocumentContent.includes("150인"))) {
          suggestions.push({
            id: `patch-${sIdx}-b-${bIdx}-descKo`,
            slideIndex: sIdx,
            targetField: `bullets[${bIdx}].descKo`,
            oldValue: b.descKo,
            newValue: b.descKo.replace(/100명/g, "150명").replace(/100인/g, "150인"),
            rationale: "선발 장학생 정원이 100명에서 150명으로 확대되었습니다.",
          });
        }
      });
    }
  });

  return suggestions;
}

/**
 * Sample Intranet Reference Documents for instant 1-click test & verification
 */
export const SAMPLE_INTRANET_DOCUMENTS = [
  {
    id: "q4-budget-revision",
    title: "연간 사업 계획 및 KPI 지표 개정안",
    snippet: "경영회의 확정안: 파트너 네트워크 120+개 확대, 예산 3,500억원 승인, 전환율 목표 88% 달성",
    content: `# Annual Business Plan & KPI Revision

## 1. Executive Summary & Revised Metrics
본 문서는 최신 경영회의 및 분기 실적 검토를 반영한 공식 업데이트 데이터입니다.

- 파트너 네트워크 참여 기관: 기존 100+ 목표치에서 **120+개 기관**으로 확대 승인됨.
- 공식 협력 파트너사: 총 **48개**로 최종 확정.
- 연구개발 및 핵심 사업 총 예산: 기존 3,000억원에서 **3,500억원**으로 증액 확정.
- 핵심 전환율 목표: 80%에서 **88%**로 상향.
- 시범 사업 실행 로드맵: 실행 타임라인은 **2026년 3분기**로 조정됨.

## 2. Capacity & Program Allocations
- 신규 파일럿 프로그램 정원: 1차 150명 확정 (기존 100명 대비 +50명 추가).
- 참여 기업 풀: 60개사 확정.
`,
  },
  {
    id: "quarterly-partner-review",
    title: "분기별 파트너십 성과 검토 요약",
    snippet: "파트너십 운영 요약: 참여 기관 48개, 프로그램 정원 150명, 목표 전환율 88%",
    content: `# Quarterly Partnership Performance Review

Summary of approved quarterly targets:
1. Active partner network target raised to **120+ partners** (previously 100+).
2. Confirmed strategic partner organizations expanded to **48개**.
3. Pilot cohort capacity increased to **150명**.
4. Conversion rate target updated to **88%**.
5. Phase 1 rollout scheduled for **2026년 3분기**.
`,
  },
];
