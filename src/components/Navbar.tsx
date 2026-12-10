import React, { useState, useRef, useEffect } from "react";
import {
  Play,
  Check,
  Cloud,
  RefreshCw,
  PanelLeft,
  Sparkles,
  Users,
  Globe,
  LogIn,
  LogOut,
  User,
  UserPlus,
  Share2,
  Link2,
  ChevronDown,
  Monitor,
  Sun,
  Moon,
} from "lucide-react";
import { useCollabContext } from "../context/CollabContext";
import { useAuthContext } from "../context/AuthContext";
import { Language, PresentationTheme, SlideData, DriveSyncConfig, SlideLayout, SlideTransition } from "../types";
import { useSlideContext } from "../context/SlideContext";
import { useModalContext } from "../context/ModalContext";
import { useUiTheme } from "../utils/uiTheme";
import { PRESENTATION_THEMES } from "../data/themes";
import { ThemeDropdown } from "./ThemeDropdown";
import { Button, IconButton } from "./ui/Button";
import { Tooltip } from "./ui/Tooltip";
import {
  PopoverDivider,
  PopoverMenuItem,
  PopoverSectionLabel,
  PopoverSurface,
} from "./ui/PopoverSurface";
import { Z_LAYERS } from "../utils/zLayers";

export interface NavbarProps {
  language?: Language;
  onLanguageChange?: (lang: Language) => void;
  currentTheme?: PresentationTheme;
  previewTheme?: PresentationTheme | null;
  onThemeChange?: (theme: PresentationTheme) => void;
  onThemePreview?: (theme: PresentationTheme | null) => void;
  onStartPresentation?: () => void;
  onOpenBatchTranslate?: () => void;
  onPrint?: () => void;
  onOpenPdfExport?: () => void;
  onExportPptx?: () => void;
  onShare?: () => void;
  onExportJson?: () => void;
  onImportJson?: (slides: SlideData[]) => void;
  onCreateNewDeck?: () => void;
  onResetDeck?: () => void;
  onApplySuggestion?: () => void;
  totalSlides?: number;
  activeSlideIndex?: number;
  onAddSlide?: () => void;
  onDuplicateSlide?: (index: number) => void;
  onDeleteSlide?: (index: number) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onOpenHistory?: () => void;
  onOpenShortcuts?: () => void;
  onOpenDriveSync?: () => void;
  onOpenAiImport?: () => void;
  onOpenThemeRecommender?: () => void;
  driveSyncConfig?: DriveSyncConfig;
  isSyncingDrive?: boolean;
  pastCount?: number;
  futureCount?: number;
  // Panel Toggles
  showLeftPanel: boolean;
  onToggleLeftPanel: () => void;
  // Zoom
  canvasZoom?: number;
  onZoomChange?: (zoom: number | ((prev: number) => number)) => void;
  // Save status
  saveStatus?: "saved" | "saving" | "error";
  lastSavedAt?: Date;
  // Dynamic layouts/transitions & action callbacks
  activeSlide?: SlideData | null;
  onLayoutChange?: (layout: SlideLayout) => void;
  onTransitionChange?: (transition: SlideTransition) => void;
  onAutoSelectLayout?: () => void;
  onApplyTransitionToAll?: () => void;
  onShowWelcome?: () => void;
}

type MenuType = "file" | "edit" | "ai" | "help" | "share" | "lang" | "account" | null;

