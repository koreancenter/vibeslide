import React, { useState, useRef, useEffect } from "react";
import {
  Play,
  Check,
  Cloud,
  RefreshCw,
  PanelLeft,
  ZoomIn,
  ZoomOut,
  Maximize,
  Sparkles,
  Users,
  Globe,
  Sliders,
  Palette,
  LogIn,
  LogOut,
  User,
  UserPlus,
} from "lucide-react";
import { useCollabContext } from "../context/CollabContext";
import { useAuthContext } from "../context/AuthContext";
import { Language, PresentationTheme, SlideData, DriveSyncConfig, SlideLayout, SlideTransition } from "../types";
import { PRESENTATION_THEMES } from "../data/themes";
import { SLIDE_LAYOUT_OPTIONS, SLIDE_TRANSITION_OPTIONS } from "./SlideEditor";
import { useSlideContext } from "../context/SlideContext";
import { useModalContext } from "../context/ModalContext";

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
}

type MenuType = "file" | "edit" | "slide" | "ai" | "view" | "theme" | "language" | "help" | null;

export const Navbar: React.FC<NavbarProps> = (props) => {
  const slideCtx = useSlideContext();
  const modalCtx = useModalContext();
  const collab = useCollabContext();
  const auth = useAuthContext();

  const language = props.language ?? slideCtx.language;
  const onLanguageChange = props.onLanguageChange ?? slideCtx.setLanguage;
  const currentTheme = props.currentTheme ?? slideCtx.currentTheme;
  const previewTheme = props.previewTheme !== undefined ? props.previewTheme : slideCtx.previewTheme;
  const onThemeChange = props.onThemeChange ?? slideCtx.setCurrentTheme;
  const onThemePreview = props.onThemePreview ?? slideCtx.setPreviewTheme;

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

  const totalSlides = props.totalSlides ?? slideCtx.slides.length;
  const activeSlideIndex = props.activeSlideIndex ?? slideCtx.activeSlideIndex;
  const onAddSlide = props.onAddSlide || (() => modalCtx.openModal("addSlide"));
  const onDuplicateSlide = props.onDuplicateSlide || slideCtx.handleDuplicateSlide;
  const onDeleteSlide = props.onDeleteSlide || slideCtx.handleDeleteSlide;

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
  const isSyncingDrive = props.isSyncingDrive !== undefined ? props.isSyncingDrive : slideCtx.isSyncingDrive;
  const pastCount = props.pastCount ?? slideCtx.pastCount;
  const futureCount = props.futureCount ?? slideCtx.futureCount;

  const showLeftPanel = props.showLeftPanel;
  const onToggleLeftPanel = props.onToggleLeftPanel;
  const canvasZoom = props.canvasZoom ?? slideCtx.canvasZoom;
  const onZoomChange = props.onZoomChange ?? slideCtx.setCanvasZoom;
  const saveStatus = props.saveStatus ?? slideCtx.saveStatus;
  const lastSavedAt = props.lastSavedAt ?? slideCtx.lastSavedAt;

  const activeSlide = props.activeSlide !== undefined ? props.activeSlide : slideCtx.activeSlide;
  const onLayoutChange = props.onLayoutChange || slideCtx.handleLayoutChange;
  const onTransitionChange = props.onTransitionChange || slideCtx.handleTransitionChange;
  const onAutoSelectLayout = props.onAutoSelectLayout || slideCtx.handleAutoSelectLayout;
  const onApplyTransitionToAll = props.onApplyTransitionToAll || slideCtx.handleApplyTransitionToAll;

  const isKo = language === "ko";
  const [openMenu, setOpenMenu] = useState<MenuType>(null);
  const menuBarRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMenuClick = (menu: MenuType) => {
    setOpenMenu((prev) => (prev === menu ? null : menu));
  };

  const handleMenuHover = (menu: MenuType) => {
    if (openMenu !== null) {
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

  return (
    <header
      ref={menuBarRef}
      className="h-10 bg-[#090b0f] border-b border-white/[0.08] flex items-center justify-between px-3 text-xs select-none relative z-50 text-slate-300"
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInputChange}
        accept=".json"
        className="hidden"
      />

      {/* Left: App Title & Minimal Menus */}
      <div className="flex items-center space-x-0.5 min-w-0">
        <div className="flex items-center px-2.5 py-1 text-slate-100 font-semibold text-xs tracking-tight mr-1 border-r border-white/[0.08] whitespace-nowrap shrink-0">
          <span>AI Slide Builder</span>
        </div>

        {/* File Menu */}
        <div className="relative">
          <button
            id="nav-menu-file"
            onClick={() => handleMenuClick("file")}
            onMouseEnter={() => handleMenuHover("file")}
            className={`px-2.5 py-1 rounded-md hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer whitespace-nowrap ${
              openMenu === "file" ? "bg-white/[0.08] text-white" : ""
            }`}
          >
            {isKo ? "파일" : "File"}
          </button>
          {openMenu === "file" && (
            <div className="absolute top-full left-0 mt-1 w-60 bg-[#121620] border border-white/[0.1] rounded-lg shadow-2xl py-1 z-50 text-slate-300 font-sans animate-fadeIn">
              <button
                onClick={() => closeAndRun(onCreateNewDeck)}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "새 프레젠테이션" : "New Presentation"}</span>
              </button>
              <button
                onClick={() => closeAndRun(onExportJson)}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between group text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "JSON 저장 / 백업" : "Save / Backup JSON"}</span>
                <span className="text-[10px] text-slate-500 group-hover:text-slate-300 font-mono">Ctrl+S</span>
              </button>
              <button
                onClick={() => {
                  setOpenMenu(null);
                  fileInputRef.current?.click();
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between group text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "JSON 열기..." : "Open JSON..."}</span>
                <span className="text-[10px] text-slate-500 group-hover:text-slate-300 font-mono">Ctrl+O</span>
              </button>

              <button
                onClick={() => closeAndRun(onOpenAiImport || (() => {}))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between group text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "AI로 문서 가져오기..." : "Import Document via AI..."}</span>
                <span className="text-[10px] text-slate-400 font-mono">AI</span>
              </button>

              <div className="my-1 border-t border-white/[0.08]" />

              {onOpenPdfExport && (
                <button
                  onClick={() => closeAndRun(onOpenPdfExport)}
                  className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
                >
                  <span>{isKo ? "PDF 내보내기..." : "Export PDF..."}</span>
                </button>
              )}
              <button
                id="btn-export-pptx"
                disabled={Boolean(slideCtx.pptxExportProgress)}
                onClick={() => closeAndRun(onExportPptx)}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between group text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <span className="whitespace-nowrap">
                  {isKo ? "PowerPoint 내보내기 (.pptx)" : "Export as PowerPoint (.pptx)"}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">PPTX</span>
              </button>
              <button
                onClick={() => closeAndRun(onPrint)}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between group text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "인쇄 보기" : "Print View"}</span>
                <span className="text-[10px] text-slate-500 group-hover:text-slate-300 font-mono">Ctrl+P</span>
              </button>

              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("webPublish"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between group text-xs transition-colors cursor-pointer text-slate-200 font-medium"
              >
                <span>{isKo ? "웹 게시 및 임베드..." : "Publish to Web & Embed..."}</span>
                <span className="text-[10px] text-blue-400 font-mono">Web</span>
              </button>

              <div className="my-1 border-t border-white/[0.08]" />

              {onOpenDriveSync && (
                <button
                  onClick={() => closeAndRun(onOpenDriveSync)}
                  className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
                >
                  <span>{isKo ? "Google Drive 동기화..." : "Google Drive Sync..."}</span>
                  {driveSyncConfig?.isConnected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  )}
                </button>
              )}
              <button
                onClick={() => closeAndRun(onShare)}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "공유 링크 복사" : "Copy Share Link"}</span>
              </button>

              <div className="my-1 border-t border-white/[0.08]" />

              <button
                onClick={() => closeAndRun(onResetDeck)}
                className="w-full text-left px-3 py-1.5 hover:bg-rose-500/15 hover:text-rose-200 flex items-center justify-between text-rose-300 text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "기본 덱으로 초기화" : "Reset to Master Plan"}</span>
              </button>
            </div>
          )}
        </div>

        {/* Edit Menu */}
        <div className="relative">
          <button
            id="nav-menu-edit"
            onClick={() => handleMenuClick("edit")}
            onMouseEnter={() => handleMenuHover("edit")}
            className={`px-2.5 py-1 rounded-md hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer whitespace-nowrap ${
              openMenu === "edit" ? "bg-white/[0.08] text-white" : ""
            }`}
          >
            {isKo ? "편집" : "Edit"}
          </button>
          {openMenu === "edit" && (
            <div className="absolute top-full left-0 mt-1 w-56 bg-[#121620] border border-white/[0.1] rounded-lg shadow-2xl py-1 z-50 text-slate-300 font-sans animate-fadeIn">
              <button
                onClick={() => closeAndRun(() => onUndo && onUndo())}
                disabled={!canUndo}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white disabled:opacity-40 disabled:hover:bg-transparent flex items-center justify-between group text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "실행 취소" : "Undo"}</span>
                <span className="text-[10px] text-slate-500 group-hover:text-slate-300 font-mono">Ctrl+Z</span>
              </button>
              <button
                onClick={() => closeAndRun(() => onRedo && onRedo())}
                disabled={!canRedo}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white disabled:opacity-40 disabled:hover:bg-transparent flex items-center justify-between group text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "다시 실행" : "Redo"}</span>
                <span className="text-[10px] text-slate-500 group-hover:text-slate-300 font-mono">Ctrl+Y</span>
              </button>

              <div className="my-1 border-t border-white/[0.08]" />

              {onOpenHistory && (
                <button
                  onClick={() => closeAndRun(onOpenHistory)}
                  className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
                >
                  <span>{isKo ? "편집 기록" : "History"}</span>
                  <span className="text-[10px] text-slate-400 font-mono tabular-nums">({pastCount})</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* AI Tools Menu */}
        <div className="relative">
          <button
            id="nav-menu-ai"
            onClick={() => handleMenuClick("ai")}
            onMouseEnter={() => handleMenuHover("ai")}
            className={`px-2.5 py-1 rounded-md hover:bg-white/[0.06] hover:text-white transition-colors flex items-center space-x-1 cursor-pointer whitespace-nowrap ${
              openMenu === "ai" ? "bg-white/[0.08] text-white" : ""
            }`}
          >
            <span>{isKo ? "AI 도구" : "AI Tools"}</span>
          </button>
          {openMenu === "ai" && (
            <div className="absolute top-full left-0 mt-1 w-64 bg-[#121620] border border-white/[0.1] rounded-lg shadow-2xl py-1 z-50 text-slate-300 font-sans animate-fadeIn">
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("aiPromptBar"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer text-slate-100 font-medium"
              >
                <span>{isKo ? "통합 AI 프롬프트 실행..." : "Universal AI Prompt Launcher..."}</span>
                <span className="text-[10px] text-slate-400 font-mono">⌘K</span>
              </button>
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("ragDiffReview"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "사내 RAG 수치 검토..." : "Intranet RAG Auto-Pilot Diff..."}</span>
                <span className="text-[10px] text-blue-400 font-mono tabular-nums">
                  {slideCtx.ragSuggestions.filter((s) => !s.applied).length > 0
                    ? `${slideCtx.ragSuggestions.filter((s) => !s.applied).length}`
                    : "RAG"}
                </span>
              </button>
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("constitution"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "디자인 거버넌스 규칙..." : "Design Constitution & Governance..."}</span>
                <span className="text-[10px] text-slate-400 font-mono">
                  {slideCtx.constitution?.enabled ? "ON" : "OFF"}
                </span>
              </button>
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("brandKit"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "브랜드 키트 및 기업 스타일..." : "Brand Kit & Corporate Styles..."}</span>
                <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                  {slideCtx.activeBrandKitId ? "ON" : `${slideCtx.brandKits.length}`}
                </span>
              </button>
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("aiSettings"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "AI 모델 및 로컬 Ollama 설정..." : "AI Model & Local Ollama Settings..."}</span>
              </button>
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("timelineAnimation"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "요소 등장 애니메이션 설정..." : "Component Animation Timeline..."}</span>
                <span className="text-[10px] text-slate-400 font-mono">Motion</span>
              </button>
              <div className="my-1 border-t border-white/[0.08]" />
              <button
                onClick={() => closeAndRun(onOpenBatchTranslate)}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "전체 슬라이드 일괄 번역..." : "Batch Translate All Slides..."}</span>
                <span className="text-[10px] text-slate-400 font-mono">KO↔ID</span>
              </button>
              <button
                onClick={() => closeAndRun(onApplySuggestion)}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "AI 개선 제안 적용" : "Apply AI Improvements"}</span>
              </button>
              <button
                onClick={() => closeAndRun(onAutoSelectLayout)}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "AI 레이아웃 추천" : "AI Recommend Layout"}</span>
              </button>
              {onOpenThemeRecommender && (
                <button
                  onClick={() => closeAndRun(onOpenThemeRecommender)}
                  className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
                >
                  <span>{isKo ? "AI 디자인 테마 추천" : "AI Recommend Design Theme"}</span>
                </button>
              )}
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("themeSettings"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "테마 설정 (한국의 사계 & B&W)..." : "Theme Settings (Four Seasons & B&W)..."}</span>
              </button>
            </div>
          )}
        </div>

        {/* Help Menu */}
        <div className="relative">
          <button
            id="nav-menu-help"
            onClick={() => handleMenuClick("help")}
            onMouseEnter={() => handleMenuHover("help")}
            className={`px-2.5 py-1 rounded-md hover:bg-white/[0.06] hover:text-white transition-colors flex items-center space-x-1 cursor-pointer whitespace-nowrap ${
              openMenu === "help" ? "bg-white/[0.08] text-white" : ""
            }`}
          >
            <span>{isKo ? "도움말" : "Help"}</span>
          </button>
          {openMenu === "help" && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-[#121620] border border-white/[0.1] rounded-lg shadow-2xl py-1 z-50 text-slate-300 font-sans animate-fadeIn">
              {onOpenShortcuts && (
                <button
                  onClick={() => closeAndRun(onOpenShortcuts)}
                  className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
                >
                  <span>{isKo ? "키보드 단축키" : "Keyboard Shortcuts"}</span>
                </button>
              )}
              <div className="my-1 border-t border-white/[0.08]" />
              <div className="px-3 py-1.5 text-[11px] text-slate-400">
                <div className="font-semibold text-slate-200">AI Slide Builder</div>
                <div>v1.0.0</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center: Slide Position Indicator */}
      <div className="hidden 2xl:flex items-center space-x-2 text-slate-400 font-mono text-[11px] tabular-nums whitespace-nowrap shrink-0">
        <span>
          {isKo
            ? `슬라이드 ${activeSlideIndex + 1} / ${totalSlides}`
            : `Slide ${activeSlideIndex + 1} / ${totalSlides}`}
        </span>
      </div>

      {/* Right: Quick Action Present Button & Panel Toggles */}
      <div className="flex items-center space-x-1.5 shrink-0">
        {/* Design Constitution Status */}
        {slideCtx.constitution?.enabled && (
          <button
            id="nav-badge-constitution"
            onClick={() => modalCtx.openModal("constitution")}
            className="hidden lg:flex items-center space-x-1 px-2 py-1 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-md text-slate-300 hover:text-white transition-colors cursor-pointer text-[11px] font-medium whitespace-nowrap shrink-0"
            title={
              slideCtx.constitution.attachedFileName
                ? `Design Constitution Active (${slideCtx.constitution.attachedFileName})`
                : `Design Constitution Active: ${slideCtx.constitution.rulesText.slice(0, 80)}`
            }
          >
            <span>{isKo ? "디자인 규칙" : "Rules"}</span>
          </button>
        )}

        {/* RAG Auto-Pilot Diff */}
        {slideCtx.ragSuggestions.filter((s) => !s.applied).length > 0 && (
          <button
            id="nav-btn-rag-diff-pill"
            onClick={() => modalCtx.openModal("ragDiffReview")}
            className="flex items-center space-x-1 px-2 py-1 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-md text-slate-200 hover:text-white transition-colors cursor-pointer text-[11px] font-medium whitespace-nowrap shrink-0 tabular-nums"
            title={
              isKo
                ? "Intranet RAG Auto-Pilot: 최신 참조 문서와의 수치 차이 검토"
                : "Intranet RAG Auto-Pilot: Review numeric diffs"
            }
          >
            <Sparkles className="w-3 h-3 text-blue-400" />
            <span>{slideCtx.ragSuggestions.filter((s) => !s.applied).length}</span>
          </button>
        )}

        {/* Drive Sync Status (Icon only) */}
        {driveSyncConfig && driveSyncConfig.isConnected && (
          <button
            id="nav-btn-drivesync"
            onClick={() => onOpenDriveSync && onOpenDriveSync()}
            className="flex items-center justify-center p-1.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-md text-slate-300 hover:text-white transition-colors cursor-pointer relative shrink-0"
            title={driveSyncConfig.fileName ? `Google Drive: ${driveSyncConfig.fileName}` : "Google Drive Connected"}
            aria-label="Google Drive Sync Status"
          >
            <Cloud className="w-3.5 h-3.5" />
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 absolute top-1 right-1" />
          </button>
        )}

        {/* Save Status Icon */}
        <div
          id="nav-status-save"
          className="flex items-center justify-center p-1.5 bg-white/[0.03] border border-white/[0.06] rounded-md text-slate-400 select-none shrink-0"
          title={
            saveStatus === "saving"
              ? isKo ? "저장 중..." : "Saving..."
              : saveStatus === "saved"
              ? lastSavedAt
                ? `${isKo ? "저장됨" : "Saved"} (${new Date(lastSavedAt).toLocaleTimeString()})`
                : isKo ? "저장됨" : "Saved"
              : isKo ? "저장 오류" : "Save Error"
          }
          aria-label="Save Status"
        >
          {saveStatus === "saving" && (
            <RefreshCw className="w-3.5 h-3.5 text-blue-400 animate-spin" />
          )}
          {saveStatus === "saved" && (
            <Check className="w-3.5 h-3.5 text-slate-400" />
          )}
          {saveStatus === "error" && (
            <RefreshCw className="w-3.5 h-3.5 text-rose-400" />
          )}
        </div>

        {/* Compact Language Switch (KO / EN) */}
        <button
          type="button"
          id="nav-btn-lang-toggle"
          onClick={() => onLanguageChange(isKo ? "en" : "ko")}
          className="px-2 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] font-mono text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title={isKo ? "Switch UI to English" : "한국어 UI로 전환"}
          aria-label={isKo ? "Switch UI to English" : "한국어 UI로 전환"}
        >
          {isKo ? "KO" : "EN"}
        </button>

        {/* Screen Zoom & Canvas Controls */}
        <div className="flex items-center space-x-0.5 bg-white/[0.03] border border-white/[0.08] rounded-md px-1 py-0.5 text-xs text-slate-300 font-mono select-none shrink-0">
          <button
            type="button"
            id="btn-zoom-out"
            onClick={() => {
              slideCtx.setIsAutoFit(false);
              onZoomChange((z: number) => Math.max(z - 10, 50));
            }}
            className="w-6 h-6 flex items-center justify-center hover:bg-white/[0.08] text-slate-400 hover:text-white rounded transition-colors cursor-pointer"
            title={isKo ? "축소" : "Zoom Out"}
            aria-label={isKo ? "축소" : "Zoom Out"}
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            id="btn-zoom-reset"
            onClick={() => {
              slideCtx.setIsAutoFit(false);
              onZoomChange(100);
            }}
            className="px-1.5 py-0.5 hover:bg-white/[0.08] rounded text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer text-center min-w-[38px] tabular-nums"
            title={isKo ? "100%로 초기화" : "Reset to 100%"}
            aria-label={isKo ? "100%로 초기화" : "Reset to 100%"}
          >
            {canvasZoom}%
          </button>

          <button
            type="button"
            id="btn-zoom-in"
            onClick={() => {
              slideCtx.setIsAutoFit(false);
              onZoomChange((z: number) => Math.min(z + 10, 140));
            }}
            className="w-6 h-6 flex items-center justify-center hover:bg-white/[0.08] text-slate-400 hover:text-white rounded transition-colors cursor-pointer"
            title={isKo ? "확대" : "Zoom In"}
            aria-label={isKo ? "확대" : "Zoom In"}
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-3 bg-white/[0.08] mx-0.5" />

          <button
            type="button"
            id="btn-auto-fit"
            onClick={() => {
              slideCtx.setIsAutoFit(true);
              slideCtx.recalculateAutoFit();
              slideCtx.triggerToast(
                isKo ? "화면 맞춤(Auto Fit) 활성화" : "Fit to Screen Enabled"
              );
            }}
            className={`px-1.5 py-0.5 flex items-center space-x-1 rounded text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
              slideCtx.isAutoFit
                ? "bg-blue-600/20 text-blue-300 font-medium border border-blue-500/35"
                : "hover:bg-white/[0.08] text-slate-400 hover:text-white"
            }`}
            title={isKo ? "화면에 맞추기" : "Fit to Screen"}
            aria-label={isKo ? "화면에 맞추기" : "Fit to Screen"}
          >
            <Maximize className="w-3 h-3" />
            <span className="hidden sm:inline">{isKo ? "맞춤" : "Fit"}</span>
          </button>
        </div>

        {/* Toggle Left Sidebar (Icon only) */}
        <button
          id="nav-btn-toggle-left-panel"
          onClick={onToggleLeftPanel}
          className={`p-1.5 rounded-md border transition-colors cursor-pointer shrink-0 ${
            showLeftPanel
              ? "text-white bg-white/[0.08] border-white/[0.12]"
              : "text-slate-400 hover:text-white bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.07]"
          }`}
          title={isKo ? "편집 패널 열기/닫기" : "Toggle Left Panel"}
          aria-label={isKo ? "편집 패널 열기/닫기" : "Toggle Left Panel"}
        >
          <PanelLeft className="w-3.5 h-3.5" />
        </button>

        {/* Live Real-Time Collaboration Presence Indicator */}
        <button
          id="nav-btn-collab"
          onClick={() => modalCtx.openModal("collab")}
          className="flex items-center space-x-1.5 px-2 py-1 rounded-md text-[11px] font-medium border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
          title={
            isKo
              ? `실시간 협업 (Room: ${collab.roomId}, ${collab.users.length + 1}명 접속)`
              : `Live Collaboration (Room: ${collab.roomId}, ${collab.users.length + 1} online)`
          }
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              collab.isConnected ? "bg-emerald-400" : "bg-slate-500"
            }`}
          />
          <Users className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden xl:inline">{isKo ? "협업" : "Live"}</span>
          <span>({collab.users.length + 1})</span>
        </button>

        {/* Theme Settings Button (Korean Four Seasons & Black & White) */}
        <button
          id="nav-btn-theme-settings"
          type="button"
          onClick={() => modalCtx.openModal("themeSettings")}
          className="flex items-center space-x-1.5 px-2 py-1 rounded-md text-[11px] font-medium border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title={
            isKo
              ? `테마 설정: ${currentTheme.name} (한국의 사계 & Black & White)`
              : `Themes: ${currentTheme.name} (Korean Four Seasons & B&W)`
          }
          aria-label={isKo ? "테마 설정" : "Theme Settings"}
        >
          <span
            className="w-2.5 h-2.5 rounded-sm border border-white/25 shrink-0"
            style={{ backgroundColor: currentTheme.accentColor }}
          />
          <span>{isKo ? "테마 설정" : "Themes"}</span>
        </button>

        {/* Quick Brand Kit Manager Button */}
        <button
          id="nav-btn-brand-kit"
          onClick={() => modalCtx.openModal("brandKit")}
          className={`flex items-center space-x-1.5 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            slideCtx.activeBrandKitId
              ? "bg-white/[0.08] border-white/[0.16] text-white"
              : "bg-white/[0.03] hover:bg-white/[0.08] border-white/[0.08] text-slate-300 hover:text-white"
          }`}
          title={isKo ? "브랜드 키트 관리자" : "Brand Kit Manager"}
          aria-label={isKo ? "브랜드 키트 관리자" : "Brand Kit Manager"}
        >
          <Palette className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="hidden xl:inline">{isKo ? "브랜드 키트" : "Brand Kit"}</span>
        </button>

        <div className="w-px h-3.5 bg-white/[0.08] mx-0.5 shrink-0" />

        {/* Local Account & Auth Controls */}
        {auth.isAuthenticated ? (
          <>
            <button
              id="nav-btn-my-account"
              type="button"
              onClick={() => {
                auth.setAuthModalMode("account");
                modalCtx.openModal("auth");
              }}
              className="flex items-center space-x-1.5 px-2 py-1 rounded-md text-[11px] font-medium border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={`${isKo ? "내 계정" : "My Account"} (${auth.user?.displayName || ""} · @${auth.user?.username || ""})`}
              aria-label={isKo ? "내 계정" : "My Account"}
            >
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{isKo ? "내 계정" : "My Account"}</span>
            </button>
            <button
              id="nav-btn-logout"
              type="button"
              onClick={async () => {
                await auth.logout();
                slideCtx.triggerToast(isKo ? "로그아웃되었습니다." : "Signed out.");
              }}
              className="flex items-center space-x-1 px-2 py-1 rounded-md text-[11px] font-medium border border-white/[0.08] bg-white/[0.03] hover:bg-rose-500/15 hover:border-rose-500/35 text-slate-300 hover:text-rose-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={isKo ? "로그아웃" : "Sign Out"}
              aria-label={isKo ? "로그아웃" : "Sign Out"}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>{isKo ? "로그아웃" : "Sign Out"}</span>
            </button>
          </>
        ) : (
          <>
            <button
              id="nav-btn-create-account"
              type="button"
              onClick={() => {
                auth.setAuthModalMode("register");
                modalCtx.openModal("auth");
              }}
              className="flex items-center space-x-1 px-2 py-1 rounded-md text-[11px] font-medium border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={isKo ? "로컬 계정 만들기" : "Create Account"}
              aria-label={isKo ? "로컬 계정 만들기" : "Create Account"}
            >
              <UserPlus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{isKo ? "로컬 계정 만들기" : "Create Account"}</span>
            </button>
            <button
              id="nav-btn-login"
              type="button"
              onClick={() => {
                auth.setAuthModalMode("login");
                modalCtx.openModal("auth");
              }}
              className="flex items-center space-x-1 px-2 py-1 rounded-md text-[11px] font-medium border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={isKo ? "로그인" : "Sign In"}
              aria-label={isKo ? "로그인" : "Sign In"}
            >
              <LogIn className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{isKo ? "로그인" : "Sign In"}</span>
            </button>
          </>
        )}

        {/* Quick Web Publish & Embed Button */}
        <button
          id="nav-btn-publish"
          onClick={() => modalCtx.openModal("webPublish")}
          className="p-1.5 rounded-md bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-colors cursor-pointer border border-white/[0.08] shrink-0"
          title={isKo ? "웹 게시 및 임베드..." : "Publish to Web & Embed..."}
          aria-label={isKo ? "웹 게시 및 임베드" : "Publish to Web & Embed"}
        >
          <Globe className="w-3.5 h-3.5" />
        </button>

        {/* Quick Animation Timeline Button */}
        <button
          id="nav-btn-timeline"
          onClick={() => modalCtx.openModal("timelineAnimation")}
          className="p-1.5 rounded-md bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-colors cursor-pointer border border-white/[0.08] shrink-0"
          title={isKo ? "요소 등장 애니메이션 설정" : "Slide Component Animation"}
          aria-label={isKo ? "요소 등장 애니메이션 설정" : "Slide Component Animation"}
        >
          <Sliders className="w-3.5 h-3.5" />
        </button>

        {/* Start Presentation Button (Sole Dominant Primary CTA) */}
        <button
          id="nav-btn-start-presentation"
          onClick={onStartPresentation}
          className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold transition-colors shadow-sm cursor-pointer whitespace-nowrap shrink-0"
          title={isKo ? "발표 시작 (F5)" : "Start Presentation (F5)"}
          aria-label={isKo ? "발표 시작 (F5)" : "Start Presentation (F5)"}
        >
          <Play className="w-3 h-3 fill-current shrink-0" />
          <span className="hidden sm:inline">{isKo ? "발표" : "Present"}</span>
        </button>
      </div>
    </header>
  );
};
