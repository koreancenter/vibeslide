import React, { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  FilePlus2,
  FolderOpen,
  LayoutTemplate,
  FileUp,
  LogIn,
  UserPlus,
  Sun,
  Moon,
  History,
  AlertCircle,
} from "lucide-react";
import { useAuthContext } from "../context/AuthContext";
import { useModalContext } from "../context/ModalContext";
import { useSlideContext } from "../context/SlideContext";
import { LegalDocKey } from "../data/legalPolicies";
import { SlideData } from "../types";
import { useUiTheme } from "../utils/uiTheme";
import { Z_LAYERS } from "../utils/zLayers";
import { SegmentedControl } from "./ui/FormControls";
import { Button, IconButton } from "./ui/Button";

interface WelcomeScreenProps {
  onEnterGuestMode: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onEnterGuestMode }) => {
  const auth = useAuthContext();
  const modalCtx = useModalContext();
  const {
    slides,
    language,
    setLanguagePreference,
    setLanguage,
    setSlidesWithHistory,
    handleImportJson,
    handleResetDeck,
    triggerToast,
  } = useSlideContext();
  const { resolved: resolvedTheme, toggleUiTheme } = useUiTheme();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const isKo = language === "ko";

  const hasSavedLocalDeck = useMemo(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = localStorage.getItem("kind_2026_slides");
      if (!saved) return false;
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length > 0;
    } catch {
      return false;
    }
  }, []);

  const handleOpenLogin = () => {
    auth.clearAuthError();
    auth.setAuthModalMode("login");
    modalCtx.openModal("auth");
  };

  const handleOpenRegister = () => {
    auth.clearAuthError();
    auth.setAuthModalMode("register");
    modalCtx.openModal("auth");
  };

  const handleOpenLegal = (docKey: LegalDocKey) => {
    modalCtx.openLegalDoc(docKey);
  };

  const handleSwitchLanguage = (target: "ko" | "en") => {
    setLanguagePreference(target);
    setLanguage(target);
  };

  const handleStartNewDeck = () => {
    setImportError(null);
    const blankSlide: SlideData = {
      id: `slide_${Date.now()}`,
      slideNumber: 1,
      layout: "cover",
      categoryKo: "프레젠테이션",
      categoryId: "Presentation",
      tagKo: "새 문서",
      tagId: "New Deck",
      titleKo: "프레젠테이션 제목",
      titleId: "Presentation Title",
      subtitleKo: "핵심 주제와 발표 개요를 입력하세요.",
      subtitleId: "Add a subtitle or presentation overview.",
      bullets: [
        {
          id: `b1_${Date.now()}`,
          titleKo: "핵심 포인트 1",
          titleId: "Key Point 1",
          descKo: "주요 내용을 간결하게 정리하세요.",
          descId: "Summarize your primary point concisely.",
        },
        {
          id: `b2_${Date.now()}`,
          titleKo: "핵심 포인트 2",
          titleId: "Key Point 2",
          descKo: "세부 근거와 실행 계획을 입력하세요.",
          descId: "Outline supporting context and next steps.",
        },
      ],
      notesKo: "",
      notesId: "",
    };

    setSlidesWithHistory(
      [blankSlide],
      isKo ? "새 빈 덱 시작" : "Start New Deck",
      0,
      true
    );
    triggerToast(isKo ? "새 프레젠테이션을 시작합니다." : "Started a new presentation.");
    onEnterGuestMode();
  };

  const handleTriggerOpenFile = () => {
    setImportError(null);
    fileInputRef.current?.click();
  };

  const handleJsonFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ""));
        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error(
            isKo
              ? "유효한 슬라이드 배열(.json)이 아닙니다."
              : "Invalid deck file. Expected a non-empty JSON slide array."
          );
        }
        handleImportJson(parsed as SlideData[]);
        setImportError(null);
        onEnterGuestMode();
      } catch (err: any) {
        setImportError(
          err?.message ||
            (isKo
              ? "JSON 파일을 읽을 수 없습니다. 파일 형식을 확인해 주세요."
              : "Unable to parse JSON deck file.")
        );
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleLoadSampleDeck = () => {
    setImportError(null);
    handleResetDeck();
    onEnterGuestMode();
  };

  const handleStartWithAiImport = () => {
    setImportError(null);
    onEnterGuestMode();
    setTimeout(() => {
      modalCtx.openModal("aiImport");
    }, 60);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans flex flex-col justify-between selection:bg-[var(--accent-tint)] selection:text-[var(--text-primary)]">
      {/* Slim Flat Top Bar */}
      <header
        className={`sticky top-0 ${Z_LAYERS.floatingWindow} bg-[var(--bg-surface)] border-b border-[var(--border-hairline)]`}
      >
        <div className="max-w-[1040px] mx-auto px-6 h-12 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              {isKo ? "AI 슬라이드 빌더" : "AI Slide Builder"}
            </span>
            <span className="hidden sm:inline text-[11px] font-mono text-[var(--text-muted)]">
              16:9
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SegmentedControl
              size="xs"
              value={language === "en" ? "en" : "ko"}
              onChange={(val) => handleSwitchLanguage(val)}
              options={[
                { value: "ko", label: "한국어" },
                { value: "en", label: "English" },
              ]}
            />

            <IconButton
              type="button"
              id="welcome-ui-theme-toggle"
              size="sm"
              onClick={toggleUiTheme}
              title={
                resolvedTheme === "dark"
                  ? isKo
                    ? "라이트 모드로 전환"
                    : "Switch to Light Mode"
                  : isKo
                  ? "다크 모드로 전환"
                  : "Switch to Dark Mode"
              }
              aria-label={isKo ? "화면 테마 전환" : "Toggle color theme"}
            >
              {resolvedTheme === "dark" ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </IconButton>

            {!auth.isAuthenticated && (
              <div className="hidden sm:flex items-center gap-1.5 pl-1">
                <Button
                  type="button"
                  id="welcome-btn-login"
                  variant="ghost"
                  size="sm"
                  onClick={handleOpenLogin}
                >
                  {isKo ? "로그인" : "Sign In"}
                </Button>
                <Button
                  type="button"
                  id="welcome-btn-register"
                  variant="subtle"
                  size="sm"
                  onClick={handleOpenRegister}
                >
                  {isKo ? "계정 만들기" : "Create Account"}
                </Button>
              </div>
            )}

            <Button
              type="button"
              id="welcome-header-guest-btn"
              variant="primary"
              size="sm"
              onClick={onEnterGuestMode}
            >
              {isKo ? "에디터 열기" : "Open Editor"}
            </Button>
          </div>
        </div>
      </header>

      {/* Centered Airy Launcher */}
      <main className="flex-1 flex items-center justify-center px-6 py-12 sm:py-16">
        <div className="w-full max-w-[760px] space-y-8">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleJsonFileSelected}
            className="hidden"
          />

          {/* Typographic Title Block */}
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-[var(--text-muted)]">
              {isKo ? "프레젠테이션 워크스페이스" : "Presentation Workspace"}
            </div>
            <h1 className="font-sans text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)] leading-tight">
              {isKo
                ? "새 덱을 시작하거나 기존 작업을 불러오세요"
                : "Start a new deck or open existing work"}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-[58ch] leading-relaxed">
              {isKo
                ? "16:9 구조화 레이아웃, 자유형 캔버스, 다국어 번역 및 PPTX·PDF 내보내기를 즉시 사용할 수 있습니다."
                : "Compose with 16:9 structured layouts, free-form objects, multilingual translation, and PPTX/PDF export."}
            </p>
          </div>

          {/* Resume Existing Browser Deck Banner (shown only if local saved work exists) */}
          {hasSavedLocalDeck && (
            <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              <div className="flex items-center gap-3 min-w-0">
                <History className="w-4 h-4 text-[var(--text-secondary)] shrink-0" strokeWidth={1.5} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {isKo
                      ? `브라우저에 저장된 작업 이어하기 (${slides.length}장)`
                      : `Resume saved browser deck (${slides.length} slides)`}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate">
                    {(isKo ? slides[0]?.titleKo : slides[0]?.titleId) ||
                      slides[0]?.titleKo ||
                      slides[0]?.titleId ||
                      (isKo ? "제목 없는 프레젠테이션" : "Untitled Presentation")}
                  </div>
                </div>
              </div>
              <Button
                type="button"
                variant="subtle"
                size="sm"
                onClick={onEnterGuestMode}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span>{isKo ? "이어서 편집" : "Continue"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Button>
            </div>
          )}

          {importError && (
            <div
              role="alert"
              className="px-4 py-2.5 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300 text-xs flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{importError}</span>
            </div>
          )}

          {/* Primary 3-Action Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              id="welcome-btn-new-deck"
              onClick={handleStartNewDeck}
              className="group text-left p-5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors cursor-pointer flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <div className="w-8 h-8 rounded-md bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-hairline)] flex items-center justify-center">
                  <FilePlus2 className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {isKo ? "새 덱 시작하기" : "New Blank Deck"}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "깨끗한 16:9 표지 슬라이드 1장으로 바로 시작합니다."
                      : "Start clean with a fresh single 16:9 cover slide."}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                <span>{isKo ? "새로 만들기" : "Create"}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
              </span>
            </button>

            <button
              type="button"
              id="welcome-btn-open-file"
              onClick={handleTriggerOpenFile}
              className="group text-left p-5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors cursor-pointer flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <div className="w-8 h-8 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-hairline)] flex items-center justify-center">
                  <FolderOpen className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {isKo ? "기존 파일 열기" : "Open Existing File"}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "내보낸 슬라이드 JSON 파일을 불러와 작업을 이어갑니다."
                      : "Load a saved .json slide deck file from your computer."}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                <span>{isKo ? "JSON 불러오기" : "Browse .json"}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
              </span>
            </button>

            <button
              type="button"
              id="welcome-btn-guest"
              onClick={handleLoadSampleDeck}
              className="group text-left p-5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors cursor-pointer flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <div className="w-8 h-8 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-hairline)] flex items-center justify-center">
                  <LayoutTemplate className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {isKo ? "샘플 덱 불러오기" : "Load Sample Deck"}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "차트·표·다국어 레이아웃이 구성된 마스터 샘플을 열어봅니다."
                      : "Explore a prebuilt deck with charts, tables, and layouts."}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                <span>{isKo ? "샘플 열기" : "Open Sample"}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
              </span>
            </button>
          </div>

          {/* Quiet Secondary Row */}
          <div className="pt-5 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="subtle"
                size="sm"
                onClick={handleStartWithAiImport}
                icon={<FileUp className="w-3.5 h-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />}
              >
                {isKo ? "문서로 슬라이드 자동 생성" : "Generate from Document"}
              </Button>
            </div>

            {!auth.isAuthenticated ? (
              <div className="flex sm:hidden items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleOpenLogin}
                  icon={<LogIn className="w-3.5 h-3.5" />}
                >
                  {isKo ? "로그인" : "Sign In"}
                </Button>
                <Button
                  type="button"
                  variant="subtle"
                  size="sm"
                  onClick={handleOpenRegister}
                  icon={<UserPlus className="w-3.5 h-3.5" />}
                >
                  {isKo ? "계정 만들기" : "Create Account"}
                </Button>
              </div>
            ) : (
              <span className="text-xs text-[var(--text-muted)]">
                {isKo
                  ? `${auth.user?.displayName || auth.user?.username}님으로 로그인됨`
                  : `Signed in as ${auth.user?.displayName || auth.user?.username}`}
              </span>
            )}
          </div>
        </div>
      </main>

      {/* Quiet Legal & Open Source Footer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-5">
        <div className="max-w-[1040px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p className="text-xs text-[var(--text-muted)]">
            {isKo
              ? "AI 슬라이드 빌더 · Copyright © 2026 Contributors · MIT License"
              : "AI Slide Builder · Copyright © 2026 Contributors · MIT License"}
          </p>

          <nav
            aria-label={isKo ? "법적 고지 및 라이선스" : "Legal and License Links"}
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-muted)]"
          >
            <button
              type="button"
              id="footer-link-privacy"
              onClick={() => handleOpenLegal("privacy")}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isKo ? "개인정보처리방침" : "Privacy"}
            </button>
            <button
              type="button"
              id="footer-link-terms"
              onClick={() => handleOpenLegal("terms")}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isKo ? "이용약관" : "Terms"}
            </button>
            <button
              type="button"
              id="footer-link-cookies"
              onClick={() => handleOpenLegal("cookies")}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isKo ? "쿠키 정책" : "Cookies"}
            </button>
            <button
              type="button"
              id="footer-link-disclaimer"
              onClick={() => handleOpenLegal("disclaimer")}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isKo ? "면책 사항" : "Disclaimer"}
            </button>
            <button
              type="button"
              id="footer-link-licenses"
              onClick={() => handleOpenLegal("licenses")}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isKo ? "오픈소스 라이선스" : "Licenses"}
            </button>
          </nav>
        </div>
      </footer>
    </div>
  );
};
