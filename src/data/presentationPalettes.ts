/**
 * Presentation redesign palettes and heuristic layout selection logic
 */

export interface RedesignPalette {
  name: string;
  nameKo?: string;
  customBg: string;
  customAccentColor: string;
  customAccentSecondary: string;
  customBadgeBg: string;
  customBadgeText: string;
  tone?: "light" | "dark";
}

export interface RedesignVariant {
  id: string;
  nameKo: string;
  nameEn: string;
  descriptionKo: string;
  descriptionEn: string;
  layout: string;
  customBg: string;
  customAccentColor: string;
  customAccentSecondary: string;
  customBadgeBg: string;
  customBadgeText: string;
}

export const REDESIGN_PALETTES: RedesignPalette[] = [
  {
    name: "Clean Editorial White",
    nameKo: "클린 화이트",
    customBg: "#ffffff",
    customAccentColor: "#2563eb",
    customAccentSecondary: "#18181b",
    customBadgeBg: "#f4f4f5",
    customBadgeText: "#18181b",
    tone: "light",
  },
  {
    name: "Warm Stone Light",
    nameKo: "웜 스톤 라이트",
    customBg: "#fafaf9",
    customAccentColor: "#0f766e",
    customAccentSecondary: "#44403c",
    customBadgeBg: "#e7e5e4",
    customBadgeText: "#1c1917",
    tone: "light",
  },
  {
    name: "Modern Executive Pearl",
    nameKo: "모던 펄 라이트",
    customBg: "#f8fafc",
    customAccentColor: "#2563eb",
    customAccentSecondary: "#4f46e5",
    customBadgeBg: "#eff6ff",
    customBadgeText: "#1d4ed8",
    tone: "light",
  },
  {
    name: "Midnight Slate",
    nameKo: "미드나잇 슬레이트",
    customBg: "#0f172a",
    customAccentColor: "#38bdf8",
    customAccentSecondary: "#818cf8",
    customBadgeBg: "#1e293b",
    customBadgeText: "#38bdf8",
    tone: "dark",
  },
  {
    name: "Deep Navy",
    nameKo: "딥 네이비",
    customBg: "#0a192f",
    customAccentColor: "#60a5fa",
    customAccentSecondary: "#38bdf8",
    customBadgeBg: "#112240",
    customBadgeText: "#e2e8f0",
    tone: "dark",
  },
  {
    name: "Emerald Forest",
    nameKo: "에메랄드 포레스트",
    customBg: "#022c22",
    customAccentColor: "#34d399",
    customAccentSecondary: "#10b981",
    customBadgeBg: "#064e3b",
    customBadgeText: "#a7f3d0",
    tone: "dark",
  },
  {
    name: "Indigo Royal",
    nameKo: "인디고 로열",
    customBg: "#1e1b4b",
    customAccentColor: "#a78bfa",
    customAccentSecondary: "#c084fc",
    customBadgeBg: "#312e81",
    customBadgeText: "#ede9fe",
    tone: "dark",
  },
  {
    name: "Dark Amber Executive",
    nameKo: "차콜 골드",
    customBg: "#18181b",
    customAccentColor: "#f59e0b",
    customAccentSecondary: "#fbbf24",
    customBadgeBg: "#27272a",
    customBadgeText: "#fef3c7",
    tone: "dark",
  },
  {
    name: "Nordic Oceanic",
    nameKo: "노르딕 오션",
    customBg: "#082f49",
    customAccentColor: "#06b6d4",
    customAccentSecondary: "#38bdf8",
    customBadgeBg: "#0c4a6e",
    customBadgeText: "#e0f2fe",
    tone: "dark",
  },
  {
    name: "Crimson Stone",
    nameKo: "크림슨 스톤",
    customBg: "#1c1917",
    customAccentColor: "#f43f5e",
    customAccentSecondary: "#fb7185",
    customBadgeBg: "#292524",
    customBadgeText: "#ffe4e6",
    tone: "dark",
  },
];

function pickCandidateLayouts(slide: any, triedLayouts: string[] = []): string[] {
  const currentLayout = slide?.layout || "general";
  const allLayouts = [
    "overview",
    "cards-3",
    "cards-2",
    "split-info",
    "key-stats",
    "full-image",
    "comparison-table",
    "action-items",
    "process-3",
    "general",
  ];

  const hasStats = Array.isArray(slide?.stats) && slide.stats.length >= 2;
  const hasImage = Boolean(slide?.image?.url);
  const bulletCount = Array.isArray(slide?.bullets) ? slide.bullets.length : 0;

  const ranked: string[] = [];
  if (hasStats) ranked.push("key-stats");
  if (hasImage && bulletCount <= 2) ranked.push("full-image");
  if (hasImage) ranked.push("split-info");
  if (bulletCount === 3) ranked.push("cards-3", "process-3");
  if (bulletCount === 2) ranked.push("cards-2");
  if (bulletCount >= 3) ranked.push("action-items", "overview");

  const combined = Array.from(new Set([...ranked, ...allLayouts])).filter(
    (l) => l !== currentLayout
  );
  const untried = combined.filter((l) => !triedLayouts.includes(l));
  return untried.length >= 3 ? untried : combined;
}

