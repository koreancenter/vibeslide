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
} from "lucide-react";
import { useCollabContext } from "../context/CollabContext";
import { useAuthContext } from "../context/AuthContext";
import { Language, PresentationTheme, SlideData, DriveSyncConfig, SlideLayout, SlideTransition } from "../types";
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

type MenuType = "file" | "edit" | "ai" | "help" | "share" | "lang" | null;

export const Navbar: React.FC<NavbarProps> = (props) => {
  const slideCtx = useSlideContext();
  const modalCtx = useModalContext();
  const collab = useCollabContext();
  const auth = useAuthContext();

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

      {/* Left: Left-Panel Toggle, App Brand, Menus & Quiet Save Status */}
      <div className="flex items-center space-x-1 min-w-0">
        <button
          id="nav-btn-toggle-left-panel"
          type="button"
          onClick={onToggleLeftPanel}
          className={`p-1.5 rounded-md transition-colors cursor-pointer shrink-0 ${
            showLeftPanel
              ? "text-slate-100 bg-white/[0.08]"
              : "text-slate-400 hover:text-white hover:bg-white/[0.06]"
          }`}
          title={isKo ? "편집 패널 열기/닫기" : "Toggle Left Panel"}
          aria-label={isKo ? "편집 패널 열기/닫기" : "Toggle Left Panel"}
        >
          <PanelLeft className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center px-2 py-1 text-slate-100 font-semibold text-xs tracking-tight border-r border-white/[0.08] pr-3 mr-1 whitespace-nowrap shrink-0">
          <span>{isKo ? "AI 슬라이드 빌더" : "AI Slide Builder"}</span>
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
                <span className="text-[10px] text-blue-400 font-mono">{isKo ? "웹" : "Web"}</span>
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
            <div className="absolute top-full left-0 mt-1 w-64 bg-[#121620] border border-white/[0.1] rounded-lg shadow-2xl py-1.5 z-50 text-slate-300 font-sans animate-fadeIn">
              {/* Group 1: AI Creation & Editing */}
              <div className="px-3 py-1 text-[10px] font-medium text-slate-500">
                {isKo ? "AI 생성 및 편집" : "AI Generation & Editing"}
              </div>
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("aiPromptBar"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer text-slate-100 font-medium"
              >
                <span>{isKo ? "통합 AI 프롬프트..." : "Universal AI Prompt..."}</span>
                <span className="text-[10px] text-slate-400 font-mono">⌘K</span>
              </button>
              <button
                onClick={() => closeAndRun(onApplySuggestion)}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "AI 개선 제안 적용" : "Apply AI Improvements"}</span>
              </button>
              <button
                onClick={() => closeAndRun(onOpenBatchTranslate)}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "전체 슬라이드 번역..." : "Batch Translate Slides..."}</span>
                <span className="text-[10px] text-slate-400 font-mono">{isKo ? "한↔인니" : "KO↔ID"}</span>
              </button>

              <div className="my-1.5 border-t border-white/[0.08]" />

              {/* Group 2: Governance & Brand Knowledge */}
              <div className="px-3 py-1 text-[10px] font-medium text-slate-500">
                {isKo ? "브랜드 및 문서 동기화" : "Brand & Document Sync"}
              </div>
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("ragDiffReview"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "사내 RAG 수치 검토..." : "RAG Numeric Diff..."}</span>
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
                <span>{isKo ? "디자인 거버넌스..." : "Design Constitution..."}</span>
                <span className="text-[10px] text-slate-400 font-mono">
                  {slideCtx.constitution?.enabled ? (isKo ? "사용" : "ON") : (isKo ? "해제" : "OFF")}
                </span>
              </button>
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("brandKit"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "브랜드 키트 관리..." : "Brand Kit Manager..."}</span>
                <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                  {slideCtx.activeBrandKitId ? (isKo ? "적용" : "ON") : `${slideCtx.brandKits.length}`}
                </span>
              </button>

              <div className="my-1.5 border-t border-white/[0.08]" />

              {/* Group 3: Design, Motion & Model Engine */}
              <div className="px-3 py-1 text-[10px] font-medium text-slate-500">
                {isKo ? "슬라이드 디자인 및 엔진" : "Design, Motion & Engine"}
              </div>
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
                  <span>{isKo ? "AI 디자인 테마 추천" : "AI Recommend Theme"}</span>
                </button>
              )}
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("themeSettings"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "테마 설정 (한국의 사계 & 흑백)..." : "Themes (Four Seasons & B&W)..."}</span>
              </button>
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("timelineAnimation"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "요소 등장 애니메이션..." : "Animation Timeline..."}</span>
                <span className="text-[10px] text-slate-400 font-mono">{isKo ? "모션" : "Motion"}</span>
              </button>
              <button
                onClick={() => closeAndRun(() => modalCtx.openModal("aiSettings"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span>{isKo ? "AI 모델 & 로컬 엔진 설정..." : "AI Model & Ollama Settings..."}</span>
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
                <div className="font-semibold text-slate-200">{isKo ? "AI 슬라이드 빌더" : "AI Slide Builder"}</div>
                <div>v1.0.0</div>
              </div>
            </div>
          )}
        </div>
        {/* Quiet Boxless Save Status */}
        <div
          id="nav-status-save"
          className="hidden md:flex items-center space-x-1 pl-2 ml-1 border-l border-white/[0.06] text-[11px] text-slate-500 select-none shrink-0 whitespace-nowrap"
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
              <RefreshCw className="w-3 h-3 text-blue-400 animate-spin" />
              <span className="text-blue-400">{isKo ? "저장 중" : "Saving"}</span>
            </>
          )}
          {saveStatus === "saved" && (
            <>
              <Check className="w-3 h-3 text-slate-500" />
              <span>{isKo ? "저장됨" : "Saved"}</span>
            </>
          )}
          {saveStatus === "error" && (
            <>
              <RefreshCw className="w-3 h-3 text-rose-400" />
              <span className="text-rose-400">{isKo ? "오류" : "Error"}</span>
            </>
          )}
        </div>
      </div>

      {/* Right: Focused Core Actions (Lang · Themes · Account · Share · Present) */}
      <div className="flex items-center space-x-1.5 shrink-0">
        {/* Conditional RAG Diff Alert */}
        {slideCtx.ragSuggestions.filter((s) => !s.applied).length > 0 && (
          <button
            id="nav-btn-rag-diff-pill"
            type="button"
            onClick={() => modalCtx.openModal("ragDiffReview")}
            className="flex items-center space-x-1 px-2 py-1 bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/40 rounded-md text-blue-200 transition-colors cursor-pointer text-[11px] font-medium whitespace-nowrap shrink-0 tabular-nums"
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

        {/* Language Settings Selector (System Sync / Korean / English) */}
        <div className="relative">
          <button
            type="button"
            id="nav-btn-lang-toggle"
            onClick={() => handleMenuClick("lang")}
            className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              openMenu === "lang"
                ? "bg-white/[0.1] border-white/[0.16] text-white"
                : "bg-white/[0.03] hover:bg-white/[0.08] border-white/[0.08] text-slate-200 hover:text-white"
            }`}
            title={
              isKo
                ? "화면 언어 설정 (운영체제/브라우저 연동 · 한국어 · 영어)"
                : "Language Settings (OS/Browser Sync · Korean · English)"
            }
            aria-label={isKo ? "화면 언어 설정" : "Language Settings"}
            aria-expanded={openMenu === "lang"}
          >
            <Globe className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span>
              {slideCtx.languagePreference === "system"
                ? isKo
                  ? `시스템 (${slideCtx.systemDetectedLanguage === "ko" ? "한국어" : slideCtx.systemDetectedLanguage.toUpperCase()})`
                  : `System (${slideCtx.systemDetectedLanguage === "ko" ? "KO" : slideCtx.systemDetectedLanguage.toUpperCase()})`
                : slideCtx.languagePreference === "ko"
                ? "한국어"
                : "English"}
            </span>
            <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
          </button>

          {openMenu === "lang" && (
            <div
              id="nav-lang-menu"
              className="absolute top-full right-0 mt-1 w-64 bg-[#121620] border border-white/[0.1] rounded-lg shadow-2xl py-1.5 z-50 text-slate-300 font-sans animate-fadeIn"
            >
              <div className="px-3 py-1 text-[10px] font-medium text-slate-500">
                {isKo ? "언어 설정 선택" : "Display Language"}
              </div>
              <button
                id="nav-btn-lang-system"
                type="button"
                onClick={() =>
                  closeAndRun(() => {
                    slideCtx.setLanguagePreference("system");
                    if (props.onLanguageChange) {
                      props.onLanguageChange(slideCtx.systemDetectedLanguage);
                    }
                  })
                }
                className={`w-full text-left px-3 py-2 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer ${
                  slideCtx.languagePreference === "system" ? "bg-blue-600/15 text-white" : ""
                }`}
              >
                <span className="flex items-start space-x-2 min-w-0">
                  <Monitor className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <span className="flex flex-col min-w-0">
                    <span className="font-medium truncate">
                      {isKo ? "운영체제/브라우저 기본 설정 연동" : "Sync with OS / Browser Default"}
                    </span>
                    <span className="text-[10px] text-slate-400 truncate">
                      {isKo
                        ? `현재 감지됨: ${
                            slideCtx.systemDetectedLanguage === "ko"
                              ? "한국어"
                              : slideCtx.systemDetectedLanguage === "ja"
                              ? "일본어"
                              : slideCtx.systemDetectedLanguage === "id"
                              ? "인도네시아어"
                              : "영어"
                          }`
                        : `Detected: ${slideCtx.systemDetectedLanguage.toUpperCase()}`}
                    </span>
                  </span>
                </span>
                {slideCtx.languagePreference === "system" && (
                  <Check className="w-3.5 h-3.5 text-blue-400 shrink-0 ml-2" />
                )}
              </button>

              <button
                id="nav-btn-lang-ko"
                type="button"
                onClick={() =>
                  closeAndRun(() => {
                    slideCtx.setLanguagePreference("ko");
                    if (props.onLanguageChange) props.onLanguageChange("ko");
                  })
                }
                className={`w-full text-left px-3 py-2 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer ${
                  slideCtx.languagePreference === "ko" ? "bg-blue-600/15 text-white" : ""
                }`}
              >
                <span className="flex items-center space-x-2">
                  <span className="text-[10px] font-mono px-1 py-0.5 rounded bg-white/[0.08] text-slate-300">
                    KO
                  </span>
                  <span className="font-medium">한국어</span>
                </span>
                {slideCtx.languagePreference === "ko" && (
                  <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                )}
              </button>

              <button
                id="nav-btn-lang-en"
                type="button"
                onClick={() =>
                  closeAndRun(() => {
                    slideCtx.setLanguagePreference("en");
                    if (props.onLanguageChange) props.onLanguageChange("en");
                  })
                }
                className={`w-full text-left px-3 py-2 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer ${
                  slideCtx.languagePreference === "en" ? "bg-blue-600/15 text-white" : ""
                }`}
              >
                <span className="flex items-center space-x-2">
                  <span className="text-[10px] font-mono px-1 py-0.5 rounded bg-white/[0.08] text-slate-300">
                    EN
                  </span>
                  <span className="font-medium">{isKo ? "영어 (English)" : "English"}</span>
                </span>
                {slideCtx.languagePreference === "en" && (
                  <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                )}
              </button>
            </div>
          )}
        </div>

        {/* Theme Settings Button (Korean Four Seasons & Black & White) */}
        <button
          id="nav-btn-theme-settings"
          type="button"
          onClick={() => modalCtx.openModal("themeSettings")}
          className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title={
            isKo
              ? `테마 설정: ${currentTheme.name} (한국의 사계 & 흑백)`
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
              className="flex items-center space-x-1.5 px-2 py-1 rounded-md text-[11px] font-medium hover:bg-white/[0.07] text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
              className="flex items-center space-x-1 px-2 py-1 rounded-md text-[11px] font-medium hover:bg-rose-500/15 text-slate-400 hover:text-rose-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
              className="flex items-center space-x-1 px-2 py-1 rounded-md text-[11px] font-medium hover:bg-white/[0.07] text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
              className="flex items-center space-x-1 px-2 py-1 rounded-md text-[11px] font-medium hover:bg-white/[0.07] text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={isKo ? "로그인" : "Sign In"}
              aria-label={isKo ? "로그인" : "Sign In"}
            >
              <LogIn className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{isKo ? "로그인" : "Sign In"}</span>
            </button>
          </>
        )}

        <div className="w-px h-3.5 bg-white/[0.08] mx-0.5 shrink-0" />

        {/* Unified Share / Collaborate / Publish / Drive Dropdown */}
        <div className="relative">
          <button
            id="nav-btn-share-menu"
            type="button"
            onClick={() => handleMenuClick("share")}
            className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              openMenu === "share"
                ? "bg-white/[0.1] border-white/[0.16] text-white"
                : "bg-white/[0.03] hover:bg-white/[0.08] border-white/[0.08] text-slate-200 hover:text-white"
            }`}
            title={isKo ? "공유, 실시간 협업, 웹 게시 및 Drive 동기화" : "Share, Live Collaboration, Web Publish & Drive Sync"}
            aria-label={isKo ? "공유 메뉴" : "Share Menu"}
          >
            {(collab.isConnected || driveSyncConfig?.isConnected) && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            )}
            <Share2 className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span>{isKo ? "공유" : "Share"}</span>
            {collab.users.length > 0 && (
              <span className="text-[10px] font-mono tabular-nums text-blue-300">
                {collab.users.length + 1}
              </span>
            )}
            <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
          </button>

          {openMenu === "share" && (
            <div className="absolute top-full right-0 mt-1 w-64 bg-[#121620] border border-white/[0.1] rounded-lg shadow-2xl py-1.5 z-50 text-slate-300 font-sans animate-fadeIn">
              <button
                id="nav-btn-collab"
                type="button"
                onClick={() => closeAndRun(() => modalCtx.openModal("collab"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span className="flex items-center space-x-2">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>{isKo ? "실시간 협업..." : "Live Collaboration..."}</span>
                </span>
                <span className="flex items-center space-x-1.5 text-[10px] font-mono tabular-nums text-slate-400">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      collab.isConnected ? "bg-emerald-400" : "bg-slate-500"
                    }`}
                  />
                  <span>{collab.users.length + 1}</span>
                </span>
              </button>

              <button
                id="nav-btn-publish"
                type="button"
                onClick={() => closeAndRun(() => modalCtx.openModal("webPublish"))}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span className="flex items-center space-x-2">
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  <span>{isKo ? "웹 게시 및 임베드..." : "Publish to Web & Embed..."}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => closeAndRun(onShare)}
                className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span className="flex items-center space-x-2">
                  <Link2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>{isKo ? "공유 링크 복사" : "Copy Share Link"}</span>
                </span>
              </button>

              {onOpenDriveSync && (
                <>
                  <div className="my-1 border-t border-white/[0.08]" />
                  <button
                    id="nav-btn-drivesync"
                    type="button"
                    onClick={() => closeAndRun(onOpenDriveSync)}
                    className="w-full text-left px-3 py-1.5 hover:bg-white/[0.07] hover:text-white flex items-center justify-between text-xs transition-colors cursor-pointer"
                  >
                    <span className="flex items-center space-x-2">
                      <Cloud className="w-3.5 h-3.5 text-slate-400" />
                      <span>{isKo ? "Google Drive 동기화..." : "Google Drive Sync..."}</span>
                    </span>
                    {driveSyncConfig?.isConnected && (
                      <span className="text-[10px] text-emerald-400 font-medium">
                        {isKo ? "연결됨" : "On"}
                      </span>
                    )}
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Start Presentation Button (Sole Dominant Primary CTA) */}
        <button
          id="nav-btn-start-presentation"
          onClick={onStartPresentation}
          className="flex items-center space-x-1.5 px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold transition-colors shadow-sm cursor-pointer whitespace-nowrap shrink-0"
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
