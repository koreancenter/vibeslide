import React, { useState, useEffect, useMemo } from "react";
import {
  Cpu,
  Cloud,
  Shield,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  RefreshCw,
  SlidersHorizontal,
  UploadCloud,
  FileText,
  Loader2,
  Trash2,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Check,
} from "lucide-react";
import { useModalContext } from "../context/ModalContext";
import { useSlideContext } from "../context/SlideContext";
import {
  loadAiModelConfig,
  saveAiModelConfig,
  DEFAULT_AI_CONFIG,
} from "../utils/aiModelConfig";
import {
  testOllamaConnection,
  fetchLiveGeminiModels,
  fetchLiveOllamaModels,
  DiscoveredAiModel,
} from "../utils/api";
import { AiModelConfig, AiProviderType, DesignConstitution } from "../types";
import {
  DEFAULT_DESIGN_CONSTITUTION,
  processConstitutionReferenceFile,
} from "../utils/constitution";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button, IconButton } from "./ui/Button";
import { Input, Switch, Textarea } from "./ui/FormControls";

interface CuratedModelTier {
  tier: "fast" | "balanced" | "reasoning" | "recommended";
  badgeKo: string;
  badgeEn: string;
  model: DiscoveredAiModel;
}

function scoreModelStability(name: string): number {
  const lower = name.toLowerCase();
  let score = 0;
  if (!lower.includes("exp") && !lower.includes("experimental")) score += 20;
  if (!lower.includes("preview")) score += 10;
  if (!/-\d{3}$/.test(lower)) score += 8;
  if (lower.includes("latest")) score += 4;
  if (lower.includes("4") || lower.includes("3") || lower.includes("2.5")) score += 6;
  return score;
}

function selectCuratedGeminiModels(models: DiscoveredAiModel[]): CuratedModelTier[] {
  if (models.length === 0) return [];

  const sorted = [...models].sort(
    (a, b) => scoreModelStability(b.modelName) - scoreModelStability(a.modelName)
  );
  const used = new Set<string>();
  const curated: CuratedModelTier[] = [];

  const pickBest = (predicate: (name: string) => boolean) =>
    sorted.find((m) => !used.has(m.modelName) && predicate(m.modelName.toLowerCase()));

  // 1. Fast tier (Flash-Lite / 8B / Nano)
  const fast =
    pickBest((n) => n.includes("flash-lite") || n.includes("8b") || n.includes("nano")) ||
    pickBest((n) => n.includes("flash") && !n.includes("thinking"));
  if (fast) {
    used.add(fast.modelName);
    curated.push({
      tier: "fast",
      badgeKo: "빠른 응답 · Fast",
      badgeEn: "Fast",
      model: fast,
    });
  }

  // 2. Balanced tier (Hydrogen / Standard Flash)
  const balanced =
    pickBest((n) => n.includes("hydrogen")) ||
    pickBest((n) => n.includes("flash") && !n.includes("lite") && !n.includes("8b")) ||
    pickBest((n) => !n.includes("pro") && !n.includes("ultra"));
  if (balanced) {
    used.add(balanced.modelName);
    curated.push({
      tier: "balanced",
      badgeKo: "균형 · Balanced",
      badgeEn: "Balanced",
      model: balanced,
    });
  }

  // 3. Reasoning tier (Pro / Thinking / Ultra)
  const reasoning = pickBest(
    (n) => n.includes("pro") || n.includes("thinking") || n.includes("ultra")
  );
  if (reasoning) {
    used.add(reasoning.modelName);
    curated.push({
      tier: "reasoning",
      badgeKo: "심층 추론 · Reasoning",
      badgeEn: "Reasoning",
      model: reasoning,
    });
  }

  // Fill up to 3 curated entries if fewer than 3 tiers matched
  for (const m of sorted) {
    if (curated.length >= 3) break;
    if (used.has(m.modelName)) continue;
    used.add(m.modelName);
    curated.push({
      tier: "recommended",
      badgeKo: "추천 모델",
      badgeEn: "Recommended",
      model: m,
    });
  }

  return curated;
}

