import { SlideData, DesignConstitution, CanvasElement } from "../types";
import { loadDesignConstitution } from "./constitution";

export async function translateTextWithAi(
  text: string,
  sourceLang: "ko" | "id",
  targetLang: "ko" | "id",
  context?: string,
  constitution?: DesignConstitution
): Promise<string> {
  if (!text || text.trim() === "") return "";
  try {
    const activeConstitution = constitution ?? loadDesignConstitution();
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        sourceLang,
        targetLang,
        context: context || "Executive business presentation",
        constitution: activeConstitution,
      }),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.translatedText || text;
  } catch (error) {
    console.warn("Translation API call fallback:", error);
    // Simple basic fallback indicator
    return text;
  }
}

export async function translateSlideWithAi(
  slide: SlideData,
  targetLang: "ko" | "id",
  constitution?: DesignConstitution
): Promise<SlideData> {
  try {
    const activeConstitution = constitution ?? loadDesignConstitution();
    const res = await fetch("/api/translate-slide", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slide,
        targetLang,
        constitution: activeConstitution,
      }),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.slide || slide;
  } catch (error) {
    console.error("Slide translation API error:", error);
    throw error;
  }
}

export interface AttachedImagePayload {
  data: string;
  mimeType: string;
  name?: string;
  size?: number;
}

export async function aiSlideAssist(
  action: string,
  currentSlide: SlideData,
  instructions?: string,
  tone?: string,
  modelConfig?: any,
  attachedImage?: AttachedImagePayload | null,
  constitution?: DesignConstitution
): Promise<SlideData> {
  const activeConstitution = constitution ?? loadDesignConstitution();
  const res = await fetch("/api/ai-slide-assist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action,
      currentSlide,
      instructions,
      tone,
      modelConfig,
      attachedImage,
      constitution: activeConstitution,
    }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "AI assist failed");
  }
  const data = await res.json();
  return data.result || currentSlide;
}

export async function aiGenerateNextSlide(
  currentSlide: SlideData,
  instructions?: string,
  tone?: string,
  modelConfig?: any,
  attachedImage?: AttachedImagePayload | null,
  constitution?: DesignConstitution
): Promise<SlideData> {
  const activeConstitution = constitution ?? loadDesignConstitution();
  const res = await fetch("/api/ai-generate-next-slide", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      currentSlide,
      instructions,
      tone,
      modelConfig,
      attachedImage,
      constitution: activeConstitution,
    }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Failed to generate next slide");
  }
  const data = await res.json();
  return data.slide;
}

export interface DiscoveredAiModel {
  id: string;
  label: string;
  provider: "gemini-cloud" | "local-ollama" | "offline-rule";
  modelName: string;
}

