import { Language, SlideData } from "../../types";

export type SlideDensity = "normal" | "compact" | "tight";

export function computeSlideDensity(slide: SlideData, language: Language): SlideDensity {
  const getLen = (ko?: string, id?: string, ja?: string): number => {
    if (language === "ko") return (ko || id || "").length;
    if (language === "ja") return (ja || ko || id || "").length;
    if (language === "id" || language === "en") return (id || ko || "").length;
    return (ko || "").length + (id && id !== ko ? id.length * 0.75 : 0);
  };

  const bullets = Array.isArray(slide.bullets) ? slide.bullets : [];
  const stats = Array.isArray(slide.stats) ? slide.stats : [];
  const titleLen = getLen(slide.titleKo, slide.titleId, slide.titleJa);
  const subLen = getLen(slide.subtitleKo, slide.subtitleId, slide.subtitleJa);
  const bulletTextLen = bullets.reduce(
    (sum, b) => sum + getLen(b.titleKo, b.titleId, b.titleJa) + getLen(b.descKo, b.descId, b.descJa),
    0
  );
  const statTextLen = stats.reduce(
    (sum, s) => sum + getLen(s.labelKo, s.labelId) + getLen(s.subKo, s.subId),
    0
  );
  const totalChars = titleLen + subLen + bulletTextLen + statTextLen;

  if (slide.layout === "split-info") {
    if (bullets.length >= 5 || totalChars >= 420) return "tight";
    if (bullets.length >= 3 && totalChars >= 210) return "compact";
    if (bullets.length >= 4 || totalChars >= 280) return "compact";
    return "normal";
  }

  if (slide.layout === "cards-2" || slide.layout === "cards-3" || slide.layout === "general") {
    if (bullets.length >= 6 || totalChars >= 520) return "tight";
    if (bullets.length >= 4 || totalChars >= 300) return "compact";
    return "normal";
  }

  if (slide.layout === "process-3") {
    if (totalChars >= 420) return "tight";
    if (totalChars >= 240) return "compact";
    return "normal";
  }

  if (slide.layout === "key-stats") {
    if (totalChars >= 320) return "tight";
    if (totalChars >= 200) return "compact";
    return "normal";
  }

  return "normal";
}

export function canSplitSlide(slide: SlideData): boolean {
  const bulletCount = Array.isArray(slide.bullets) ? slide.bullets.length : 0;
  const statCount = Array.isArray(slide.stats) ? slide.stats.length : 0;
  return bulletCount >= 2 || statCount >= 3;
}

export function splitSlideIntoTwo(slide: SlideData): [SlideData, SlideData] | null {
  const nowId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
  const bullets = Array.isArray(slide.bullets) ? slide.bullets : [];
  const stats = Array.isArray(slide.stats) ? slide.stats : [];

  const appendPart = (text: string | undefined, part: string) => {
    if (!text || !text.trim()) return undefined;
    const stripped = text.trim().replace(/\s*\(\d+\/\d+\)\s*$/, "");
    return `${stripped} ${part}`;
  };

  if (bullets.length >= 2) {
    const mid = Math.ceil(bullets.length / 2);
    const firstBullets = bullets.slice(0, mid).map((b) => ({ ...b }));
    const secondBullets = bullets.slice(mid).map((b) => ({ ...b }));

    const part1: SlideData = {
      ...slide,
      titleKo: appendPart(slide.titleKo, "(1/2)") || slide.titleKo,
      titleId: appendPart(slide.titleId, "(1/2)") || slide.titleId,
      titleJa: appendPart(slide.titleJa, "(1/2)"),
      bullets: firstBullets,
    };

    const part2: SlideData = {
      ...slide,
      id: `slide_split_${nowId}`,
      titleKo: appendPart(slide.titleKo, "(2/2)") || slide.titleKo,
      titleId: appendPart(slide.titleId, "(2/2)") || slide.titleId,
      titleJa: appendPart(slide.titleJa, "(2/2)"),
      bullets: secondBullets,
      // Keep primary image on part 1 so part 2 stays airy and balanced
      image: slide.layout === "split-info" ? slide.image : undefined,
      overlayElements: undefined,
    };

    return [part1, part2];
  }

  if (stats.length >= 3) {
    const mid = Math.ceil(stats.length / 2);
    const part1: SlideData = {
      ...slide,
      titleKo: appendPart(slide.titleKo, "(1/2)") || slide.titleKo,
      titleId: appendPart(slide.titleId, "(1/2)") || slide.titleId,
      stats: stats.slice(0, mid).map((s) => ({ ...s })),
    };
    const part2: SlideData = {
      ...slide,
      id: `slide_split_${nowId}`,
      titleKo: appendPart(slide.titleKo, "(2/2)") || slide.titleKo,
      titleId: appendPart(slide.titleId, "(2/2)") || slide.titleId,
      stats: stats.slice(mid).map((s) => ({ ...s })),
      overlayElements: undefined,
    };
    return [part1, part2];
  }

  return null;
}
