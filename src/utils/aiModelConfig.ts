import { AiModelConfig, AiTonePreset } from "../types";

const AI_CONFIG_KEY = "vibe_slide_ai_model_config";

export const DEFAULT_AI_CONFIG: AiModelConfig = {
  provider: "gemini-cloud",
  modelName: "",
  localEndpoint: "http://localhost:11434/v1",
  tone: "quiet-luxury",
};

export const TONE_PRESETS: {
  id: AiTonePreset;
  labelKo: string;
  labelEn: string;
  badge: string;
  desc: string;
  systemInstruction: string;
}[] = [
  {
    id: "quiet-luxury",
    labelKo: "절제된 미니멀",
    labelEn: "Refined Minimal",
    badge: "미니멀",
    desc: "불필요한 장식을 배제한 깔끔한 임원 보고 및 에디토리얼 톤",
    systemInstruction:
      "Maintain a clean, restrained minimal aesthetic with clear executive hierarchy and balanced whitespace. Avoid hype or buzzwords.",
  },
  {
    id: "consulting",
    labelKo: "전략 컨설팅",
    labelEn: "Executive Strategy",
    badge: "전략 컨설팅",
    desc: "가설 지향적 피라미드 구조와 핵심 축 중심의 경영진 요약",
    systemInstruction:
      "Apply a top-down pyramid principle. Group insights into mutually exclusive pillars, action-driven statements, and executive takeaways.",
  },
  {
    id: "startup-pitch",
    labelKo: "스타트업 투자 피치",
    labelEn: "Investor Pitch",
    badge: "투자 피치",
    desc: "투자 제안용 문제-해결-시장 기회 및 핵심 성장 지표 강조",
    systemInstruction:
      "Adopt a high-impact investor pitch tone. Put traction metrics front and center, emphasize differentiation, scale, and concise action verbs.",
  },
  {
    id: "academic",
    labelKo: "리서치 및 학술",
    labelEn: "Research & Academic",
    badge: "리서치·학술",
    desc: "근거 기반 분석과 체계적인 학술·정책 보고 어조",
    systemInstruction:
      "Maintain formal academic terminology, clear methodology framing, and structured empirical analysis.",
  },
];

export function loadAiModelConfig(): AiModelConfig {
  if (typeof window === "undefined") return DEFAULT_AI_CONFIG;
  try {
    const saved = localStorage.getItem(AI_CONFIG_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...DEFAULT_AI_CONFIG, ...parsed };
    }
  } catch (e) {
    console.warn("Failed to load AI model config:", e);
  }
  return DEFAULT_AI_CONFIG;
}

export function saveAiModelConfig(cfg: AiModelConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(cfg));
  } catch (e) {
    console.warn("Failed to save AI model config:", e);
  }
}
