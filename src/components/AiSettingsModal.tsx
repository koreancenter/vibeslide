import React, { useState, useEffect } from "react";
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
} from "lucide-react";
import { useModalContext } from "../context/ModalContext";
import { useSlideContext } from "../context/SlideContext";
import {
  loadAiModelConfig,
  saveAiModelConfig,
  DEFAULT_AI_CONFIG,
  TONE_PRESETS,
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
import { Input, Switch, TabBar, Textarea } from "./ui/FormControls";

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

  useEffect(() => {
    if (isOpen) {
      const current = loadAiModelConfig();
      setConfig(current);
      setLocalConstitution(slideCtx.constitution || DEFAULT_DESIGN_CONSTITUTION);
      setTestResult(null);
      setIsExtractingFile(false);
      setIsDraggingFile(false);

      void (async () => {
        const [gem, oll] = await Promise.all([
          fetchLiveGeminiModels(false, current.localEndpoint),
          fetchLiveOllamaModels(current.localEndpoint),
        ]);
        setDiscoveredGemini(gem.models);
        setDiscoveredOllama(oll.models.map((m) => m.modelName));
      })();
    }
  }, [isOpen, slideCtx.constitution]);

  if (!isOpen) return null;

  const handleProviderChange = (provider: AiProviderType) => {
    setConfig((prev) => ({
      ...prev,
      provider,
      modelName:
        provider === "local-ollama"
          ? discoveredOllama[0] || ""
          : provider === "gemini-cloud"
          ? discoveredGemini[0]?.modelName || ""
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
        isKo ? `"${file.name}"에서 스타일 규칙이 추출되었습니다.` : `Extracted style rules from "${file.name}".`
      );
    } catch (err: any) {
      slideCtx.triggerToast(
        err?.message || (isKo ? "파일 처리 중 오류가 발생했습니다." : "Failed to process reference file.")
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
      isKo ? "AI 엔진 및 디자인 헌법 설정이 저장되었습니다." : "AI engine and constitution settings saved."
    );
    modalCtx.closeModal("aiSettings");
  };

  const handleReset = () => {
    if (activeTab === "engine") {
      setConfig(DEFAULT_AI_CONFIG);
      saveAiModelConfig(DEFAULT_AI_CONFIG);
      slideCtx.triggerToast(isKo ? "AI 엔진 설정이 기본값으로 초기화되었습니다." : "AI engine reset to defaults.");
      setTestResult(null);
    } else {
      setLocalConstitution(DEFAULT_DESIGN_CONSTITUTION);
      slideCtx.triggerToast(isKo ? "디자인 헌법이 기본값으로 초기화되었습니다." : "Design constitution reset to defaults.");
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => modalCtx.closeModal("aiSettings")}
      size="xl"
      height="lg"
      ariaLabel={isKo ? "AI 엔진 및 디자인 헌법 설정" : "AI Engine & Design Constitution"}
    >
      <ModalHeader
        icon={SlidersHorizontal}
        title={isKo ? "AI 엔진 및 디자인 헌법 설정" : "AI Engine & Design Constitution"}
        helpText={
          isKo
            ? "제미나이 클라우드, 사내 로컬 Ollama 또는 오프라인 규칙 엔진을 선택하고, AI 생성 시 적용할 기본 어조와 디자인 헌법을 관리합니다."
            : "Choose Gemini Cloud, local Ollama, or offline rules, and configure default editorial tone and Design Constitution governance."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        onClose={() => modalCtx.closeModal("aiSettings")}
      />

      <TabBar
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { value: "engine", label: isKo ? "AI 엔진 및 모델" : "AI Engine & Model" },
          { value: "constitution", label: isKo ? "디자인 헌법" : "Design Constitution" },
        ]}
      />

      {/* Content Body */}
      <ModalBody className="space-y-6">
          {activeTab === "engine" ? (
            <div className="space-y-6 divide-y divide-[var(--border-hairline)]">
              {/* Provider Selection */}
              <div className="pb-5 space-y-3">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isKo ? "AI 실행 공급자" : "AI Provider"}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleProviderChange("gemini-cloud")}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      config.provider === "gemini-cloud"
                        ? "bg-[var(--accent-tint)] border-[var(--accent-solid)]/50 text-[var(--text-primary)]"
                        : "bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <Cloud className="w-4 h-4 text-[var(--accent-ink)]" />
                      {config.provider === "gemini-cloud" && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-ink)]" />
                      )}
                    </div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {isKo ? "제미나이 클라우드" : "Gemini Cloud"}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      {isKo ? "구글 클라우드 API" : "Google Cloud API"}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleProviderChange("local-ollama")}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      config.provider === "local-ollama"
                        ? "bg-[var(--accent-tint)] border-[var(--accent-solid)]/50 text-[var(--text-primary)]"
                        : "bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <Shield className="w-4 h-4 text-[var(--accent-ink)]" />
                      {config.provider === "local-ollama" && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-ink)]" />
                      )}
                    </div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {isKo ? "로컬 프라이빗" : "Local Private"}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      {isKo ? "사내 로컬 엔드포인트" : "Local Ollama Endpoint"}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleProviderChange("offline-rule")}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      config.provider === "offline-rule"
                        ? "bg-[var(--accent-tint)] border-[var(--accent-solid)]/50 text-[var(--text-primary)]"
                        : "bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <HardDrive className="w-4 h-4 text-[var(--accent-ink)]" />
                      {config.provider === "offline-rule" && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-ink)]" />
                      )}
                    </div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {isKo ? "오프라인 규칙" : "Offline Rules"}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      {isKo ? "내장 사전 및 규칙 기반" : "Built-in Dictionary"}
                    </div>
                  </button>
                </div>

                {/* Local Ollama Inline Config */}
                {config.provider === "local-ollama" && (
                  <div className="pt-4 space-y-3 animate-fadeIn">
                    <div>
                      <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                        {isKo ? "엔드포인트 주소" : "Endpoint URL"}
                      </label>
                      <Input
                        type="text"
                        mono
                        value={config.localEndpoint || "http://localhost:11434"}
                        onChange={(e) => setConfig({ ...config, localEndpoint: e.target.value })}
                        placeholder="http://localhost:11434"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                        {isKo ? "로컬 모델명" : "Model Name"}
                      </label>
                      {discoveredOllama.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {discoveredOllama.map((name) => (
                            <button
                              key={name}
                              type="button"
                              onClick={() => setConfig({ ...config, modelName: name })}
                              className={`px-2 py-1 rounded-md text-[11px] font-mono border transition cursor-pointer ${
                                config.modelName === name
                                  ? "bg-[var(--accent-tint)] border-[var(--accent-solid)]/50 text-[var(--accent-ink)]"
                                  : "bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                              }`}
                            >
                              {name}
                            </button>
                          ))}
                        </div>
                      )}
                      <Input
                        type="text"
                        mono
                        value={config.modelName || ""}
                        onChange={(e) => setConfig({ ...config, modelName: e.target.value })}
                        placeholder={isKo ? "설치된 Ollama 모델명 입력" : "Installed Ollama model name"}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={handleTestLocalConnection}
                        disabled={testingConnection}
                        icon={
                          testingConnection ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Cpu className="w-3.5 h-3.5 text-[var(--accent-ink)]" />
                          )
                        }
                      >
                        {isKo ? "연결 테스트" : "Test Connection"}
                      </Button>

                      {testResult && (
                        <div
                          className={`text-xs flex items-center gap-1.5 ${
                            testResult.ok ? "text-[var(--accent-ink)]" : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {testResult.ok ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <AlertCircle className="w-3.5 h-3.5" />
                          )}
                          <span>{testResult.message}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {config.provider === "gemini-cloud" && (
                  <div className="pt-3 space-y-2">
                    {discoveredGemini.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {discoveredGemini.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setConfig({ ...config, modelName: m.modelName })}
                            className={`px-2.5 py-1 rounded-md text-[11px] border transition cursor-pointer ${
                              config.modelName === m.modelName
                                ? "bg-[var(--accent-tint)] border-[var(--accent-solid)]/50 text-[var(--accent-ink)]"
                                : "bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {isKo
                          ? "서버에 연결된 실시간 Gemini 모델이 감지되면 이곳에 표시됩니다."
                          : "Live Gemini models appear here when configured on the server."}
                      </p>
                    )}
                  </div>
                )}

                {config.provider === "offline-rule" && (
                  <p className="text-[11px] text-[var(--text-muted)] pt-2">
                    {isKo
                      ? "외부 네트워크 호출 없이 내장 사전과 규칙 기반으로만 슬라이드를 편집합니다."
                      : "Edits slides locally using built-in rules without external network calls."}
                  </p>
                )}
              </div>

              {/* Default Tone Preference */}
              <div className="space-y-2.5 pt-2">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isKo ? "기본 어조 설정" : "Default Tone"}
                </label>
                <div className="divide-y divide-[var(--border-hairline)]">
                  {TONE_PRESETS.map((t) => (
                    <label
                      key={t.id}
                      className={`py-2.5 px-2.5 rounded-lg flex items-center justify-between cursor-pointer transition ${
                        config.tone === t.id
                          ? "bg-[var(--accent-tint)] text-[var(--text-primary)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <input
                          type="radio"
                          name="tone"
                          checked={config.tone === t.id}
                          onChange={() => setConfig({ ...config, tone: t.id })}
                          className="accent-[var(--accent-solid)]"
                        />
                        <div>
                          <span className="text-xs font-semibold text-[var(--text-primary)] mr-2">
                            {isKo ? t.labelKo : t.labelEn}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">{t.desc}</span>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5 animate-fadeIn">
              <div className="flex items-center justify-between pb-4 border-b border-[var(--border-hairline)]">
                <span className="text-xs font-medium text-[var(--text-primary)]">
                  {isKo ? "디자인 헌법 활성화" : "Enable Design Constitution"}
                </span>
                <Switch
                  checked={localConstitution.enabled}
                  onChange={(next) =>
                    setLocalConstitution((prev) => ({ ...prev, enabled: next }))
                  }
                  label={localConstitution.enabled ? (isKo ? "활성" : "On") : isKo ? "해제" : "Off"}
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
                  className={`rounded-xl border border-dashed px-4 py-3.5 transition cursor-pointer flex items-center justify-between gap-3 ${
                    isDraggingFile
                      ? "border-[var(--accent-solid)] bg-[var(--accent-tint)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent-solid)]"
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    {isExtractingFile ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-ink)] shrink-0" />
                    ) : (
                      <UploadCloud className="w-4 h-4 text-[var(--accent-ink)] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {isExtractingFile
                          ? isKo
                            ? "문서에서 스타일 규칙 추출 중..."
                            : "Extracting style rules..."
                          : isKo
                          ? "스타일 가이드 문서를 드롭하거나 클릭해 첨부"
                          : "Drop or click to attach a style guide document"}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {isKo ? ".txt, .md, .json, .pdf 지원" : "Supports .txt, .md, .json, .pdf"}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-[var(--accent-ink)] whitespace-nowrap shrink-0">
                    {isKo ? "파일 선택" : "Choose File"}
                  </span>
                </div>

                {localConstitution.attachedFileName && (
                  <div className="mt-2.5 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <div className="flex items-center space-x-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" />
                      <span className="truncate">{localConstitution.attachedFileName}</span>
                    </div>
                    <IconButton
                      type="button"
                      variant="danger"
                      size="xs"
                      onClick={() =>
                        setLocalConstitution((prev) => ({ ...prev, attachedFileName: undefined }))
                      }
                      aria-label={isKo ? "첨부 파일 제거" : "Remove file"}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </IconButton>
                  </div>
                )}
              </div>

              {/* Single Clean Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    {isKo ? "어조 및 스타일 지침" : "Tone & Style Guidelines"}
                  </label>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
                    {localConstitution.rulesText.length} {isKo ? "자" : "chars"}
                  </span>
                </div>
                <Textarea
                  rows={7}
                  value={localConstitution.rulesText}
                  onChange={(e) =>
                    setLocalConstitution((prev) => ({ ...prev, rulesText: e.target.value }))
                  }
                  placeholder={
                    isKo
                      ? "원하는 어조, 스타일 규칙, 금지 표현 등을 자유롭게 입력하세요..."
                      : "Enter desired tone, style rules, or forbidden phrases..."
                  }
                />
              </div>
            </div>
          )}
      </ModalBody>

      <ModalFooter
        left={
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={handleReset}
            icon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            {isKo ? "기본값 복원" : "Reset"}
          </Button>
        }
      >
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={() => modalCtx.closeModal("aiSettings")}
        >
          {isKo ? "취소" : "Cancel"}
        </Button>
        <Button type="button" variant="primary" size="lg" onClick={handleSave}>
          {isKo ? "저장 및 적용" : "Save & Apply"}
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