export async function fetchLiveGeminiModels(
  refresh = false,
  ollamaEndpoint?: string
): Promise<{
  configured: boolean;
  models: DiscoveredAiModel[];
  remoteOllamaModels: DiscoveredAiModel[];
  error?: string;
}> {
  try {
    const params = new URLSearchParams();
    if (refresh) params.set("refresh", "1");
    if (ollamaEndpoint) params.set("ollamaEndpoint", ollamaEndpoint);
    const qs = params.toString();
    const res = await fetch(`/api/ai-models${qs ? `?${qs}` : ""}`);
    if (!res.ok) {
      return { configured: false, models: [], remoteOllamaModels: [], error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    return {
      configured: Boolean(data?.geminiConfigured),
      models: Array.isArray(data?.geminiModels) ? data.geminiModels : [],
      remoteOllamaModels: Array.isArray(data?.ollamaModels) ? data.ollamaModels : [],
      error: data?.error,
    };
  } catch (err: any) {
    return {
      configured: false,
      models: [],
      remoteOllamaModels: [],
      error: err?.message || "Failed to fetch models",
    };
  }
}

export async function fetchLiveOllamaModels(
  endpoint = "http://localhost:11434"
): Promise<{ ok: boolean; models: DiscoveredAiModel[]; error?: string }> {
  try {
    const cleanUrl = endpoint.replace(/\/v1\/?$/, "").replace(/\/+$/, "");
    const res = await fetch(`${cleanUrl}/api/tags`, {
      method: "GET",
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) {
      return { ok: false, models: [], error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    const models: DiscoveredAiModel[] = Array.isArray(data?.models)
      ? data.models
          .map((m: any) => (typeof m?.name === "string" ? m.name.trim() : ""))
          .filter(Boolean)
          .map((name: string) => ({
            id: `ollama:${name}`,
            label: name,
            provider: "local-ollama" as const,
            modelName: name,
          }))
      : [];
    return { ok: true, models };
  } catch (err: any) {
    return { ok: false, models: [], error: err?.message || "Ollama unreachable" };
  }
}

export async function testOllamaConnection(
  endpoint = "http://localhost:11434",
  modelName?: string
): Promise<{ ok: boolean; message: string; models?: string[] }> {
  try {
    const cleanUrl = endpoint.replace(/\/v1\/?$/, "").replace(/\/+$/, "");
    const res = await fetch(`${cleanUrl}/api/tags`, {
      method: "GET",
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const data = await res.json();
      const installedNames: string[] = Array.isArray(data?.models)
        ? data.models.map((m: any) => (typeof m?.name === "string" ? m.name.trim() : "")).filter(Boolean)
        : [];
      const target = (modelName || "").trim();
      const hasModel = target ? installedNames.some((name) => name === target || name.startsWith(target)) : false;
      return {
        ok: true,
        models: installedNames,
        message: target && hasModel
          ? `Ollama 정상 연결됨 (모델 "${target}" 확인됨)`
          : installedNames.length > 0
          ? `Ollama 정상 연결됨 (${installedNames.length}개 모델 감지됨)`
          : `Ollama 서버 응답 정상 (설치된 모델 없음)`,
      };
    }
    return { ok: false, message: `Ollama 서버 응답 코드: ${res.status}` };
  } catch (err: any) {
    return { ok: false, message: `로컬 엔드포인트 연결 실패: ${err?.message || "CORS 또는 오프라인 상태"}` };
  }
}


export async function fetchAiAutoLayout(slide: SlideData): Promise<any> {
  const res = await fetch("/api/ai-auto-layout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slide }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "AI Auto-Layout request failed");
  }
  const data = await res.json();
  return data.analysis;
}

export async function fetchAiThemeRecommendation(
  slide: SlideData,
  availableThemes: any[]
): Promise<any> {
  const res = await fetch("/api/ai-theme-recommend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slide, availableThemes }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "AI Theme Recommendation failed");
  }
  const data = await res.json();
  return data.analysis;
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

export interface AiRedesignResponse {
  layout: string;
  customBg: string;
  customAccentColor: string;
  customAccentSecondary: string;
  customBadgeBg: string;
  customBadgeText: string;
  variants?: RedesignVariant[];
  provider?: string;
}

export async function fetchAiRedesign(
  slide: SlideData,
  triedLayouts: string[],
  options?: {
    instructions?: string;
    variantCount?: number;
    constitution?: DesignConstitution;
  }
): Promise<AiRedesignResponse> {
  const activeConstitution = options?.constitution ?? loadDesignConstitution();
  const res = await fetch("/api/ai-redesign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      slide,
      triedLayouts,
      instructions: options?.instructions || "",
      variantCount: options?.variantCount ?? 3,
      constitution: activeConstitution,
    }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "AI Redesign failed");
  }
  return await res.json();
}

export interface GenerateImageParams {
  prompt: string;
  aspectRatio?: "16:9" | "4:3" | "1:1";
  style?: string;
  slideTitle?: string;
  category?: string;
  insertionMode?: "background" | "layout" | "overlay";
  themeColors?: {
    bgColor?: string;
    accentColor?: string;
    isDark?: boolean;
  };
  constitution?: DesignConstitution;
}

export interface GenerateImageResult {
  imageUrl: string;
  prompt: string;
  source: "ai-generated" | "ai-curated";
  title?: string;
  aspectRatio: string;
  insertionMode?: "background" | "layout" | "overlay";
}

export async function generateImageWithAi(
  params: GenerateImageParams
): Promise<GenerateImageResult> {
  const activeConstitution = params.constitution ?? loadDesignConstitution();
  const res = await fetch("/api/generate-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...params,
      constitution: activeConstitution,
    }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Image generation failed");
  }
  return await res.json();
}

export interface PolishElementParams {
  selectedText: string;
  fieldType: string;
  slideContext?: any;
  instructions?: string;
  tone?: string;
  modelConfig?: any;
  constitution?: DesignConstitution;
}

export async function polishElementWithAi(
  params: PolishElementParams
): Promise<string> {
  const activeConstitution = params.constitution ?? loadDesignConstitution();
  const res = await fetch("/api/ai-polish-element", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...params,
      constitution: activeConstitution,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to polish element");
  }

  const data = await res.json();
  return data.revisedText || params.selectedText;
}

export interface OverlayAssistParams {
  element: CanvasElement;
  slideContext?: any;
  instructions: string;
  tone?: string;
  modelConfig?: any;
  attachedImage?: AttachedImagePayload | null;
  constitution?: DesignConstitution;
}

export async function aiOverlayElementAssist(
  params: OverlayAssistParams
): Promise<{ updatedElement: Partial<CanvasElement>; summary?: string }> {
  const activeConstitution = params.constitution ?? loadDesignConstitution();
  const res = await fetch("/api/ai-overlay-assist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...params,
      constitution: activeConstitution,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to update selected canvas object");
  }

  return await res.json();
}

export async function generateSlidesWithAi(
  rawData: string,
  constitution?: DesignConstitution
): Promise<{ title: string; slides: SlideData[]; isFallback?: boolean }> {
  const activeConstitution = constitution ?? loadDesignConstitution();
  const res = await fetch("/api/generate-slides", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      rawData,
      constitution: activeConstitution,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to generate slides");
  }

  return await res.json();
}

export async function fetchRagAutoPilotDiff(
  currentSlides: SlideData[],
  sourceDocumentContent: string,
  documentTitle?: string,
  modelConfig?: any
): Promise<{
  suggestions: any[];
  sourceDocumentTitle?: string;
  metricsExtractedCount?: number;
  analyzedAt?: number;
  note?: string;
}> {
  const res = await fetch("/api/ai-rag-autopilot", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      currentSlides,
      sourceDocumentContent,
      documentTitle: documentTitle || "Reference Document",
      modelConfig,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `RAG Auto-Pilot request failed (${res.status})`);
  }

  return await res.json();
}

export interface ExtractConstitutionPayload {
  fileName: string;
  mimeType: string;
  fileText?: string;
  fileBase64?: string;
}

export async function extractConstitutionFromFile(
  payload: ExtractConstitutionPayload
): Promise<{ rulesText: string; fileName: string; note?: string }> {
  const res = await fetch("/api/extract-constitution", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Failed to extract constitution (${res.status})`);
  }

  return await res.json();
}

export interface GenerateChartParams {
  prompt: string;
  slideContext?: {
    title?: string;
    stats?: any[];
    bullets?: any[];
    customTable?: any;
  };
  modelConfig?: any;
  constitution?: DesignConstitution;
}

export interface GenerateChartResponse {
  chartData: import("../types").CanvasChartData;
  provider?: string;
}

export async function generateChartWithAi(
  params: GenerateChartParams
): Promise<GenerateChartResponse> {
  const activeConstitution = params.constitution ?? loadDesignConstitution();
  const res = await fetch("/api/ai-generate-chart", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...params,
      constitution: activeConstitution,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to generate chart");
  }

  return await res.json();
}

export interface InjectTemplateParams {
  currentSlide: SlideData;
  templateSlide: SlideData;
  templateName?: string;
  modelConfig?: any;
  constitution?: DesignConstitution;
}

export interface InjectTemplateResponse {
  slide: SlideData;
  summary?: string;
  provider?: string;
}

export async function injectTemplateWithAi(
  params: InjectTemplateParams
): Promise<InjectTemplateResponse> {
  const activeConstitution = params.constitution ?? loadDesignConstitution();
  const res = await fetch("/api/ai-inject-template", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...params,
      constitution: activeConstitution,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to inject template");
  }

  return await res.json();
}

export interface ExtractedStyleResult {
  styleNameKo: string;
  styleNameEn: string;
  surfaceMode: "light" | "dark";
  layout: string;
  customBg: string;
  customAccentColor: string;
  customAccentSecondary: string;
  customBadgeBg: string;
  customBadgeText: string;
  rationaleKo?: string;
  rationaleEn?: string;
}

export async function extractStyleFromImage(params: {
  imageData: string;
  mimeType?: string;
  instructions?: string;
  modelConfig?: any;
}): Promise<{ style: ExtractedStyleResult; provider?: string }> {
  const res = await fetch("/api/ai-extract-style", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to extract style from image");
  }

  return await res.json();
}

export interface DeckAuditIssue {
  id: string;
  slideIndex: number;
  slideTitle: string;
  severity: "high" | "medium" | "low";
  category: "density" | "clarity" | "contrast" | "notes" | "structure";
  titleKo: string;
  titleEn: string;
  descriptionKo: string;
  descriptionEn: string;
  fixLabelKo: string;
  fixLabelEn: string;
  fixType:
    | "trim-bullets"
    | "add-takeaway"
    | "fix-badge-contrast"
    | "generate-notes"
    | "normalize-accent"
    | "none";
  patch?: Partial<SlideData>;
}

export interface DeckAuditResponse {
  score: number;
  slideCount: number;
  summaryKo: string;
  summaryEn: string;
  issues: DeckAuditIssue[];
  provider?: string;
  analyzedAt?: number;
}

export async function auditDeckWithAi(params: {
  slides: SlideData[];
  modelConfig?: any;
  constitution?: DesignConstitution;
}): Promise<DeckAuditResponse> {
  const activeConstitution = params.constitution ?? loadDesignConstitution();
  const res = await fetch("/api/ai-deck-audit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...params,
      constitution: activeConstitution,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to audit deck");
  }
  return await res.json();
}

export interface GeneratedSpeakerNote {
  slideId: string;
  notesKo: string;
  notesId: string;
  durationSec: number;
}

export async function generateSpeakerNotesWithAi(params: {
  slides: SlideData[];
  tone?: string;
  modelConfig?: any;
  constitution?: DesignConstitution;
}): Promise<{ notes: GeneratedSpeakerNote[]; provider?: string }> {
  const activeConstitution = params.constitution ?? loadDesignConstitution();
  const res = await fetch("/api/ai-speaker-notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...params,
      constitution: activeConstitution,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to generate speaker notes");
  }
  return await res.json();
}