function rankPalettesByInstruction(
  palettes: RedesignPalette[],
  instructions: string,
  currentBg: string
): RedesignPalette[] {
  const lower = (instructions || "").toLowerCase();
  const wantsLight = /밝|라이트|화이트|미니멀|깨끗|light|white|bright|minimal|clean/.test(lower);
  const wantsDark = /어둡|다크|블랙|차콜|고급|무겁|dark|black|charcoal|executive/.test(lower);
  const wantsNavy = /네이비|파랑|블루|navy|blue|ocean|slate/.test(lower);
  const wantsEmerald = /에메랄드|초록|그린|emerald|green|teal/.test(lower);
  const wantsGold = /골드|앰버|금색|노랑|gold|amber|warm/.test(lower);
  const wantsPurple = /보라|인디고|퍼플|purple|indigo|violet/.test(lower);
  const wantsRose = /레드|크림슨|버건디|로즈|red|rose|crimson/.test(lower);

  const scored = palettes.map((p, idx) => {
    let score = 0;
    const text = `${p.name} ${p.nameKo || ""}`.toLowerCase();
    if (p.customBg.toLowerCase() === currentBg) score -= 5;
    if (wantsLight && p.tone === "light") score += 10;
    if (wantsDark && p.tone === "dark") score += 10;
    if (wantsNavy && /navy|slate|ocean|pearl/.test(text)) score += 8;
    if (wantsEmerald && /emerald|stone/.test(text)) score += 8;
    if (wantsGold && /amber/.test(text)) score += 8;
    if (wantsPurple && /indigo/.test(text)) score += 8;
    if (wantsRose && /crimson/.test(text)) score += 8;
    return { p, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return scored.map((s) => s.p);
}

export function getSmartRedesignVariants(
  slide: any,
  triedLayouts: string[] = [],
  instructions = "",
  count = 3
): RedesignVariant[] {
  const layouts = pickCandidateLayouts(slide, triedLayouts);
  const currentBg = (slide?.customBg || "").toLowerCase();
  const rankedPalettes = rankPalettesByInstruction(REDESIGN_PALETTES, instructions, currentBg);

  // Pick diverse palettes (ensure light + dark variety when no explicit tone is requested)
  const lower = (instructions || "").toLowerCase();
  const hasExplicitTone = /밝|라이트|화이트|light|white|어둡|다크|블랙|dark|black/.test(lower);
  const chosenPalettes: RedesignPalette[] = [];

  if (!hasExplicitTone && count >= 3) {
    const firstLight = rankedPalettes.find((p) => p.tone === "light");
    const firstDark = rankedPalettes.find((p) => p.tone === "dark");
    if (firstLight) chosenPalettes.push(firstLight);
    if (firstDark) chosenPalettes.push(firstDark);
  }

  for (const p of rankedPalettes) {
    if (chosenPalettes.length >= count) break;
    if (!chosenPalettes.some((c) => c.name === p.name)) {
      chosenPalettes.push(p);
    }
  }

  return chosenPalettes.slice(0, count).map((palette, i) => {
    const layout = layouts[i % layouts.length] || slide?.layout || "cards-3";
    return {
      id: `variant-${i + 1}-${palette.name.toLowerCase().replace(/\s+/g, "-")}`,
      nameKo: palette.nameKo || palette.name,
      nameEn: palette.name,
      descriptionKo:
        palette.tone === "light"
          ? `밝고 정돈된 ${layout} 구성`
          : `대비감 있는 다크 ${layout} 구성`,
      descriptionEn:
        palette.tone === "light"
          ? `Clean light ${layout} composition`
          : `High-contrast dark ${layout} composition`,
      layout,
      customBg: palette.customBg,
      customAccentColor: palette.customAccentColor,
      customAccentSecondary: palette.customAccentSecondary,
      customBadgeBg: palette.customBadgeBg,
      customBadgeText: palette.customBadgeText,
    };
  });
}

export function getSmartRedesign(slide: any, triedLayouts: string[] = []) {
  const variants = getSmartRedesignVariants(slide, triedLayouts, "", 1);
  const v = variants[0];
  return {
    layout: v.layout,
    customBg: v.customBg,
    customAccentColor: v.customAccentColor,
    customAccentSecondary: v.customAccentSecondary,
    customBadgeBg: v.customBadgeBg,
    customBadgeText: v.customBadgeText,
  };
}
