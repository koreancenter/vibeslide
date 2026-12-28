export type CommandIntent =
  | {
      kind: "generate-image";
      insertionMode: "background" | "layout" | "overlay";
      aspectRatio: "16:9" | "4:3" | "1:1";
      styleHint: string;
      cleanedPrompt: string;
    }
  | {
      kind: "redesign-style";
      applyToAll: boolean;
      instructions: string;
    }
  | {
      kind: "slide-default";
    };

/**
 * Classifies natural-language commands inside AiPromptCommandBar so image generation
 * and style/redesign requests route cleanly to their dedicated endpoints.
 */
export function detectAiCommandIntent(
  rawInstruction: string,
  hasSelectedOverlay = false
): CommandIntent {
  const text = (rawInstruction || "").trim();
  if (!text) return { kind: "slide-default" };
  const lower = text.toLowerCase();

  // 1. Image generation / visual insertion intent
  const imageVerbRe =
    /(생성|만들어|그려|삽입|추가|넣어|바꿔|교체|변경|추천|찾아|generate|create|draw|insert|add|make|replace|find)/i;
  const imageNounRe =
    /(이미지|사진|비주얼|일러스트|삽화|배경\s*이미지|배경\s*사진|아트워크|image|photo|picture|visual|illustration|artwork|backdrop)/i;

  const isExplicitImageCmd =
    /^(이미지|사진|일러스트|image|photo|visual)\s*[:：]/i.test(text) ||
    (imageNounRe.test(lower) && imageVerbRe.test(lower));

  if (isExplicitImageCmd && !/글자|폰트|텍스트|레이아웃만/.test(lower)) {
    let insertionMode: "background" | "layout" | "overlay" = "layout";
    if (/(배경|백그라운드|풀\s*이미지|전체\s*배경|background|backdrop|full[- ]?bleed)/.test(lower)) {
      insertionMode = "background";
    } else if (
      hasSelectedOverlay ||
      /(개체|위젯|오버레이|자유|플로팅|카드\s*안에|오른쪽에\s*작게|왼쪽에\s*작게|overlay|floating|sticker)/.test(lower)
    ) {
      insertionMode = "overlay";
    }

    let aspectRatio: "16:9" | "4:3" | "1:1" = insertionMode === "background" ? "16:9" : "4:3";
    if (/(1:1|정사각|square)/.test(lower)) {
      aspectRatio = "1:1";
    } else if (/(16:9|와이드|wide)/.test(lower)) {
      aspectRatio = "16:9";
    } else if (/(4:3)/.test(lower)) {
      aspectRatio = "4:3";
    }

    let styleHint = "editorial minimal";
    if (/(일러스트|드로잉|벡터|illustrat|vector|flat)/.test(lower)) {
      styleHint = "modern minimalist vector illustration";
    } else if (/(3d|입체|아이소메트릭|isometric)/i.test(lower)) {
      styleHint = "clean minimalist 3D isometric render";
    } else if (/(실사|포토|사진|photo|realistic)/i.test(lower)) {
      styleHint = "photorealistic editorial photography";
    } else if (/(추상|그라데이션|기하학|abstract|gradient|geometric)/i.test(lower)) {
      styleHint = "abstract minimalist geometric art";
    }

    const cleanedPrompt = text
      .replace(/^(이미지|사진|일러스트|image|photo|visual)\s*[:：]\s*/i, "")
      .replace(
        /(이미지|사진|비주얼|일러스트|삽화|배경\s*이미지|배경\s*사진)를?\s*(생성|만들어|그려|삽입|추가|넣어)\s*(해\s*줘|줘|해|주세요)?/gi,
        ""
      )
      .trim();

    return {
      kind: "generate-image",
      insertionMode,
      aspectRatio,
      styleHint,
      cleanedPrompt: cleanedPrompt || text,
    };
  }

  // 2. Slide / Deck style redesign intent
  const styleStrongRe =
    /(리디자인|스타일\s*(변경|바꿔|추천|재설계|전환|적용)|테마\s*(변경|바꿔|추천|전환|적용)|색상\s*(변경|바꿔|팔레트|추천|조합)|분위기\s*(변경|바꿔|전환)|디자인\s*(변경|바꿔|리뉴얼|개선|추천)|redesign|restyle|change\s+(the\s+)?(style|theme|color|palette)|color\s+palette|new\s+look)/i;

  const toneOnlyRe =
    /(밝게|라이트\s*모드|라이트\s*톤|화이트\s*배경|어둡게|다크\s*모드|다크\s*톤|네이비\s*(배경|톤|스타일)|에메랄드\s*(배경|톤|스타일)|골드\s*(포인트|톤)|make\s+it\s+(darker|lighter|brighter|minimal|modern))/i;

  // Exclude content-only chart/table conversion commands so slideMorpher still handles them
  const isLayoutMorphOnly =
    /(막대\s*그래프|선\s*그래프|도넛\s*차트|폭포수\s*차트|비교표|대조표|표로\s*변환|수치\s*카드)/.test(lower);

  if (!isLayoutMorphOnly && (styleStrongRe.test(lower) || toneOnlyRe.test(lower))) {
    const applyToAll = /(전체\s*슬라이드|전체\s*덱|모든\s*슬라이드|all\s+slides|entire\s+deck|whole\s+deck)/i.test(lower);
    return {
      kind: "redesign-style",
      applyToAll,
      instructions: text,
    };
  }

  return { kind: "slide-default" };
}
