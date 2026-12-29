import { SlideData } from "../../types";

export interface SlideHealthSummary {
  level: "ok" | "warn" | "critical";
  jewelClass: "sb-jewel-emerald" | "sb-jewel-amber" | "sb-jewel-rose";
  reasonKo: string;
  reasonEn: string;
  estSeconds: number;
  hasNotes: boolean;
}

const parseHexLuminance = (hex?: string): number | null => {
  if (!hex || typeof hex !== "string") return null;
  const clean = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
};

/**
 * Estimates spoken presentation duration in seconds based on speaker notes (preferred)
 * or visible slide copy (~4.5 Korean syllables/sec, ~2.5 English words/sec).
 */
export function estimateSlideTalkSeconds(slide: SlideData, isKo = true): number {
  const notes = (isKo ? slide.notesKo : slide.notesId) || slide.notesKo || slide.notesId || "";
  const trimmedNotes = notes.trim();
  if (trimmedNotes.length > 0) {
    const hasHangul = /[가-힣]/.test(trimmedNotes);
    if (hasHangul) {
      return Math.max(15, Math.min(300, Math.round(trimmedNotes.length / 4.8)));
    }
    const words = trimmedNotes.split(/\s+/).filter(Boolean).length;
    return Math.max(15, Math.min(300, Math.round(words / 2.3)));
  }

  const bullets = Array.isArray(slide.bullets) ? slide.bullets.length : 0;
  const stats = Array.isArray(slide.stats) ? slide.stats.length : 0;
  const isCover = slide.layout === "cover";
  if (isCover) return 25;
  return Math.max(25, Math.min(120, 30 + bullets * 12 + stats * 6));
}

export function formatDurationCompact(totalSeconds: number, isKo = true): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  if (sec < 60) return isKo ? `${sec}초` : `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (s === 0) return isKo ? `${m}분` : `${m}m`;
  return isKo ? `${m}분 ${s}초` : `${m}m ${s}s`;
}

/**
 * Evaluates live visual/content health for a single slide to drive quiet 6px .sb-jewel-dot cues.
 */
export function evaluateSlideHealth(slide: SlideData, index: number, isKo = true): SlideHealthSummary {
  const bullets = Array.isArray(slide.bullets) ? slide.bullets : [];
  const longBullets = bullets.filter((b) => String(b?.descKo || "").length > 95).length;
  const hasNotes = Boolean((slide.notesKo || "").trim() || (slide.notesId || "").trim());
  const estSeconds = estimateSlideTalkSeconds(slide, isKo);

  // Badge contrast check
  if (slide.customBadgeBg && slide.customBadgeText) {
    const l1 = parseHexLuminance(slide.customBadgeBg);
    const l2 = parseHexLuminance(slide.customBadgeText);
    if (l1 !== null && l2 !== null) {
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      if (ratio < 3.6) {
        return {
          level: "critical",
          jewelClass: "sb-jewel-rose",
          reasonKo: `배지 명도 대비 부족 (${ratio.toFixed(1)}:1)`,
          reasonEn: `Low badge contrast (${ratio.toFixed(1)}:1)`,
          estSeconds,
          hasNotes,
        };
      }
    }
  }

  if (bullets.length > 6 || longBullets >= 2) {
    return {
      level: "critical",
      jewelClass: "sb-jewel-rose",
      reasonKo:
        bullets.length > 6
          ? `항목 과다 (${bullets.length}개)`
          : `장문 항목 ${longBullets}개 (압축 권장)`,
      reasonEn:
        bullets.length > 6
          ? `Too many bullets (${bullets.length})`
          : `${longBullets} overly dense bullets`,
      estSeconds,
      hasNotes,
    };
  }

  if (bullets.length > 5 || longBullets === 1) {
    return {
      level: "warn",
      jewelClass: "sb-jewel-amber",
      reasonKo: bullets.length > 5 ? "항목 5개 이내 권장" : "일부 문장 압축 권장",
      reasonEn: bullets.length > 5 ? "Recommend ≤ 5 bullets" : "Trim dense copy",
      estSeconds,
      hasNotes,
    };
  }

  const isCover = slide.layout === "cover" || index === 0;
  const hasTakeaway = Boolean((slide.calloutKo || "").trim() || (slide.calloutId || "").trim());
  if (!isCover && !hasTakeaway && (bullets.length > 0 || (slide.stats?.length || 0) > 0)) {
    return {
      level: "warn",
      jewelClass: "sb-jewel-amber",
      reasonKo: "핵심 결론(Takeaway) 없음",
      reasonEn: "Missing key takeaway",
      estSeconds,
      hasNotes,
    };
  }

  return {
    level: "ok",
    jewelClass: "sb-jewel-emerald",
    reasonKo: hasNotes ? "구성 균형 양호 · 노트 작성됨" : "구성 균형 양호",
    reasonEn: hasNotes ? "Balanced · Notes ready" : "Balanced layout",
    estSeconds,
    hasNotes,
  };
}
