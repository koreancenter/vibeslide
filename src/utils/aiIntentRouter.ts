export type CommandIntent =
  | {
      kind: "generate-image";
      insertionMode: "background" | "layout" | "overlay";
      aspectRatio: "16:9" | "4:3" | "1:1";
      styleHint: string;
      cleanedPrompt: string;
    }
  | {
      kind: "insert-chart";
      instructions: string;
    }
  | {
      kind: "inject-template";
      templateHint: string;
      instructions: string;
    }
  | {
      kind: "extract-style";
      instructions: string;
    }
  | {
      kind: "speaker-notes";
      applyToAll: boolean;
      instructions: string;
    }
  | {
      kind: "deck-audit";
      instructions: string;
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
 * Classifies natural-language commands inside AiPromptCommandBar so image generation,
 * chart widget insertion, template injection, style extraction, speaker notes,
 * deck audits, and redesign requests route cleanly to their dedicated endpoints.
 */
export function detectAiCommandIntent(
  rawInstruction: string,
  hasSelectedOverlay = false,
  hasAttachedImage = false
): CommandIntent {
  const text = (rawInstruction || "").trim();
  if (!text) return { kind: "slide-default" };
  const lower = text.toLowerCase();

  // 0a. Deck-wide AI quality audit
  if (
    /(덱\s*(진단|점검|검수|감사|검사|리뷰)|전체\s*슬라이드\s*(점검|진단|검사|검수)|품질\s*(진단|점검|검사)|deck\s*(audit|check|review)|audit\s+(the\s+)?deck)/i.test(
      lower
    )
  ) {
    return { kind: "deck-audit", instructions: text };
  }

  // 0b. Speaker notes / presenter script generation
  if (
    /(발표자?\s*(노트|스크립트|대본|멘트)|스피커\s*노트|speaker\s*notes|presenter\s*script|talking\s*points)/i.test(
      lower
    )
  ) {
    const applyToAll = /(전체|모든\s*슬라이드|덱\s*전체|all\s+slides|entire\s+deck|whole\s+deck)/i.test(lower);
    return { kind: "speaker-notes", applyToAll, instructions: text };
  }

  // 0c. Reference image style extraction (when an image is attached)
  if (
    hasAttachedImage &&
    /(스타일\s*(추출|따라|맞춰|복제|적용)|디자인\s*(추출|따라|맞춰|복제)|레퍼런스|색상\s*(추출|따라)|이\s*이미지\s*(스타일|톤|느낌)|extract\s+style|match\s+(this\s+)?style|reference\s+style)/i.test(
      lower
    )
  ) {
    return {
      kind: "extract-style",
      instructions: text,
    };
  }

  // 1. Saved template design injection
  const isTemplateInject =
    /^(템플릿|template)\s*[:：]/i.test(text) ||
    /(템플릿\s*(주입|적용|씌워|입혀|기반|리디자인|변환)|디자인\s*템플릿\s*(적용|주입)|inject\s+template|apply\s+template)/i.test(
      lower
    );
  if (isTemplateInject) {
    const templateHint = text
      .replace(/^(템플릿|template)\s*[:：]\s*/i, "")
      .replace(
        /(템플릿|디자인\s*템플릿)(을|를|으로|로)?\s*(주입|적용|씌워|입혀|변환|리디자인)\s*(해\s*줘|줘|해|주세요)?/gi,
        ""
      )
      .trim();
    return {
      kind: "inject-template",
      templateHint,
      instructions: text,
    };
  }

  // 2. Overlay chart widget creation & insertion
  const isExplicitChartPrefix = /^(차트|그래프|chart|graph)\s*[:：]/i.test(text);
  const chartNounRe =
    /(차트|그래프|막대\s*차트|막대\s*그래프|선\s*그래프|꺾은선|도넛\s*차트|원형\s*차트|파이\s*차트|폭포수\s*차트|워터폴|chart|graph|bar\s*chart|line\s*chart|donut\s*chart|waterfall)/i;
  const chartVerbRe =
    /(삽입|추가|넣어|그려|생성|만들어|배치|insert|add|create|generate|plot|draw|build)/i;
  const wantsFullSlideMorph =
    /(슬라이드\s*(전체|자체)|레이아웃을?\s*(바꿔|변경|전환)|전체\s*슬라이드를?\s*차트로|convert\s+slide)/i.test(
      lower
    );

  if (
    !wantsFullSlideMorph &&
    (isExplicitChartPrefix || (chartNounRe.test(lower) && chartVerbRe.test(lower)))
  ) {
    const cleaned = text.replace(/^(차트|그래프|chart|graph)\s*[:：]\s*/i, "").trim();
    return {
      kind: "insert-chart",
      instructions: cleaned || text,
    };
  }

  // 3. Image generation / visual insertion intent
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

  // 4. Slide / Deck style redesign intent
  const styleStrongRe =
    /(리디자인|스타일\s*(변경|바꿔|추천|재설계|전환|적용)|테마\s*(변경|바꿔|추천|전환|적용)|색상\s*(변경|바꿔|팔레트|추천|조합)|분위기\s*(변경|바꿔|전환)|디자인\s*(변경|바꿔|리뉴얼|개선|추천)|redesign|restyle|change\s+(the\s+)?(style|theme|color|palette)|color\s+palette|new\s+look)/i;

  const toneOnlyRe =
    /(밝게|라이트\s*모드|라이트\s*톤|화이트\s*배경|어둡게|다크\s*모드|다크\s*톤|네이비\s*(배경|톤|스타일)|에메랄드\s*(배경|톤|스타일)|골드\s*(포인트|톤)|make\s+it\s+(darker|lighter|brighter|minimal|modern))/i;

  // Exclude content-only chart/table conversion commands so slideMorpher still handles them
  const isLayoutMorphOnly =
    /(비교표|대조표|표로\s*변환|수치\s*카드)/.test(lower);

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