export const AiSettingsModal: React.FC = () => {
  const modalCtx = useModalContext();
  const slideCtx = useSlideContext();
  const isKo = slideCtx.language === "ko";

  const isOpen = modalCtx.isModalOpen("aiSettings");

  const [activeTab, setActiveTab] = useState<"engine" | "constitution">("engine");
  const [config, setConfig] = useState<AiModelConfig>(loadAiModelConfig());
  const [testingConnection, setTestingConnection] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const [localConstitution, setLocalConstitution] = useState<DesignConstitution>(
    slideCtx.constitution || DEFAULT_DESIGN_CONSTITUTION
  );
  const [isExtractingFile, setIsExtractingFile] = useState<boolean>(false);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const constitutionFileRef = React.useRef<HTMLInputElement>(null);

  const [discoveredGemini, setDiscoveredGemini] = useState<DiscoveredAiModel[]>([]);
  const [discoveredOllama, setDiscoveredOllama] = useState<string[]>([]);
  const [showAllGeminiModels, setShowAllGeminiModels] = useState<boolean>(false);
  const [showAllOllamaModels, setShowAllOllamaModels] = useState<boolean>(false);
  const [isRefreshingModels, setIsRefreshingModels] = useState<boolean>(false);

  const refreshModels = async (endpoint?: string, forceRefresh = false) => {
    setIsRefreshingModels(true);
    try {
      const [gem, oll] = await Promise.all([
        fetchLiveGeminiModels(forceRefresh, endpoint),
        fetchLiveOllamaModels(endpoint),
      ]);
      setDiscoveredGemini(gem.models);
      setDiscoveredOllama(oll.models.map((m) => m.modelName));
    } finally {
      setIsRefreshingModels(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const current = loadAiModelConfig();
      setConfig(current);
      setLocalConstitution(slideCtx.constitution || DEFAULT_DESIGN_CONSTITUTION);
      setTestResult(null);
      setIsExtractingFile(false);
      setIsDraggingFile(false);
      setShowAllGeminiModels(false);
      setShowAllOllamaModels(false);
      void refreshModels(current.localEndpoint, false);
    }
  }, [isOpen, slideCtx.constitution]);

  const curatedGeminiModels = useMemo(
    () => selectCuratedGeminiModels(discoveredGemini),
    [discoveredGemini]
  );

  if (!isOpen) return null;

  const handleProviderChange = (provider: AiProviderType) => {
    setConfig((prev) => ({
      ...prev,
      provider,
      modelName:
        provider === "local-ollama"
          ? discoveredOllama[0] || ""
          : provider === "gemini-cloud"
          ? curatedGeminiModels[0]?.model.modelName || discoveredGemini[0]?.modelName || ""
          : "offline-rule",
    }));
    setTestResult(null);
  };

  const handleTestLocalConnection = async () => {
    setTestingConnection(true);
    setTestResult(null);
    try {
      const result = await testOllamaConnection(
        config.localEndpoint || "http://localhost:11434",
        config.modelName || undefined
      );
      setTestResult(result);
      if (result.models) {
        setDiscoveredOllama(result.models);
        if (result.models.length > 0 && !config.modelName) {
          setConfig((prev) => ({ ...prev, modelName: result.models![0] }));
        }
      }
    } catch (err: any) {
      setTestResult({
        ok: false,
        message: isKo
          ? `연결 테스트 오류: ${err?.message || "네트워크 오류"}`
          : `Connection error: ${err?.message || "Network error"}`,
      });
    } finally {
      setTestingConnection(false);
    }
  };

  const handleConstitutionFile = async (file: File) => {
    setIsExtractingFile(true);
    try {
      const result = await processConstitutionReferenceFile(file);
      setLocalConstitution((prev) => ({
        ...prev,
        rulesText: result.rulesText || prev.rulesText,
        attachedFileName: result.fileName || file.name,
      }));
      slideCtx.triggerToast(
        isKo
          ? `"${file.name}"에서 스타일 규칙이 추출되었습니다.`
          : `Extracted style rules from "${file.name}".`
      );
    } catch (err: any) {
      slideCtx.triggerToast(
        err?.message ||
          (isKo ? "파일 처리 중 오류가 발생했습니다." : "Failed to process reference file.")
      );
    } finally {
      setIsExtractingFile(false);
      if (constitutionFileRef.current) constitutionFileRef.current.value = "";
    }
  };

  const handleSave = () => {
    saveAiModelConfig(config);
    slideCtx.updateConstitution({
      enabled: localConstitution.enabled,
      rulesText: localConstitution.rulesText.trim(),
      attachedFileName: localConstitution.attachedFileName,
    });
    slideCtx.triggerToast(
      isKo
        ? "AI 엔진 및 디자인 헌법 설정이 저장되었습니다."
        : "AI engine and constitution settings saved."
    );
    modalCtx.closeModal("aiSettings");
  };

  const handleReset = () => {
    if (activeTab === "engine") {
      setConfig(DEFAULT_AI_CONFIG);
      saveAiModelConfig(DEFAULT_AI_CONFIG);
      slideCtx.triggerToast(
        isKo ? "AI 엔진 설정이 기본값으로 초기화되었습니다." : "AI engine reset to defaults."
      );
      setTestResult(null);
    } else {
      setLocalConstitution(DEFAULT_DESIGN_CONSTITUTION);
      slideCtx.triggerToast(
        isKo
          ? "디자인 헌법이 기본값으로 초기화되었습니다."
          : "Design constitution reset to defaults."
      );
    }
  };

  const visibleOllamaChips = showAllOllamaModels
    ? discoveredOllama
    : discoveredOllama.slice(0, 6);

  const isSelectedCurated = curatedGeminiModels.some(
    (entry) => entry.model.modelName === config.modelName
  );

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => modalCtx.closeModal("aiSettings")}
      size="xl"
      height="lg"
      ariaLabel={isKo ? "AI 엔진 및 디자인 헌법 설정" : "AI Engine & Design Constitution"}
      dialogClassName="bg-white dark:bg-zinc-950 border-[#e5e7eb] dark:border-white/[0.1] text-[#18181b] dark:text-zinc-100"
    >
      <ModalHeader
        icon={SlidersHorizontal}
        title={isKo ? "AI 엔진 및 디자인 헌법 설정" : "AI Engine & Design Constitution"}
        helpText={
          isKo
            ? "제미나이 클라우드, 사내 로컬 Ollama 또는 오프라인 규칙 엔진을 선택하고, AI 생성 시 적용할 디자인 헌법 규칙을 관리합니다."
            : "Choose Gemini Cloud, local Ollama, or offline rules, and configure Design Constitution governance."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        onClose={() => modalCtx.closeModal("aiSettings")}
      />

      {/* Minimal Underline Tab Bar */}
      <div
        role="tablist"
        aria-label={isKo ? "설정 탭" : "Settings Tabs"}
        className="px-6 bg-white dark:bg-zinc-950 border-b border-[#e5e7eb] dark:border-white/[0.08] flex items-center gap-6 shrink-0"
      >
        <button
          id="ai-settings-tab-engine"
          type="button"
          role="tab"
          aria-selected={activeTab === "engine"}
          onClick={() => setActiveTab("engine")}
          className={`relative py-3 text-xs transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === "engine"
              ? "font-semibold text-[#18181b] dark:text-zinc-100"
              : "font-medium text-[#52525b] hover:text-[#18181b] dark:text-zinc-400 dark:hover:text-zinc-200"
          }`}
        >
          {isKo ? "AI 엔진 및 모델" : "AI Engine & Model"}
          {activeTab === "engine" && (
            <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#2563eb] dark:bg-blue-400 rounded-full" />
          )}
        </button>

        <button
          id="ai-settings-tab-constitution"
          type="button"
          role="tab"
          aria-selected={activeTab === "constitution"}
          onClick={() => setActiveTab("constitution")}
          className={`relative py-3 text-xs transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === "constitution"
              ? "font-semibold text-[#18181b] dark:text-zinc-100"
              : "font-medium text-[#52525b] hover:text-[#18181b] dark:text-zinc-400 dark:hover:text-zinc-200"
          }`}
        >
          <span>{isKo ? "디자인 헌법" : "Design Constitution"}</span>
          {localConstitution.enabled && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#f4f4f5] dark:bg-white/[0.08] text-[#52525b] dark:text-zinc-300">
              {isKo ? "활성" : "ON"}
            </span>
          )}
          {activeTab === "constitution" && (
            <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#2563eb] dark:bg-blue-400 rounded-full" />
          )}
        </button>
      </div>

      {/* Content Body */}
      <ModalBody className="bg-white dark:bg-zinc-950">
        {activeTab === "engine" ? (
          <div className="space-y-6">
            {/* 3-Column Provider Selector */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#18181b] dark:text-zinc-100">
                  {isKo ? "AI 실행 공급자" : "AI Provider"}
                </label>
                <span className="text-[11px] text-[#52525b] dark:text-zinc-400">
                  {isKo ? "슬라이드 생성 및 편집 백엔드 선택" : "Select backend for AI generation"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  id="ai-provider-gemini"
                  type="button"
                  onClick={() => handleProviderChange("gemini-cloud")}
                  className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    config.provider === "gemini-cloud"
                      ? "bg-[#f8fafc] dark:bg-blue-500/10 border-[#2563eb] dark:border-blue-500/60 ring-1 ring-[#2563eb]/15"
                      : "bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.09] hover:border-[#d4d4d8] hover:bg-[#fafafa] dark:hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Cloud
                      className={`w-4 h-4 ${
                        config.provider === "gemini-cloud"
                          ? "text-[#2563eb] dark:text-blue-400"
                          : "text-[#52525b] dark:text-zinc-400"
                      }`}
                      strokeWidth={1.5}
                    />
                    {config.provider === "gemini-cloud" && (
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-[#2563eb] dark:text-blue-400"
                        strokeWidth={1.75}
                      />
                    )}
                  </div>
                  <div className="text-xs font-semibold text-[#18181b] dark:text-zinc-100">
                    {isKo ? "제미나이 클라우드" : "Gemini Cloud"}
                  </div>
                  <div className="text-[11px] text-[#52525b] dark:text-zinc-400 mt-0.5">
                    {isKo ? "구글 클라우드 API" : "Google Cloud API"}
                  </div>
                </button>

                <button
                  id="ai-provider-ollama"
                  type="button"
                  onClick={() => handleProviderChange("local-ollama")}
                  className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    config.provider === "local-ollama"
                      ? "bg-[#f8fafc] dark:bg-blue-500/10 border-[#2563eb] dark:border-blue-500/60 ring-1 ring-[#2563eb]/15"
                      : "bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.09] hover:border-[#d4d4d8] hover:bg-[#fafafa] dark:hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Shield
                      className={`w-4 h-4 ${
                        config.provider === "local-ollama"
                          ? "text-[#2563eb] dark:text-blue-400"
                          : "text-[#52525b] dark:text-zinc-400"
                      }`}
                      strokeWidth={1.5}
                    />
                    {config.provider === "local-ollama" && (
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-[#2563eb] dark:text-blue-400"
                        strokeWidth={1.75}
                      />
                    )}
                  </div>
                  <div className="text-xs font-semibold text-[#18181b] dark:text-zinc-100">
                    {isKo ? "로컬 프라이빗" : "Local Private"}
                  </div>
                  <div className="text-[11px] text-[#52525b] dark:text-zinc-400 mt-0.5">
                    {isKo ? "사내 로컬 엔드포인트" : "Local Ollama Endpoint"}
                  </div>
                </button>

                <button
                  id="ai-provider-offline"
                  type="button"
                  onClick={() => handleProviderChange("offline-rule")}
                  className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    config.provider === "offline-rule"
                      ? "bg-[#f8fafc] dark:bg-blue-500/10 border-[#2563eb] dark:border-blue-500/60 ring-1 ring-[#2563eb]/15"
                      : "bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.09] hover:border-[#d4d4d8] hover:bg-[#fafafa] dark:hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <HardDrive
                      className={`w-4 h-4 ${
                        config.provider === "offline-rule"
                          ? "text-[#2563eb] dark:text-blue-400"
                          : "text-[#52525b] dark:text-zinc-400"
                      }`}
                      strokeWidth={1.5}
                    />
                    {config.provider === "offline-rule" && (
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-[#2563eb] dark:text-blue-400"
                        strokeWidth={1.75}
                      />
                    )}
                  </div>
                  <div className="text-xs font-semibold text-[#18181b] dark:text-zinc-100">
                    {isKo ? "오프라인 규칙" : "Offline Rules"}
                  </div>
                  <div className="text-[11px] text-[#52525b] dark:text-zinc-400 mt-0.5">
                    {isKo ? "내장 사전 및 규칙 기반" : "Built-in Dictionary"}
                  </div>
                </button>
              </div>
            </section>

            {/* Provider-Specific Configuration */}
            {config.provider === "gemini-cloud" && (
              <section className="rounded-lg border border-[#e5e7eb] dark:border-white/[0.09] bg-[#fafafa] dark:bg-zinc-900/50 p-4 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[#18181b] dark:text-zinc-100">
                      {isKo ? "권장 모델" : "Recommended Models"}
                    </h3>
                    <p className="text-[11px] text-[#52525b] dark:text-zinc-400 mt-0.5">
                      {isKo
                        ? "응답 속도와 추론 깊이에 맞춰 기본 모델을 선택하세요."
                        : "Select a primary model tier based on speed and reasoning needs."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void refreshModels(config.localEndpoint, true)}
                    disabled={isRefreshingModels}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[#52525b] hover:text-[#18181b] hover:bg-white border border-transparent hover:border-[#e5e7eb] dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-white/[0.06] dark:hover:border-white/[0.1] transition-colors cursor-pointer disabled:opacity-50"
                    aria-label={isKo ? "모델 목록 새로고침" : "Refresh models"}
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${isRefreshingModels ? "animate-spin" : ""}`}
                      strokeWidth={1.5}
                    />
                    <span>{isKo ? "새로고침" : "Refresh"}</span>
                  </button>
                </div>

                {curatedGeminiModels.length > 0 ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {curatedGeminiModels.map((entry) => {
                        const isSelected = config.modelName === entry.model.modelName;
                        return (
                          <button
                            key={entry.model.id}
                            type="button"
                            onClick={() =>
                              setConfig({ ...config, modelName: entry.model.modelName })
                            }
                            className={`p-3 rounded-lg border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
                              isSelected
                                ? "bg-white dark:bg-blue-500/10 border-[#2563eb] dark:border-blue-500/60 ring-1 ring-[#2563eb]/15"
                                : "bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.09] hover:border-[#d4d4d8] dark:hover:border-white/20"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[10px] font-medium ${
                                  isSelected
                                    ? "text-[#2563eb] dark:text-blue-400"
                                    : "text-[#52525b] dark:text-zinc-400"
                                }`}
                              >
                                {isKo ? entry.badgeKo : entry.badgeEn}
                              </span>
                              {isSelected && (
                                <Check
                                  className="w-3.5 h-3.5 text-[#2563eb] dark:text-blue-400 shrink-0"
                                  strokeWidth={2}
                                />
                              )}
                            </div>
                            <div className="text-xs font-semibold text-[#18181b] dark:text-zinc-100 truncate">
                              {entry.model.label}
                            </div>
                            <div className="text-[10px] font-mono text-[#71717a] dark:text-zinc-400 truncate">
                              {entry.model.modelName}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-[#52525b] dark:text-zinc-400">
                        {config.modelName ? (
                          isSelectedCurated ? (
                            isKo ? (
                              <>선택된 모델: <span className="font-mono text-[#18181b] dark:text-zinc-200">{config.modelName}</span></>
                            ) : (
                              <>Active: <span className="font-mono text-[#18181b] dark:text-zinc-200">{config.modelName}</span></>
                            )
                          ) : isKo ? (
                            <>사용자 지정 모델: <span className="font-mono text-[#18181b] dark:text-zinc-200">{config.modelName}</span></>
                          ) : (
                            <>Custom model: <span className="font-mono text-[#18181b] dark:text-zinc-200">{config.modelName}</span></>
                          )
                        ) : isKo ? (
                          "선택하지 않으면 서버 기본 모델을 자동 사용합니다."
                        ) : (
                          "Uses server default model when unset."
                        )}
                      </span>

                      {discoveredGemini.length > curatedGeminiModels.length && (
                        <button
                          id="ai-settings-toggle-all-models"
                          type="button"
                          onClick={() => setShowAllGeminiModels((prev) => !prev)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#52525b] hover:text-[#18181b] dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                        >
                          <span>
                            {showAllGeminiModels
                              ? isKo
                                ? "전체 목록 접기"
                                : "Hide all models"
                              : isKo
                              ? `전체 모델 보기 (${discoveredGemini.length})`
                              : `Show all models (${discoveredGemini.length})`}
                          </span>
                          {showAllGeminiModels ? (
                            <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                          )}
                        </button>
                      )}
                    </div>

                    {showAllGeminiModels && (
                      <div className="max-h-44 overflow-y-auto custom-scrollbar rounded-lg border border-[#e5e7eb] dark:border-white/[0.09] bg-white dark:bg-zinc-900 divide-y divide-[#e5e7eb] dark:divide-white/[0.07] animate-fadeIn">
                        {discoveredGemini.map((m) => {
                          const isSelected = config.modelName === m.modelName;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setConfig({ ...config, modelName: m.modelName })}
                              className={`w-full px-3 py-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-[#f8fafc] dark:bg-blue-500/10"
                                  : "hover:bg-[#fafafa] dark:hover:bg-white/[0.04]"
                              }`}
                            >
                              <div className="min-w-0 flex items-center gap-2">
                                <span
                                  className={`text-xs truncate ${
                                    isSelected
                                      ? "font-semibold text-[#18181b] dark:text-zinc-100"
                                      : "font-medium text-[#18181b] dark:text-zinc-200"
                                  }`}
                                >
                                  {m.label}
                                </span>
                                <span className="text-[11px] font-mono text-[#71717a] dark:text-zinc-400 truncate">
                                  {m.modelName}
                                </span>
                              </div>
                              {isSelected && (
                                <Check
                                  className="w-3.5 h-3.5 text-[#2563eb] dark:text-blue-400 shrink-0"
                                  strokeWidth={2}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="rounded-md border border-[#e5e7eb] dark:border-white/[0.09] bg-white dark:bg-zinc-900 px-3.5 py-3 text-[11px] text-[#52525b] dark:text-zinc-400">
                    {isKo
                      ? "서버에 연결된 실시간 Gemini 모델이 감지되면 이곳에 표시됩니다."
                      : "Live Gemini models appear here when configured on the server."}
                  </div>
                )}
              </section>
            )}

            {config.provider === "local-ollama" && (
              <section className="rounded-lg border border-[#e5e7eb] dark:border-white/[0.09] bg-[#fafafa] dark:bg-zinc-900/50 p-4 space-y-4 animate-fadeIn">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="ollama-endpoint-input"
                      className="block text-xs font-medium text-[#18181b] dark:text-zinc-200 mb-1.5"
                    >
                      {isKo ? "엔드포인트 주소" : "Endpoint URL"}
                    </label>
                    <Input
                      id="ollama-endpoint-input"
                      type="text"
                      mono
                      value={config.localEndpoint || "http://localhost:11434"}
                      onChange={(e) => setConfig({ ...config, localEndpoint: e.target.value })}
                      placeholder="http://localhost:11434"
                      className="bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.12] text-[#18181b] dark:text-zinc-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ollama-model-input"
                      className="block text-xs font-medium text-[#18181b] dark:text-zinc-200 mb-1.5"
                    >
                      {isKo ? "로컬 모델명" : "Model Name"}
                    </label>
                    <Input
                      id="ollama-model-input"
                      type="text"
                      mono
                      value={config.modelName || ""}
                      onChange={(e) => setConfig({ ...config, modelName: e.target.value })}
                      placeholder={isKo ? "설치된 Ollama 모델명 입력" : "Installed Ollama model name"}
                      className="bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.12] text-[#18181b] dark:text-zinc-100"
                    />
                  </div>
                </div>

                {discoveredOllama.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#52525b] dark:text-zinc-400">
                        {isKo ? "감지된 로컬 모델" : "Detected local models"}
                      </span>
                      {discoveredOllama.length > 6 && (
                        <button
                          type="button"
                          onClick={() => setShowAllOllamaModels((prev) => !prev)}
                          className="text-[11px] text-[#52525b] hover:text-[#18181b] dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
                        >
                          {showAllOllamaModels
                            ? isKo
                              ? "접기"
                              : "Show less"
                            : isKo
                            ? `전체 보기 (${discoveredOllama.length})`
                            : `Show all (${discoveredOllama.length})`}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {visibleOllamaChips.map((name) => {
                        const isSelected = config.modelName === name;
                        return (
                          <button
                            key={name}
                            type="button"
                            onClick={() => setConfig({ ...config, modelName: name })}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-mono border transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-white dark:bg-blue-500/10 border-[#2563eb] dark:border-blue-500/60 text-[#18181b] dark:text-zinc-100 font-medium"
                                : "bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.09] text-[#52525b] dark:text-zinc-400 hover:border-[#d4d4d8] hover:text-[#18181b]"
                            }`}
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#e5e7eb] dark:border-white/[0.08]">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleTestLocalConnection}
                    disabled={testingConnection}
                    className="h-8 px-3 bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.12] text-[#18181b] dark:text-zinc-100 hover:bg-[#f4f4f5]"
                    icon={
                      testingConnection ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#52525b]" />
                      ) : (
                        <Cpu className="w-3.5 h-3.5 text-[#52525b]" />
                      )
                    }
                  >
                    {isKo ? "연결 테스트" : "Test Connection"}
                  </Button>

                  {testResult && (
                    <div
                      className={`text-xs flex items-center gap-1.5 ${
                        testResult.ok
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {testResult.ok ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{testResult.message}</span>
                    </div>
                  )}
                </div>
              </section>
            )}

            {config.provider === "offline-rule" && (
              <section className="rounded-lg border border-[#e5e7eb] dark:border-white/[0.09] bg-[#fafafa] dark:bg-zinc-900/50 px-4 py-3.5 text-xs text-[#52525b] dark:text-zinc-400">
                {isKo
                  ? "외부 네트워크 호출 없이 내장 사전과 규칙 기반으로만 슬라이드를 편집합니다."
                  : "Edits slides locally using built-in rules without external network calls."}
              </section>
            )}

            {/* Consolidated Tone & Governance Link */}
            <section className="rounded-lg border border-[#e5e7eb] dark:border-white/[0.09] bg-[#fafafa] dark:bg-zinc-900/50 px-4 py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#18181b] dark:text-zinc-100">
                  {isKo ? "어조 및 스타일 가이드" : "Tone & Style Guidelines"}
                </div>
                <div className="text-[11px] text-[#52525b] dark:text-zinc-400 mt-0.5 truncate">
                  {isKo
                    ? "문체, 어조 및 브랜드 금지 표현은 디자인 헌법 탭에서 통합 관리합니다."
                    : "Editorial tone and brand rules are managed centrally in the Design Constitution tab."}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("constitution")}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2563eb] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isKo ? "디자인 헌법 설정" : "Configure"}</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </section>
          </div>
        ) : (
          <div className="space-y-5 animate-fadeIn">
            {/* Constitution Activation Header Row */}
            <div className="rounded-lg border border-[#e5e7eb] dark:border-white/[0.09] bg-[#fafafa] dark:bg-zinc-900/50 px-4 py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#18181b] dark:text-zinc-100">
                  {isKo ? "디자인 헌법 활성화" : "Enable Design Constitution"}
                </div>
                <div className="text-[11px] text-[#52525b] dark:text-zinc-400 mt-0.5">
                  {isKo
                    ? "활성화하면 모든 AI 생성·번역·개선 작업에 아래 지침이 우선 적용됩니다."
                    : "When active, these guidelines govern all AI slide generation, translation, and edits."}
                </div>
              </div>
              <Switch
                checked={localConstitution.enabled}
                onChange={(next) =>
                  setLocalConstitution((prev) => ({ ...prev, enabled: next }))
                }
                label={
                  localConstitution.enabled
                    ? isKo
                      ? "활성"
                      : "On"
                    : isKo
                    ? "해제"
                    : "Off"
                }
              />
            </div>

            {/* Reference File Dropzone */}
            <div>
              <input
                ref={constitutionFileRef}
                type="file"
                accept=".txt,.md,.json,.pdf,text/plain,text/markdown,application/json,application/pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleConstitutionFile(f);
                }}
                className="hidden"
              />
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isDraggingFile) setIsDraggingFile(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingFile(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingFile(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleConstitutionFile(f);
                }}
                onClick={() => !isExtractingFile && constitutionFileRef.current?.click()}
                className={`rounded-lg border border-dashed px-4 py-4 transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                  isDraggingFile
                    ? "border-[#2563eb] bg-[#eff6ff]/70 dark:bg-blue-500/10"
                    : "border-[#d4d4d8] dark:border-white/15 bg-white dark:bg-zinc-900/40 hover:bg-[#fafafa] hover:border-[#a1a1aa] dark:hover:bg-white/[0.04] dark:hover:border-white/25"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-md bg-[#f4f4f5] dark:bg-white/[0.06] border border-[#e5e7eb] dark:border-white/[0.08] flex items-center justify-center shrink-0">
                    {isExtractingFile ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#2563eb] dark:text-blue-400" />
                    ) : (
                      <UploadCloud
                        className="w-4 h-4 text-[#52525b] dark:text-zinc-300"
                        strokeWidth={1.5}
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#18181b] dark:text-zinc-100 truncate">
                      {isExtractingFile
                        ? isKo
                          ? "문서에서 스타일 규칙 추출 중..."
                          : "Extracting style rules..."
                        : isKo
                        ? "스타일 가이드 문서를 드롭하거나 클릭해 첨부"
                        : "Drop or click to attach a style guide document"}
                    </div>
                    <div className="text-[11px] text-[#52525b] dark:text-zinc-400 mt-0.5">
                      {isKo ? ".txt, .md, .json, .pdf 지원" : "Supports .txt, .md, .json, .pdf"}
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-md border border-[#e5e7eb] dark:border-white/[0.1] bg-white dark:bg-zinc-900 text-[11px] font-medium text-[#18181b] dark:text-zinc-200 whitespace-nowrap shrink-0">
                  {isKo ? "파일 선택" : "Choose File"}
                </span>
              </div>

              {localConstitution.attachedFileName && (
                <div className="mt-2.5 px-3 py-2 rounded-md border border-[#e5e7eb] dark:border-white/[0.09] bg-[#f9fafb] dark:bg-white/[0.04] flex items-center justify-between text-xs text-[#52525b] dark:text-zinc-300">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText
                      className="w-3.5 h-3.5 text-[#52525b] dark:text-zinc-400 shrink-0"
                      strokeWidth={1.5}
                    />
                    <span className="truncate font-medium text-[#18181b] dark:text-zinc-100">
                      {localConstitution.attachedFileName}
                    </span>
                  </div>
                  <IconButton
                    type="button"
                    variant="danger"
                    size="xs"
                    onClick={() =>
                      setLocalConstitution((prev) => ({
                        ...prev,
                        attachedFileName: undefined,
                      }))
                    }
                    aria-label={isKo ? "첨부 파일 제거" : "Remove file"}
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </IconButton>
                </div>
              )}
            </div>

            {/* Tone & Style Guidelines Textarea */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="ai-settings-constitution-textarea"
                  className="text-xs font-semibold text-[#18181b] dark:text-zinc-100"
                >
                  {isKo ? "어조 및 스타일 지침" : "Tone & Style Guidelines"}
                </label>
                <span className="text-[11px] text-[#52525b] dark:text-zinc-400 font-mono tabular-nums">
                  {localConstitution.rulesText.length} {isKo ? "자" : "chars"}
                </span>
              </div>
              <Textarea
                id="ai-settings-constitution-textarea"
                rows={7}
                value={localConstitution.rulesText}
                onChange={(e) =>
                  setLocalConstitution((prev) => ({
                    ...prev,
                    rulesText: e.target.value,
                  }))
                }
                placeholder={
                  isKo
                    ? "원하는 어조, 스타일 규칙, 금지 표현 등을 자유롭게 입력하세요..."
                    : "Enter desired tone, style rules, or forbidden phrases..."
                }
                className="bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.12] text-[#18181b] dark:text-zinc-100 placeholder:text-[#71717a] px-3.5 py-3"
              />
            </div>
          </div>
        )}
      </ModalBody>

      <ModalFooter
        className="px-6 py-3.5 bg-[#fafafa] dark:bg-zinc-900/80 border-t border-[#e5e7eb] dark:border-white/[0.08]"
        left={
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={handleReset}
            className="h-8 px-3 py-0 text-xs font-medium text-[#52525b] hover:text-[#18181b] hover:bg-neutral-200/60 dark:text-zinc-400 dark:hover:text-zinc-100"
            icon={<RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />}
          >
            {isKo ? "기본값 복원" : "Reset"}
          </Button>
        }
      >
        <Button
          type="button"
          variant="ghost"
          size="md"
          onClick={() => modalCtx.closeModal("aiSettings")}
          className="h-8 px-3.5 py-0 text-xs font-medium text-[#52525b] hover:text-[#18181b] hover:bg-neutral-200/60 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          {isKo ? "취소" : "Cancel"}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={handleSave}
          className="h-8 px-4 py-0 text-xs font-medium"
        >
          {isKo ? "저장 및 적용" : "Save & Apply"}
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
