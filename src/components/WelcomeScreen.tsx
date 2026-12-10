import React, { useState } from "react";
import {
  ArrowRight,
  LogIn,
  UserPlus,
  Compass,
  Layers,
  Sparkles,
  Languages,
  Share2,
  Shield,
  MonitorPlay,
  Sun,
  Moon,
} from "lucide-react";
import { useAuthContext } from "../context/AuthContext";
import { useModalContext } from "../context/ModalContext";
import { useSlideContext } from "../context/SlideContext";
import { LegalDocKey } from "../data/legalPolicies";
import { useUiTheme } from "../utils/uiTheme";
import { Z_LAYERS } from "../utils/zLayers";
import { SegmentedControl } from "./ui/FormControls";
import { IconButton } from "./ui/Button";

interface WelcomeScreenProps {
  onEnterGuestMode: () => void;
}

const HERO_IMAGE_PATH = "/src/assets/images/welcome_slide_studio_hero_1796831204957.jpg";
const CRAFT_IMAGE_PATH = "/src/assets/images/welcome_theme_craft_showcase_1796831203507.jpg";

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onEnterGuestMode }) => {
  const auth = useAuthContext();
  const modalCtx = useModalContext();
  const { language, setLanguagePreference, setLanguage } = useSlideContext();
  const { resolved: resolvedTheme, toggleUiTheme } = useUiTheme();

  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [craftImgFailed, setCraftImgFailed] = useState(false);

  const isKo = language === "ko";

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

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans overflow-y-auto selection:bg-[var(--accent-tint)] selection:text-[var(--text-primary)]">
      {/* Top Navigation Bar (Strict 3-Zone Editorial Broadsheet Header) */}
      <header className={`sticky top-0 ${Z_LAYERS.floatingWindow} bg-[var(--bg-canvas)]/90 backdrop-blur-md border-b border-[var(--border-hairline)]`}>
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Editorial Brand Wordmark */}
          <a
            href="#welcome-top"
            className="text-lg font-editorial font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
          >
            {isKo ? "AI 슬라이드 빌더" : "AI Slide Builder"}
          </a>

          {/* Zone 2: 4 Concise Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-muted)]">
            <a
              href="#features"
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              {isKo ? "핵심 기능" : "Capabilities"}
            </a>
            <a
              href="#ai-engine"
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              {isKo ? "AI · 번역" : "AI & Translation"}
            </a>
            <a
              href="#craft-export"
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              {isKo ? "브랜드 · 내보내기" : "Brand & Export"}
            </a>
            <a
              href="#entry-modes"
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              {isKo ? "시작 방식" : "Access Modes"}
            </a>
          </nav>

          {/* Zone 3: Theme Toggle + Single Primary Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <IconButton
              type="button"
              id="welcome-ui-theme-toggle"
              size="md"
              onClick={toggleUiTheme}
              title={
                resolvedTheme === "dark"
                  ? isKo ? "라이트 모드로 전환" : "Switch to Light Mode"
                  : isKo ? "다크 모드로 전환" : "Switch to Dark Mode"
              }
              aria-label={isKo ? "화면 테마 전환" : "Toggle color theme"}
            >
              {resolvedTheme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </IconButton>

            <button
              type="button"
              id="welcome-header-guest-btn"
              onClick={onEnterGuestMode}
              className="px-4 py-2 rounded-lg bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isKo ? "에디터 바로 열기" : "Open Editor"}
            </button>
          </div>
        </div>
      </header>

      <main id="welcome-top">
        {/* Hero Section */}
        <section className="max-w-[1200px] mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Hero Copy & 3 Entry Buttons */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div className="space-y-6">
                {/* Clean unboxed kicker metadata */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                  <span>{isKo ? "16:9 프레젠테이션 에디터" : "16:9 Presentation Studio"}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isKo ? "Gemini & 로컬 Ollama" : "Gemini & Local Ollama"}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isKo ? "PPTX · PDF · 웹 게시" : "PPTX · PDF · Web Export"}</span>
                </div>

                <h1
                  className="font-editorial font-semibold tracking-tight text-[var(--text-primary)] leading-[1.12]"
                  style={{
                    fontSize: "clamp(2.25rem, 3.6vw, 3.35rem)",
                    textWrap: "balance",
                  }}
                >
                  {isKo
                    ? "문서에서 발표까지, 한 캔버스에서 완성하는 슬라이드 스튜디오"
                    : "From structured brief to 16:9 presentation in one workspace"}
                </h1>

                <p className="text-[15px] sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-[60ch]">
                  {isKo
                    ? "마크다운과 구조화 레이아웃, 자유형 도형 캔버스, 다국어 일괄 번역, 사내 RAG 수치 검증, PowerPoint 내보내기를 별도 도구 전환 없이 한 화면에서 처리합니다."
                    : "Edit 18 structured layouts alongside a free-form canvas, run bilingual deck translations, verify source numbers with RAG diffing, and export directly to PowerPoint or PDF."}
                </p>
              </div>

              {/* Entry Buttons Block */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    id="welcome-btn-login"
                    onClick={handleOpenLogin}
                    className="px-5 py-3 rounded-lg bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-sm font-semibold text-white transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
                  >
                    <LogIn className="w-4 h-4 shrink-0" />
                    <span>{isKo ? "로그인" : "Sign In"}</span>
                  </button>

                  <button
                    type="button"
                    id="welcome-btn-register"
                    onClick={handleOpenRegister}
                    className="px-5 py-3 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--hover-surface)] border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)] transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
                  >
                    <UserPlus className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                    <span>{isKo ? "로컬 계정 만들기" : "Create Local Account"}</span>
                  </button>

                  <button
                    type="button"
                    id="welcome-btn-guest"
                    onClick={onEnterGuestMode}
                    className="px-5 py-3 rounded-lg bg-transparent hover:bg-[var(--hover-surface)] border border-[var(--border-strong)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
                  >
                    <Compass className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    <span>{isKo ? "게스트 모드" : "Guest Mode"}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    {isKo
                      ? "로컬 계정은 비밀번호 scrypt 암호화 및 개인 테마를 저장하며, 게스트 모드는 가입 없이 브라우저에 즉시 저장됩니다."
                      : "Local accounts hash passwords with scrypt and restore your theme; Guest Mode starts immediately in browser storage."}
                  </p>

                  <SegmentedControl
                    size="sm"
                    value={language === "en" ? "en" : "ko"}
                    onChange={(val) => handleSwitchLanguage(val)}
                    options={[
                      { value: "ko", label: "한국어" },
                      { value: "en", label: "English" },
                    ]}
                  />
                </div>
              </div>
            </div>

            {/* Hero Visual Showcase (16:9) */}
            <div className="lg:col-span-6 flex">
              <div className="relative w-full min-h-[280px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)]">
                {!heroImgFailed ? (
                  <img
                    src={HERO_IMAGE_PATH}
                    alt={
                      isKo
                        ? "16:9 프레젠테이션 차트와 레이아웃을 편집하는 AI 슬라이드 빌더 스튜디오 화면"
                        : "AI Slide Builder studio desk displaying a crisp 16:9 presentation slide with charts"
                    }
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-[var(--bg-subtle)] text-center">
                    <MonitorPlay className="w-10 h-10 text-[var(--accent-ink)] mb-3" />
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {isKo ? "16:9 인터랙티브 슬라이드 캔버스" : "16:9 Interactive Slide Canvas"}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-1 max-w-xs">
                      {isKo
                        ? "구조화 카드, 데이터 차트, 자유형 도형과 애니메이션 타임라인 지원"
                        : "Structured layouts, charts, free-form overlays, and build-in timeline"}
                    </p>
                  </div>
                )}

                {/* Measured Scrim & Caption */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 flex items-end justify-between gap-4">
                  <div>
                    <div className="text-xs text-white/80">
                      {isKo
                        ? "16:9 고정 비율 캔버스 · 실시간 미리보기 · 발표자 노트 동기화"
                        : "Fixed 16:9 Canvas · Live Preview · Presenter Channel"}
                    </div>
                    <div className="text-sm font-semibold text-white mt-1">
                      {isKo
                        ? "에디터와 발표 모드가 동일한 화면 비율로 렌더링됩니다"
                        : "What you compose in the editor renders identically on stage"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column Quantitative Capabilities Strip */}
          <div className="mt-10 pt-8 border-t border-[var(--border-hairline)] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="text-2xl font-editorial font-semibold text-[var(--text-primary)] tabular-nums tracking-tight">
                18
              </div>
              <div className="text-xs font-medium text-[var(--text-secondary)] mt-1">
                {isKo ? "구조화 슬라이드 레이아웃" : "Structured Slide Layouts"}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                {isKo ? "표 · 차트 · 프로세스 · 자유 캔버스" : "Tables · Charts · Process · Free-form"}
              </div>
            </div>

            <div>
              <div className="text-2xl font-editorial font-semibold text-[var(--text-primary)] tabular-nums tracking-tight">
                2
              </div>
              <div className="text-xs font-medium text-[var(--text-secondary)] mt-1">
                {isKo ? "선택형 AI 추론 엔진" : "Selectable AI Providers"}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                {isKo ? "Gemini Cloud 및 로컬 Ollama" : "Gemini Cloud & Local Ollama"}
              </div>
            </div>

            <div>
              <div className="text-2xl font-editorial font-semibold text-[var(--text-primary)] tabular-nums tracking-tight">
                4
              </div>
              <div className="text-xs font-medium text-[var(--text-secondary)] mt-1">
                {isKo ? "지원 다국어 및 일괄 번역" : "Languages & Batch Translate"}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                {isKo ? "한국어 · 영어 · 인도네시아어 · 일본어" : "Korean · English · Indonesian · Japanese"}
              </div>
            </div>

            <div>
              <div className="text-2xl font-editorial font-semibold text-[var(--text-primary)] tabular-nums tracking-tight">
                4
              </div>
              <div className="text-xs font-medium text-[var(--text-secondary)] mt-1">
                {isKo ? "즉시 내보내기 및 게시 포맷" : "Export & Publishing Formats"}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                {isKo ? "PPTX · 16:9 PDF · HTML 임베드 · JSON" : "PPTX · 16:9 PDF · Web Embed · JSON"}
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Bento Grid */}
        <section id="features" className="border-t border-[var(--border-hairline)] py-16 lg:py-20">
          <div className="max-w-[1200px] mx-auto px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-medium text-[var(--accent-ink)]">
                {isKo ? "핵심 아키텍처" : "Core Architecture"}
              </div>
              <h2
                className="text-2xl sm:text-3xl font-editorial font-semibold text-[var(--text-primary)] tracking-tight"
                style={{ textWrap: "balance" }}
              >
                {isKo
                  ? "슬라이드 작성부터 검토, 번역, 배포까지 끊김 없는 4단계 워크플로우"
                  : "Four integrated stages from authoring to governance and delivery"}
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* 01 - Wide */}
              <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-lg font-editorial font-semibold text-[var(--text-primary)]">
                      {isKo
                        ? "01. 구조화 레이아웃과 자유형 캔버스의 결합"
                        : "01. Structured Layouts Paired with a Free-Form Canvas"}
                    </h3>
                    <Layers className="w-5 h-5 text-[var(--text-muted)] shrink-0" />
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "표지, 2·3단 카드, 3단계 프로세스, 주요 지표, 막대·선·도넛·폭포수 차트, 비교표 등 18가지 레이아웃을 즉시 전환합니다. 마크다운 편집기와 실시간 동기화되며 도형, 직교·곡선 연결선, 벡터 아이콘, 요소별 등장 애니메이션 타임라인을 자유롭게 배치할 수 있습니다."
                      : "Switch across 18 layouts—cards, process flows, KPI grids, bar/line/donut/waterfall charts, and comparison tables—synced with Markdown editing plus free-form shapes, smart connectors, vector icons, and an element animation timeline."}
                  </p>
                </div>
                <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                  <span>{isKo ? "마크다운 양방향 동기화" : "Two-way Markdown Sync"}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isKo ? "실행 취소/다시 실행 타임라인" : "Full Undo/Redo History"}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isKo ? "발표자 전용 듀얼 창 (F5)" : "Dual-Window Presenter Mode"}</span>
                </div>
              </div>

              {/* 02 - Narrow */}
              <div
                id="ai-engine"
                className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-7 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-lg font-editorial font-semibold text-[var(--text-primary)]">
                      {isKo
                        ? "02. 이중 AI 엔진 & 사내 RAG 수치 검토"
                        : "02. Dual AI Engine & RAG Numeric Diffing"}
                    </h3>
                    <Sparkles className="w-5 h-5 text-[var(--accent-ink)] shrink-0" />
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "⌘K 통합 AI 프롬프트, 문서 업로드 자동 슬라이드 변환, 선택 텍스트 다듬기와 최적 레이아웃 추천을 지원합니다. 클라우드 Gemini API 또는 사내 로컬 Ollama 서버를 선택할 수 있으며, 참조 문서 변경 시 RAG Auto-Pilot이 수치 차이를 탐지해 원클릭 패치를 제안합니다."
                      : "Use the ⌘K Universal AI Prompt, document-to-deck import, inline text polishing, and layout recommendations via Gemini Cloud or local Ollama. When reference docs change, RAG Auto-Pilot flags numeric diffs for one-click patching."}
                  </p>
                </div>
                <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                  <span>{isKo ? "⌘K 통합 프롬프트" : "⌘K Prompt Bar"}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isKo ? "오프라인 폴백 분석" : "Offline Deterministic Fallback"}</span>
                </div>
              </div>

              {/* 03 - Narrow */}
              <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-lg font-editorial font-semibold text-[var(--text-primary)]">
                      {isKo
                        ? "03. 다국어 일괄 번역 & 시스템 언어 연동"
                        : "03. Batch Deck Translation & OS Language Sync"}
                    </h3>
                    <Languages className="w-5 h-5 text-[var(--text-muted)] shrink-0" />
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "한국어, 인도네시아어, 영어, 일본어 간 전체 슬라이드 덱 일괄 번역과 듀얼 언어 동시 표기를 지원합니다. 운영체제·브라우저 기본 언어를 자동 감지하여 UI 언어를 맞추거나 상단 메뉴에서 즉시 전환할 수 있습니다."
                      : "Translate entire decks across Korean, Indonesian, English, and Japanese—including dual-language slide views—while keeping UI language synced to your OS or manually switched anytime."}
                  </p>
                </div>
                <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                  <span>{isKo ? "한↔인니·영·일 번역" : "KO↔ID/EN/JA Translation"}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isKo ? "듀얼 언어 동시 표시" : "Dual-Language Canvas"}</span>
                </div>
              </div>

              {/* 04 - Wide */}
              <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-lg font-editorial font-semibold text-[var(--text-primary)]">
                      {isKo
                        ? "04. 실시간 WebSocket 협업, Drive 동기화 및 다중 내보내기"
                        : "04. Live WebSocket Collaboration, Drive Sync & Multi-Format Export"}
                    </h3>
                    <Share2 className="w-5 h-5 text-[var(--text-muted)] shrink-0" />
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "룸 ID 기반 실시간 다중 사용자 커서 공유와 슬라이드 동시 편집을 지원합니다. Google Drive 문서 변경 감지 동기화, 편집 가능한 PowerPoint(.pptx) 변환, 16:9 고해상도 PDF, 독립 실행형 HTML 웹 게시 및 iframe 임베드 링크 생성을 제공합니다."
                      : "Collaborate in real time with shared cursors over WebSockets, sync decks with Google Drive files, export editable PowerPoint (.pptx) and print-ready 16:9 PDFs, or publish standalone interactive HTML embeds."}
                  </p>
                </div>
                <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                  <span>{isKo ? "PowerPoint (.pptx) 변환" : "Editable PPTX Export"}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isKo ? "웹 게시 & 임베드 URL" : "Web Publish & Embed"}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isKo ? "Google Drive 자동 폴링" : "Google Drive Auto-Poll"}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Craft, Brand Governance & Themes Split Section */}
        <section id="craft-export" className="border-t border-[var(--border-hairline)] py-16 lg:py-20 bg-[var(--bg-subtle)]">
          <div className="max-w-[1200px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* 4:3 Showcase Image */}
            <div className="lg:col-span-5 flex">
              <div className="w-full min-h-[260px] rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)]">
                {!craftImgFailed ? (
                  <img
                    src={CRAFT_IMAGE_PATH}
                    alt={
                      isKo
                        ? "프레젠테이션 테마 컬러 스와치와 타이포그래피 견본"
                        : "Presentation theme color swatches and typography specimen flat-lay"
                    }
                    referrerPolicy="no-referrer"
                    onError={() => setCraftImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                    <Shield className="w-9 h-9 text-[var(--text-muted)] mb-3" />
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {isKo ? "브랜드 키트 & 디자인 거버넌스" : "Brand Kit & Design Governance"}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Editorial Details */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div className="space-y-2">
                <div className="text-xs font-medium text-[var(--accent-ink)]">
                  {isKo ? "디자인 시스템 & 거버넌스" : "Design System & Governance"}
                </div>
                <h2
                  className="text-2xl sm:text-3xl font-editorial font-semibold text-[var(--text-primary)] tracking-tight"
                  style={{ textWrap: "balance" }}
                >
                  {isKo
                    ? "한국의 사계 테마부터 기업 브랜드 키트와 디자인 사양서까지"
                    : "From Korean Four Seasons themes to corporate Brand Kits"}
                </h2>
              </div>

              <div className="divide-y divide-[var(--border-hairline)]">
                <div className="py-4 first:pt-0 space-y-1">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {isKo
                      ? "테마 라이브러리 (한국의 사계 · 모노크롬 흑백 · 비즈니스 다크)"
                      : "Curated Theme Library (Korean Four Seasons · Monochrome · Executive Dark)"}
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "실시간 호버 미리보기와 AI 디자인 테마 추천으로 덱 전체의 색상 대비와 타이포그래피를 즉시 통일합니다."
                      : "Preview themes live on hover or run AI theme recommendation to harmonize contrast and typography across all slides."}
                  </p>
                </div>

                <div className="py-4 space-y-1">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {isKo ? "기업 브랜드 키트 & 개인 템플릿 보관함" : "Brand Kit Manager & Personal Slide Templates"}
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "회사 로고 위치, 제목·본문 Google 폰트, 브랜드 컬러를 키트로 저장해 모든 슬라이드 워터마크에 일괄 적용하고 자주 쓰는 슬라이드를 개인 템플릿으로 재사용합니다."
                      : "Save logo placement, Google Fonts, and brand colors as reusable kits, and store custom slides in your personal template library."}
                  </p>
                </div>

                <div className="py-4 last:pb-0 space-y-1">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {isKo ? "엔터프라이즈 디자인 컨스티튜션" : "Enterprise Design Constitution"}
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "사내 문체, 글머리 개수, 금지 표현 및 디자인 규정을 추출·활성화하여 AI가 새 슬라이드를 생성할 때도 일관된 품질 기준을 유지합니다."
                      : "Extract and enforce organizational tone, bullet density, and style rules whenever AI generates or refines slides."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Entry Modes Comparison & Conversion Section */}
        <section id="entry-modes" className="border-t border-[var(--border-hairline)] py-16 lg:py-20">
          <div className="max-w-[1200px] mx-auto px-6 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <div className="text-xs font-medium text-[var(--accent-ink)]">
                  {isKo ? "워크스페이스 시작하기" : "Choose How You Enter"}
                </div>
                <h2 className="text-2xl sm:text-3xl font-editorial font-semibold text-[var(--text-primary)] tracking-tight">
                  {isKo
                    ? "환경에 맞는 세 가지 진입 방식을 선택하세요"
                    : "Three ways to enter the slide workspace"}
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)] max-w-sm leading-relaxed">
                {isKo
                  ? "게스트 모드로 시작한 뒤에도 상단 메뉴에서 언제든 로컬 계정을 만들거나 로그인할 수 있습니다."
                  : "Even if you start in Guest Mode, you can sign in or create a local account anytime from the top bar."}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Option 1: Login */}
              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <div className="text-xs font-mono text-[var(--accent-ink)] tabular-nums">01</div>
                  <h3 className="text-lg font-editorial font-semibold text-[var(--text-primary)]">
                    {isKo ? "기존 계정으로 로그인" : "Sign In to Local Account"}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "등록한 아이디 또는 이메일로 로그인하면 저장해 둔 표시 이름과 기본 디자인 테마를 즉시 불러옵니다. 인증 토큰은 메모리에서만 안전하게 유지됩니다."
                      : "Sign in with your username or email to restore your display name and preferred theme. Session tokens stay strictly in memory."}
                  </p>
                </div>
                <button
                  type="button"
                  id="welcome-card-btn-login"
                  onClick={handleOpenLogin}
                  className="w-full py-2.5 px-4 rounded-lg bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>{isKo ? "로그인" : "Sign In"}</span>
                </button>
              </div>

              {/* Option 2: Create Local Account */}
              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <div className="text-xs font-mono text-[var(--text-muted)] tabular-nums">02</div>
                  <h3 className="text-lg font-editorial font-semibold text-[var(--text-primary)]">
                    {isKo ? "로컬 계정 새로 만들기" : "Create Local Account"}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "외부 소셜 로그인 없이 로컬 서버 전용 계정을 생성합니다. 비밀번호는 서버에서 솔트 + scrypt 해시로 암호화되어 안전하게 관리됩니다."
                      : "Register a dedicated local workspace account without external OAuth. Passwords are salted and hashed with scrypt on the server."}
                  </p>
                </div>
                <button
                  type="button"
                  id="welcome-card-btn-register"
                  onClick={handleOpenRegister}
                  className="w-full py-2.5 px-4 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--hover-surface)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>{isKo ? "로컬 계정 만들기" : "Create Local Account"}</span>
                </button>
              </div>

              {/* Option 3: Guest Mode */}
              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <div className="text-xs font-mono text-[var(--text-muted)] tabular-nums">03</div>
                  <h3 className="text-lg font-editorial font-semibold text-[var(--text-primary)]">
                    {isKo ? "가입 없이 게스트 모드" : "Continue in Guest Mode"}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isKo
                      ? "아이디·비밀번호 입력 없이 에디터의 모든 기능을 바로 체험합니다. 편집한 슬라이드와 브랜드 키트는 브라우저 로컬 저장소에 자동 보존됩니다."
                      : "Enter the editor immediately with no registration. Slides and brand kits are auto-saved directly inside your browser storage."}
                  </p>
                </div>
                <button
                  type="button"
                  id="welcome-card-btn-guest"
                  onClick={onEnterGuestMode}
                  className="w-full py-2.5 px-4 rounded-lg bg-transparent hover:bg-[var(--hover-surface)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  <Compass className="w-3.5 h-3.5 shrink-0" />
                  <span>{isKo ? "게스트 모드" : "Guest Mode"}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Legal & Open Source Footer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-10">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="text-sm font-editorial font-semibold text-[var(--text-primary)]">
              {isKo ? "AI 슬라이드 빌더" : "AI Slide Builder"}
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {isKo
                ? "Copyright © 2026 AI Slide Builder Contributors · MIT License"
                : "Copyright © 2026 AI Slide Builder Contributors · MIT License"}
            </p>
          </div>

          <nav
            aria-label={isKo ? "법적 고지 및 라이선스" : "Legal and License Links"}
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]"
          >
            <button
              type="button"
              id="footer-link-privacy"
              onClick={() => handleOpenLegal("privacy")}
              className="hover:text-[var(--text-primary)] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              {isKo ? "개인정보처리방침" : "Privacy Policy"}
            </button>
            <button
              type="button"
              id="footer-link-terms"
              onClick={() => handleOpenLegal("terms")}
              className="hover:text-[var(--text-primary)] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              {isKo ? "이용약관" : "Terms of Service"}
            </button>
            <button
              type="button"
              id="footer-link-cookies"
              onClick={() => handleOpenLegal("cookies")}
              className="hover:text-[var(--text-primary)] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              {isKo ? "쿠키 정책" : "Cookie Policy"}
            </button>
            <button
              type="button"
              id="footer-link-disclaimer"
              onClick={() => handleOpenLegal("disclaimer")}
              className="hover:text-[var(--text-primary)] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              {isKo ? "면책 사항" : "Disclaimer"}
            </button>
            <button
              type="button"
              id="footer-link-licenses"
              onClick={() => handleOpenLegal("licenses")}
              className="hover:text-[var(--text-primary)] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              {isKo ? "오픈소스 라이선스" : "Open Source Licenses"}
            </button>
          </nav>
        </div>
      </footer>
    </div>
  );
};