export const Navbar: React.FC<NavbarProps> = (props) => {
  const slideCtx = useSlideContext();
  const modalCtx = useModalContext();
  const collab = useCollabContext();
  const auth = useAuthContext();
  const { isDark, toggleUiTheme } = useUiTheme();

  const language = props.language ?? slideCtx.language;
  const currentTheme = props.currentTheme ?? slideCtx.currentTheme;

  const onStartPresentation = props.onStartPresentation || (() => modalCtx.openModal("presentation"));
  const onOpenBatchTranslate = props.onOpenBatchTranslate || (() => modalCtx.openModal("batchTranslate"));
  const onPrint = props.onPrint || slideCtx.handlePrint;
  const onOpenPdfExport = props.onOpenPdfExport || (() => modalCtx.openModal("pdfExport"));
  const onExportPptx = props.onExportPptx || slideCtx.handleExportPptx;
  const onShare = props.onShare || slideCtx.handleShare;
  const onExportJson = props.onExportJson || slideCtx.handleExportJson;
  const onImportJson = props.onImportJson || slideCtx.handleImportJson;
  const onCreateNewDeck = props.onCreateNewDeck || slideCtx.handleResetDeck;
  const onResetDeck = props.onResetDeck || slideCtx.handleResetDeck;
  const onApplySuggestion = props.onApplySuggestion || (() => slideCtx.handleApplySuggestion(slideCtx.activeSlide));

  const canUndo = props.canUndo !== undefined ? props.canUndo : slideCtx.canUndo;
  const canRedo = props.canRedo !== undefined ? props.canRedo : slideCtx.canRedo;
  const onUndo = props.onUndo || slideCtx.handleManualUndo;
  const onRedo = props.onRedo || slideCtx.handleManualRedo;

  const onOpenHistory = props.onOpenHistory || (() => modalCtx.openModal("history"));
  const onOpenShortcuts = props.onOpenShortcuts || (() => modalCtx.openModal("shortcuts"));
  const onOpenDriveSync = props.onOpenDriveSync || (() => modalCtx.openModal("drive"));
  const onOpenAiImport = props.onOpenAiImport || (() => modalCtx.openModal("aiImport"));
  const onOpenThemeRecommender = props.onOpenThemeRecommender || (() => modalCtx.openModal("themeRecommender"));

  const driveSyncConfig = props.driveSyncConfig ?? slideCtx.driveSyncConfig;
  const pastCount = props.pastCount ?? slideCtx.pastCount;

  const showLeftPanel = props.showLeftPanel;
  const onToggleLeftPanel = props.onToggleLeftPanel;
  const saveStatus = props.saveStatus ?? slideCtx.saveStatus;
  const lastSavedAt = props.lastSavedAt ?? slideCtx.lastSavedAt;

  const onAutoSelectLayout = props.onAutoSelectLayout || slideCtx.handleAutoSelectLayout;

  const isKo = language === "ko";
  const [openMenu, setOpenMenu] = useState<MenuType>(null);
  const isThemeDropdownOpen = modalCtx.isModalOpen("themeSettings");
  const menuBarRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayedDotTheme =
    (slideCtx.activeSlide?.themeOverride &&
      PRESENTATION_THEMES.find((t) => t.id === slideCtx.activeSlide?.themeOverride)) ||
    currentTheme;

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        if (modalCtx.isModalOpen("themeSettings")) {
          slideCtx.setPreviewTheme(null);
          modalCtx.closeModal("themeSettings");
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [modalCtx, slideCtx]);

  const handleMenuClick = (menu: MenuType) => {
    if (modalCtx.isModalOpen("themeSettings")) {
      slideCtx.setPreviewTheme(null);
      modalCtx.closeModal("themeSettings");
    }
    setOpenMenu((prev) => (prev === menu ? null : menu));
  };

  const handleMenuHover = (menu: MenuType) => {
    if (openMenu !== null && ["file", "edit", "ai", "help"].includes(openMenu) && ["file", "edit", "ai", "help"].includes(menu || "")) {
      setOpenMenu(menu);
    }
  };

  const closeAndRun = (action: () => void) => {
    setOpenMenu(null);
    action();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed) && parsed.length > 0) {
          onImportJson(parsed);
        }
      } catch (err) {
        console.error("JSON Import error:", err);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const navLinkClass = (active: boolean) =>
    `px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
      active
        ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
    }`;

  return (
    <header
      ref={menuBarRef}
      className={`h-12 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-6 px-4 text-xs select-none relative ${Z_LAYERS.popover} text-[var(--text-secondary)] transition-colors duration-150`}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInputChange}
        accept=".json"
        className="hidden"
      />

      {/* Zone 1: Script Drawer Toggle + Single-Line Brand Wordmark */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <IconButton
          id="nav-btn-toggle-left-panel"
          type="button"
          size="sm"
          active={showLeftPanel}
          onClick={onToggleLeftPanel}
          className={showLeftPanel ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]" : ""}
          tooltip={isKo ? "스크립트 드로어 열기/닫기" : "Toggle Script Drawer"}
          shortcut="⌘\\"
          tooltipSide="bottom"
          aria-label={isKo ? "편집 패널 열기/닫기" : "Toggle Left Panel"}
          aria-expanded={showLeftPanel}
        >
          <PanelLeft className="w-4 h-4" strokeWidth={1.5} />
        </IconButton>

        <span className="font-sans font-semibold text-sm text-[var(--text-primary)] tracking-tight whitespace-nowrap shrink-0">
          {isKo ? "AI 슬라이드 빌더" : "AI Slide Builder"}
        </span>
      </div>

      {/* Zone 2: Clean Unboxed Text Navigation Menus + Quiet Save Status */}
      <nav className="hidden lg:flex items-center gap-1 min-w-0">
        {/* File Menu */}
        <div className="relative">
          <button
            id="nav-menu-file"
            onClick={() => handleMenuClick("file")}
            onMouseEnter={() => handleMenuHover("file")}
            className={navLinkClass(openMenu === "file")}
          >
            {isKo ? "파일" : "File"}
          </button>
          {openMenu === "file" && (
            <PopoverSurface className="absolute top-full left-0 mt-1.5 w-60">
              <PopoverMenuItem onClick={() => closeAndRun(onCreateNewDeck)}>
                {isKo ? "새 프레젠테이션" : "New Presentation"}
              </PopoverMenuItem>
              <PopoverMenuItem
                onClick={() => closeAndRun(onExportJson)}
                trailing={<span className="text-[10px] text-[var(--text-muted)] font-mono">Ctrl+S</span>}
              >
                {isKo ? "JSON 저장 / 백업" : "Save / Backup JSON"}
              </PopoverMenuItem>
              <PopoverMenuItem
                onClick={() => {
                  setOpenMenu(null);
                  fileInputRef.current?.click();
                }}
                trailing={<span className="text-[10px] text-[var(--text-muted)] font-mono">Ctrl+O</span>}
              >
                {isKo ? "JSON 열기..." : "Open JSON..."}
              </PopoverMenuItem>
              <PopoverMenuItem
                onClick={() => closeAndRun(onOpenAiImport)}
                trailing={<span className="text-[10px] text-[var(--accent-ink)] font-mono">AI</span>}
              >
                {isKo ? "AI로 문서 가져오기..." : "Import Document via AI..."}
              </PopoverMenuItem>

              <PopoverDivider />

              <PopoverMenuItem onClick={() => closeAndRun(onOpenPdfExport)}>
                {isKo ? "PDF 내보내기..." : "Export PDF..."}
              </PopoverMenuItem>
              <PopoverMenuItem
                id="btn-export-pptx"
                disabled={Boolean(slideCtx.pptxExportProgress)}
                onClick={() => closeAndRun(onExportPptx)}
                trailing={<span className="text-[10px] text-[var(--text-muted)] font-mono">PPTX</span>}
              >
                {isKo ? "PowerPoint 내보내기 (.pptx)" : "Export as PowerPoint (.pptx)"}
              </PopoverMenuItem>
              <PopoverMenuItem
                onClick={() => closeAndRun(onPrint)}
                trailing={<span className="text-[10px] text-[var(--text-muted)] font-mono">Ctrl+P</span>}
              >
                {isKo ? "인쇄 보기" : "Print View"}
              </PopoverMenuItem>
              <PopoverMenuItem
                onClick={() => closeAndRun(() => modalCtx.openModal("webPublish"))}
                className="text-[var(--text-primary)] font-medium"
                trailing={<span className="text-[10px] text-[var(--accent-ink)] font-mono">{isKo ? "웹" : "Web"}</span>}
              >
                {isKo ? "웹 게시 및 임베드..." : "Publish to Web & Embed..."}
              </PopoverMenuItem>

              <PopoverDivider />

              <PopoverMenuItem
                onClick={() => closeAndRun(onOpenDriveSync)}
                trailing={
                  driveSyncConfig?.isConnected ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                  ) : undefined
                }
              >
                {isKo ? "Google Drive 동기화..." : "Google Drive Sync..."}
              </PopoverMenuItem>
              <PopoverMenuItem onClick={() => closeAndRun(onShare)}>
                {isKo ? "공유 링크 복사" : "Copy Share Link"}
              </PopoverMenuItem>

              <PopoverDivider />

              <PopoverMenuItem tone="danger" onClick={() => closeAndRun(onResetDeck)}>
                {isKo ? "기본 덱으로 초기화" : "Reset to Master Plan"}
              </PopoverMenuItem>
            </PopoverSurface>
          )}
        </div>

        {/* Edit Menu */}
        <div className="relative">
          <button
            id="nav-menu-edit"
            onClick={() => handleMenuClick("edit")}
            onMouseEnter={() => handleMenuHover("edit")}
            className={navLinkClass(openMenu === "edit")}
          >
            {isKo ? "편집" : "Edit"}
          </button>
          {openMenu === "edit" && (
            <PopoverSurface className="absolute top-full left-0 mt-1.5 w-56">
              <PopoverMenuItem
                onClick={() => closeAndRun(onUndo)}
                disabled={!canUndo}
                trailing={<span className="text-[10px] text-[var(--text-muted)] font-mono">Ctrl+Z</span>}
              >
                {isKo ? "실행 취소" : "Undo"}
              </PopoverMenuItem>
              <PopoverMenuItem
                onClick={() => closeAndRun(onRedo)}
                disabled={!canRedo}
                trailing={<span className="text-[10px] text-[var(--text-muted)] font-mono">Ctrl+Y</span>}
              >
                {isKo ? "다시 실행" : "Redo"}
              </PopoverMenuItem>
              <PopoverDivider />
              <PopoverMenuItem
                onClick={() => closeAndRun(onOpenHistory)}
                trailing={
                  <span className="text-[10px] text-[var(--text-muted)] font-mono tabular-nums">({pastCount})</span>
                }
              >
                {isKo ? "편집 기록" : "History"}
              </PopoverMenuItem>
            </PopoverSurface>
          )}
        </div>

        {/* AI Tools Menu */}
        <div className="relative">
          <button
            id="nav-menu-ai"
            onClick={() => handleMenuClick("ai")}
            onMouseEnter={() => handleMenuHover("ai")}
            className={navLinkClass(openMenu === "ai")}
          >
            {isKo ? "AI 도구" : "AI Tools"}
          </button>
          {openMenu === "ai" && (
            <PopoverSurface className="absolute top-full left-0 mt-1.5 w-64">
              <PopoverSectionLabel>
                {isKo ? "AI 생성 및 편집" : "AI Generation & Editing"}
              </PopoverSectionLabel>
              <PopoverMenuItem
                onClick={() => closeAndRun(() => modalCtx.openModal("aiPromptBar"))}
                className="text-[var(--text-primary)] font-medium"
                trailing={<span className="text-[10px] text-[var(--text-muted)] font-mono">⌘K</span>}
              >
                {isKo ? "통합 AI 프롬프트..." : "Universal AI Prompt..."}
              </PopoverMenuItem>
              <PopoverMenuItem onClick={() => closeAndRun(onApplySuggestion)}>
                {isKo ? "AI 개선 제안 적용" : "Apply AI Improvements"}
              </PopoverMenuItem>
              <PopoverMenuItem
                onClick={() => closeAndRun(onOpenBatchTranslate)}
                trailing={<span className="text-[10px] text-[var(--text-muted)] font-mono">{isKo ? "한↔인니" : "KO↔ID"}</span>}
              >
                {isKo ? "전체 슬라이드 번역..." : "Batch Translate Slides..."}
              </PopoverMenuItem>

              <PopoverDivider />

              <PopoverSectionLabel>
                {isKo ? "브랜드 및 문서 동기화" : "Brand & Document Sync"}
              </PopoverSectionLabel>
              <PopoverMenuItem
                onClick={() => closeAndRun(() => modalCtx.openModal("ragDiffReview"))}
                trailing={
                  <span className="text-[10px] text-[var(--accent-ink)] font-mono tabular-nums">
                    {slideCtx.ragSuggestions.filter((s) => !s.applied).length > 0
                      ? `${slideCtx.ragSuggestions.filter((s) => !s.applied).length}`
                      : "RAG"}
                  </span>
                }
              >
                {isKo ? "사내 RAG 수치 검토..." : "RAG Numeric Diff..."}
              </PopoverMenuItem>
              <PopoverMenuItem
                onClick={() => closeAndRun(() => modalCtx.openModal("constitution"))}
                trailing={
                  <span className="text-[10px] text-[var(--text-muted)] font-mono">
                    {slideCtx.constitution?.enabled ? (isKo ? "사용" : "ON") : (isKo ? "해제" : "OFF")}
                  </span>
                }
              >
                {isKo ? "디자인 거버넌스..." : "Design Constitution..."}
              </PopoverMenuItem>
              <PopoverMenuItem
                onClick={() => closeAndRun(() => modalCtx.openModal("brandKit"))}
                trailing={
                  <span className="text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                    {slideCtx.activeBrandKitId ? (isKo ? "적용" : "ON") : `${slideCtx.brandKits.length}`}
                  </span>
                }
              >
                {isKo ? "브랜드 키트 관리..." : "Brand Kit Manager..."}
              </PopoverMenuItem>

              <PopoverDivider />

              <PopoverSectionLabel>
                {isKo ? "슬라이드 디자인 및 엔진" : "Design, Motion & Engine"}
              </PopoverSectionLabel>
              <PopoverMenuItem onClick={() => closeAndRun(onAutoSelectLayout)}>
                {isKo ? "AI 레이아웃 추천" : "AI Recommend Layout"}
              </PopoverMenuItem>
              <PopoverMenuItem onClick={() => closeAndRun(onOpenThemeRecommender)}>
                {isKo ? "AI 디자인 테마 추천" : "AI Recommend Theme"}
              </PopoverMenuItem>
              <PopoverMenuItem onClick={() => closeAndRun(() => modalCtx.openModal("themeSettings"))}>
                {isKo ? "슬라이드 테마 설정..." : "Slide Themes..."}
              </PopoverMenuItem>
              <PopoverMenuItem
                onClick={() => closeAndRun(() => modalCtx.openModal("timelineAnimation"))}
                trailing={<span className="text-[10px] text-[var(--text-muted)] font-mono">{isKo ? "모션" : "Motion"}</span>}
              >
                {isKo ? "요소 등장 애니메이션..." : "Animation Timeline..."}
              </PopoverMenuItem>
              <PopoverMenuItem onClick={() => closeAndRun(() => modalCtx.openModal("aiSettings"))}>
                {isKo ? "AI 모델 & 로컬 엔진 설정..." : "AI Model & Ollama Settings..."}
              </PopoverMenuItem>
            </PopoverSurface>
          )}
        </div>

        {/* Help Menu */}
        <div className="relative">
          <button
            id="nav-menu-help"
            onClick={() => handleMenuClick("help")}
            onMouseEnter={() => handleMenuHover("help")}
            className={navLinkClass(openMenu === "help")}
          >
            {isKo ? "도움말" : "Help"}
          </button>
          {openMenu === "help" && (
            <PopoverSurface className="absolute top-full left-0 mt-1.5 w-56">
              <PopoverMenuItem onClick={() => closeAndRun(onOpenShortcuts)}>
                {isKo ? "키보드 단축키" : "Keyboard Shortcuts"}
              </PopoverMenuItem>
              {props.onShowWelcome && (
                <PopoverMenuItem
                  id="nav-btn-show-welcome"
                  onClick={() => closeAndRun(props.onShowWelcome!)}
                >
                  {isKo ? "시작 화면 보기" : "Welcome Screen"}
                </PopoverMenuItem>
              )}
              <PopoverMenuItem
                id="nav-btn-legal-policies"
                onClick={() => closeAndRun(() => modalCtx.openLegalDoc("privacy"))}
              >
                {isKo ? "약관 및 오픈소스 라이선스..." : "Policies & Licenses..."}
              </PopoverMenuItem>
            </PopoverSurface>
          )}
        </div>

        {/* Quiet Unboxed Save Status */}
        <div
          id="nav-status-save"
          className="hidden xl:flex items-center gap-1.5 pl-3 ml-2 border-l border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)] select-none shrink-0 whitespace-nowrap"
          title={
            saveStatus === "saving"
              ? isKo ? "저장 중..." : "Saving..."
              : saveStatus === "saved"
              ? lastSavedAt
                ? `${isKo ? "저장됨" : "Saved"} (${new Date(lastSavedAt).toLocaleTimeString()})`
                : isKo ? "저장됨" : "Saved"
              : isKo ? "저장 오류" : "Save Error"
          }
          aria-label={isKo ? "저장 상태" : "Save Status"}
        >
          {saveStatus === "saving" && (
            <>
              <RefreshCw className="w-3 h-3 text-[var(--accent-ink)] animate-spin" />
              <span className="text-[var(--accent-ink)]">{isKo ? "저장 중" : "Saving"}</span>
            </>
          )}
          {saveStatus === "saved" && (
            <>
              <Check className="w-3 h-3 text-[var(--text-muted)]" />
              <span>{isKo ? "저장됨" : "Saved"}</span>
            </>
          )}
          {saveStatus === "error" && (
            <>
              <RefreshCw className="w-3 h-3 text-rose-600 dark:text-rose-400" />
              <span className="text-rose-600 dark:text-rose-400">{isKo ? "오류" : "Error"}</span>
            </>
          )}
        </div>
      </nav>

      {/* Zone 3: Focused Right Utilities & Sole Dominant Primary CTA */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Conditional RAG Diff Alert */}
        {slideCtx.ragSuggestions.filter((s) => !s.applied).length > 0 && (
          <Tooltip
            label={
              isKo
                ? "최신 참조 문서와의 수치 차이 검토"
                : "Review numeric diffs with reference docs"
            }
            side="bottom"
          >
            <button
              id="nav-btn-rag-diff-pill"
              type="button"
              onClick={() => modalCtx.openModal("ragDiffReview")}
              className="flex items-center gap-1 h-7 px-2 rounded-lg text-[var(--accent-ink)] bg-[var(--accent-tint)] hover:opacity-90 transition cursor-pointer text-[11px] font-medium whitespace-nowrap shrink-0 tabular-nums"
              aria-label={isKo ? "RAG 수치 차이 검토" : "Review RAG numeric diffs"}
            >
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{slideCtx.ragSuggestions.filter((s) => !s.applied).length}</span>
            </button>
          </Tooltip>
        )}

        {/* Language Dropdown (Icon-Only Trigger with Dropdown Cue) */}
        <div className="relative flex items-center">
          <IconButton
            type="button"
            id="nav-btn-lang-toggle"
            size="sm"
            active={openMenu === "lang"}
            hasDropdown
            onClick={() => handleMenuClick("lang")}
            tooltip={
              isKo
                ? `화면 언어 · ${
                    slideCtx.languagePreference === "system"
                      ? "시스템 연동"
                      : slideCtx.languagePreference === "ko"
                      ? "한국어"
                      : "English"
                  }`
                : `Language · ${
                    slideCtx.languagePreference === "system"
                      ? "System"
                      : slideCtx.languagePreference === "ko"
                      ? "Korean"
                      : "English"
                  }`
            }
            tooltipSide="bottom"
            aria-label={isKo ? "화면 언어 설정" : "Language Settings"}
            aria-expanded={openMenu === "lang"}
          >
            <Globe className="w-4 h-4" strokeWidth={1.5} />
          </IconButton>

          {openMenu === "lang" && (
            <PopoverSurface id="nav-lang-menu" className="absolute top-full right-0 mt-1.5 w-64">
              <PopoverSectionLabel>
                {isKo ? "언어 설정 선택" : "Display Language"}
              </PopoverSectionLabel>
              <PopoverMenuItem
                id="nav-btn-lang-system"
                active={slideCtx.languagePreference === "system"}
                onClick={() =>
                  closeAndRun(() => {
                    slideCtx.setLanguagePreference("system");
                    if (props.onLanguageChange) {
                      props.onLanguageChange(slideCtx.systemDetectedLanguage);
                    }
                  })
                }
                className="py-2"
                icon={<Monitor className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                trailing={
                  slideCtx.languagePreference === "system" ? (
                    <Check className="w-3.5 h-3.5 text-[var(--accent-ink)]" />
                  ) : undefined
                }
              >
                <span className="flex flex-col min-w-0">
                  <span className="font-medium truncate">
                    {isKo ? "운영체제/브라우저 기본 연동" : "Sync with OS / Browser"}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] truncate">
                    {isKo
                      ? `감지됨: ${slideCtx.systemDetectedLanguage === "ko" ? "한국어" : slideCtx.systemDetectedLanguage.toUpperCase()}`
                      : `Detected: ${slideCtx.systemDetectedLanguage.toUpperCase()}`}
                  </span>
                </span>
              </PopoverMenuItem>

              <PopoverMenuItem
                id="nav-btn-lang-ko"
                active={slideCtx.languagePreference === "ko"}
                onClick={() =>
                  closeAndRun(() => {
                    slideCtx.setLanguagePreference("ko");
                    if (props.onLanguageChange) props.onLanguageChange("ko");
                  })
                }
                className="py-2"
                icon={<span className="text-[10px] font-mono text-[var(--text-muted)]">KO</span>}
                trailing={
                  slideCtx.languagePreference === "ko" ? (
                    <Check className="w-3.5 h-3.5 text-[var(--accent-ink)]" />
                  ) : undefined
                }
              >
                <span className="font-medium">한국어</span>
              </PopoverMenuItem>

              <PopoverMenuItem
                id="nav-btn-lang-en"
                active={slideCtx.languagePreference === "en"}
                onClick={() =>
                  closeAndRun(() => {
                    slideCtx.setLanguagePreference("en");
                    if (props.onLanguageChange) props.onLanguageChange("en");
                  })
                }
                className="py-2"
                icon={<span className="text-[10px] font-mono text-[var(--text-muted)]">EN</span>}
                trailing={
                  slideCtx.languagePreference === "en" ? (
                    <Check className="w-3.5 h-3.5 text-[var(--accent-ink)]" />
                  ) : undefined
                }
              >
                <span className="font-medium">{isKo ? "영어 (English)" : "English"}</span>
              </PopoverMenuItem>
            </PopoverSurface>
          )}
        </div>

        {/* Slide Theme Dropdown */}
        <div className="relative flex items-center">
          <Tooltip
            label={
              isKo
                ? `슬라이드 테마 · ${displayedDotTheme.name}`
                : `Slide Theme · ${displayedDotTheme.name}`
            }
            side="bottom"
          >
            <button
              id="nav-btn-theme-settings"
              type="button"
              onClick={() => {
                setOpenMenu(null);
                if (isThemeDropdownOpen) {
                  slideCtx.setPreviewTheme(null);
                  modalCtx.closeModal("themeSettings");
                } else {
                  modalCtx.openModal("themeSettings");
                }
              }}
              className={`flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isThemeDropdownOpen
                  ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
              }`}
              aria-label={isKo ? "테마 설정" : "Theme Settings"}
              aria-expanded={isThemeDropdownOpen}
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-[var(--border-strong)] shrink-0"
                style={{ backgroundColor: displayedDotTheme.accentColor }}
              />
              <span className="hidden sm:inline">{isKo ? "테마" : "Themes"}</span>
              <ChevronDown className="w-3 h-3 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
            </button>
          </Tooltip>

          {isThemeDropdownOpen && (
            <ThemeDropdown
              onClose={() => {
                slideCtx.setPreviewTheme(null);
                modalCtx.closeModal("themeSettings");
              }}
            />
          )}
        </div>

        {/* Adaptive UI Light/Dark Studio Toggle */}
        <IconButton
          id="nav-btn-ui-theme-toggle"
          type="button"
          size="sm"
          onClick={toggleUiTheme}
          tooltip={
            isDark
              ? isKo
                ? "에디토리얼 페이퍼 (라이트)"
                : "Editorial Paper (Light)"
              : isKo
              ? "다크 스튜디오 모드"
              : "Dark Studio Mode"
          }
          tooltipSide="bottom"
          aria-label={isKo ? "화면 테마 전환" : "Toggle UI Theme"}
        >
          {isDark ? (
            <Sun className="w-4 h-4" strokeWidth={1.5} />
          ) : (
            <Moon className="w-4 h-4" strokeWidth={1.5} />
          )}
        </IconButton>

        {/* Consolidated Account Menu */}
        <div className="relative flex items-center">
          {auth.isAuthenticated ? (
            <IconButton
              id="nav-btn-my-account"
              type="button"
              size="sm"
              active={openMenu === "account"}
              hasDropdown
              onClick={() => handleMenuClick("account")}
              tooltip={`${isKo ? "내 계정" : "My Account"} · ${auth.user?.displayName || ""}`}
              tooltipSide="bottom"
              aria-label={isKo ? "내 계정" : "My Account"}
              aria-expanded={openMenu === "account"}
            >
              <User className="w-4 h-4" strokeWidth={1.5} />
            </IconButton>
          ) : (
            <button
              id="nav-btn-account-menu"
              type="button"
              onClick={() => handleMenuClick("account")}
              className={`h-7 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                openMenu === "account"
                  ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
              }`}
              aria-label={isKo ? "계정" : "Account"}
            >
              <User className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
              <span className="hidden md:inline">{isKo ? "로그인" : "Sign In"}</span>
            </button>
          )}

          {openMenu === "account" && (
            <PopoverSurface className="absolute top-full right-0 mt-1.5 w-56">
              {auth.isAuthenticated ? (
                <>
                  <div className="px-3.5 py-2 border-b border-[var(--border-hairline)]">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {auth.user?.displayName}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      @{auth.user?.username}
                    </div>
                  </div>
                  <PopoverMenuItem
                    onClick={() =>
                      closeAndRun(() => {
                        auth.setAuthModalMode("account");
                        modalCtx.openModal("auth");
                      })
                    }
                    icon={<User className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                  >
                    {isKo ? "내 계정 설정" : "Account Settings"}
                  </PopoverMenuItem>
                  <PopoverMenuItem
                    id="nav-btn-logout"
                    tone="danger"
                    onClick={() =>
                      closeAndRun(async () => {
                        await auth.logout();
                        slideCtx.triggerToast(isKo ? "로그아웃되었습니다." : "Signed out.");
                      })
                    }
                    icon={<LogOut className="w-3.5 h-3.5" />}
                  >
                    {isKo ? "로그아웃" : "Sign Out"}
                  </PopoverMenuItem>
                </>
              ) : (
                <>
                  <PopoverMenuItem
                    id="nav-btn-login"
                    onClick={() =>
                      closeAndRun(() => {
                        auth.setAuthModalMode("login");
                        modalCtx.openModal("auth");
                      })
                    }
                    icon={<LogIn className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                  >
                    {isKo ? "로그인" : "Sign In"}
                  </PopoverMenuItem>
                  <PopoverMenuItem
                    id="nav-btn-create-account"
                    onClick={() =>
                      closeAndRun(() => {
                        auth.setAuthModalMode("register");
                        modalCtx.openModal("auth");
                      })
                    }
                    icon={<UserPlus className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                  >
                    {isKo ? "로컬 계정 만들기" : "Create Account"}
                  </PopoverMenuItem>
                </>
              )}
            </PopoverSurface>
          )}
        </div>

        {/* Share Dropdown */}
        <div className="relative flex items-center">
          <Tooltip
            label={
              isKo
                ? "공유, 실시간 협업, 웹 게시 및 Drive 동기화"
                : "Share, Live Collab, Web Publish & Drive Sync"
            }
            side="bottom"
          >
            <button
              id="nav-btn-share-menu"
              type="button"
              onClick={() => handleMenuClick("share")}
              className={`h-7 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                openMenu === "share"
                  ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
              }`}
              aria-label={isKo ? "공유 메뉴" : "Share Menu"}
              aria-expanded={openMenu === "share"}
            >
              {(collab.isConnected || driveSyncConfig?.isConnected) && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" />
              )}
              <Share2 className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
              <span className="hidden sm:inline">{isKo ? "공유" : "Share"}</span>
              {collab.users.length > 0 && (
                <span className="text-[10px] font-mono tabular-nums text-[var(--accent-ink)]">
                  {collab.users.length + 1}
                </span>
              )}
              <ChevronDown className="w-3 h-3 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
            </button>
          </Tooltip>

          {openMenu === "share" && (
            <PopoverSurface className="absolute top-full right-0 mt-1.5 w-64">
              <PopoverMenuItem
                id="nav-btn-collab"
                onClick={() => closeAndRun(() => modalCtx.openModal("collab"))}
                icon={<Users className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                trailing={
                  <span className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        collab.isConnected ? "bg-emerald-600 dark:bg-emerald-400" : "bg-[var(--border-strong)]"
                      }`}
                    />
                    <span>{collab.users.length + 1}</span>
                  </span>
                }
              >
                {isKo ? "실시간 협업..." : "Live Collaboration..."}
              </PopoverMenuItem>

              <PopoverMenuItem
                id="nav-btn-publish"
                onClick={() => closeAndRun(() => modalCtx.openModal("webPublish"))}
                icon={<Globe className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
              >
                {isKo ? "웹 게시 및 임베드..." : "Publish to Web & Embed..."}
              </PopoverMenuItem>

              <PopoverMenuItem
                onClick={() => closeAndRun(onShare)}
                icon={<Link2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
              >
                {isKo ? "공유 링크 복사" : "Copy Share Link"}
              </PopoverMenuItem>

              <PopoverDivider />

              <PopoverMenuItem
                id="nav-btn-drivesync"
                onClick={() => closeAndRun(onOpenDriveSync)}
                icon={<Cloud className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                trailing={
                  driveSyncConfig?.isConnected ? (
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                      {isKo ? "연결됨" : "On"}
                    </span>
                  ) : undefined
                }
              >
                {isKo ? "Google Drive 동기화..." : "Google Drive Sync..."}
              </PopoverMenuItem>
            </PopoverSurface>
          )}
        </div>

        <div className="w-px h-4 bg-[var(--border-hairline)] mx-1 shrink-0" />

        {/* Sole Dominant Primary CTA */}
        <Button
          id="nav-btn-start-presentation"
          type="button"
          variant="primary"
          size="md"
          onClick={onStartPresentation}
          className="h-7 px-3 py-0"
          icon={<Play className="w-3 h-3 fill-current" />}
          tooltip={isKo ? "발표 시작" : "Start Presentation"}
          shortcut="F5"
          tooltipSide="bottom"
          aria-label={isKo ? "발표 시작 (F5)" : "Start Presentation (F5)"}
        >
          {isKo ? "발표" : "Present"}
        </Button>
      </div>
    </header>
  );
};
