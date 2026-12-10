import React, { useState, useEffect, useRef } from "react";
import { SlideProvider, useSlideContext } from "./context/SlideContext";
import { AuthProvider, useAuthContext } from "./context/AuthContext";
import { CollabProvider } from "./context/CollabContext";
import { ModalProvider, useModalContext } from "./context/ModalContext";
import { Navbar } from "./components/Navbar";
import { SlideCanvas } from "./components/SlideCanvas";
import { SlideEditor } from "./components/SlideEditor";
import { SlideHorizontalDock } from "./components/SlideHorizontalDock";
import { CanvasInsertBar } from "./components/canvas/CanvasInsertBar";
import { AnimationTimeline } from "./components/AnimationTimeline";
import { ModalContainer } from "./components/ModalContainer";
import { PresenterView } from "./components/PresenterView";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { useResizableSidebar } from "./utils/useResizableSidebar";
import { useUiTheme } from "./utils/uiTheme";
import {
  RefreshCw,
  Sparkles,
  Check,
  X,
} from "lucide-react";
import { Z_LAYERS } from "./utils/zLayers";
import { Button, IconButton } from "./components/ui/Button";

const SCRIPT_DRAWER_STORAGE_KEY = "ai_slide_script_drawer_open_v1";

function AppWorkspace({ onShowWelcome }: { onShowWelcome: () => void }) {
  const slideCtx = useSlideContext();
  const modalCtx = useModalContext();
  useUiTheme();

  const {
    slides,
    activeSlideIndex,
    activeSlide,
    setActiveSlideIndex,
    handleUpdateSlide,
    handleAddSlide,
    handleDuplicateSlide,
    handleDeleteSlide,
    handleMoveSlide,
    handleSelectTemplate,
    language,
    currentTheme,
    setCurrentTheme,
    displayedTheme,
    previewTheme,
    highlightedField,
    setHighlightedField,
    setSelectedOverlayId,
    setSelectedCanvasText,
    hoverTransition,
    setHoverTransition,
    canvasZoom,
    isAutoFit,
    recalculateAutoFit,
    viewportContainerRef,
    toastMessage,
    triggerToast,
    pendingDriveUpdate,
    setPendingDriveUpdate,
    setSlidesWithHistory,
    driveSyncConfig,
    setDriveSyncConfig,
    undo,
    redo,
  } = slideCtx;

  const [showLeftPanel, setShowLeftPanel] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = localStorage.getItem(SCRIPT_DRAWER_STORAGE_KEY);
      if (saved === "true") return true;
      if (saved === "false") return false;
    } catch {
      // Ignore storage error
    }
    return false;
  });

  const handleToggleLeftPanel = () => {
    setShowLeftPanel((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SCRIPT_DRAWER_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  // Resizable sidebar hook
  const {
    leftWidth,
    leftSidebarWidth,
    isDraggingLeft,
    handleLeftResizeStart,
    resetSidebarWidth,
  } = useResizableSidebar();

  const isKo = language === "ko";

  const handleResetSidebarWidths = () => {
    resetSidebarWidth();
    triggerToast(
      isKo
        ? "에디터 너비가 기본값(380px)으로 복원되었습니다."
        : "Editor width reset to default (380px)."
    );
  };

  // Dynamic responsive auto-fit
  useEffect(() => {
    if (!isAutoFit) return;
    recalculateAutoFit();

    if (!viewportContainerRef.current) return;
    const observer = new ResizeObserver(() => {
      if (isAutoFit) {
        recalculateAutoFit();
      }
    });
    observer.observe(viewportContainerRef.current);
    return () => observer.disconnect();
  }, [isAutoFit, recalculateAutoFit, leftWidth, showLeftPanel, viewportContainerRef]);

  // Track live text selections inside the slide canvas for AI Prompt Command Window
  useEffect(() => {
    const handleSelectionChange = () => {
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl?.closest('[data-ai-floating-window="true"]')) {
        return;
      }

      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !selection.rangeCount) {
        if (activeEl?.closest("#viewport-container") && activeEl.tagName.toLowerCase() !== "textarea") {
          setSelectedCanvasText(null);
        }
        return;
      }

      const selectedText = selection.toString().trim();
      if (!selectedText) return;

      const anchor = selection.anchorNode;
      const anchorEl = anchor instanceof HTMLElement ? anchor : anchor?.parentElement;
      if (!anchorEl?.closest("#viewport-container")) return;

      const fieldEl = anchorEl.closest("[data-field-type]");
      let detectedField = fieldEl?.getAttribute("data-field-type") || "text";
      const indexAttr = fieldEl?.getAttribute("data-field-index");
      const detectedIndex =
        indexAttr !== null && indexAttr !== undefined ? parseInt(indexAttr, 10) : undefined;

      if (detectedField === "text") {
        if (anchorEl.closest("h1, h2")) detectedField = "title";
        else if (anchorEl.closest("p")) detectedField = "subtitle";
      }

      if (activeSlide) {
        setSelectedCanvasText({
          text: selectedText,
          fieldType: detectedField,
          fieldIndex: detectedIndex,
          slideId: activeSlide.id,
          capturedAt: Date.now(),
        });
      }
    };

    document.addEventListener("selectionchange", handleSelectionChange);
    return () => document.removeEventListener("selectionchange", handleSelectionChange);
  }, [activeSlide?.id, setSelectedCanvasText]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || "").toLowerCase();
      const isInputActive =
        activeTag === "input" ||
        activeTag === "textarea" ||
        (document.activeElement as HTMLElement)?.isContentEditable;

      if (e.key === "F5") {
        e.preventDefault();
        modalCtx.openModal("presentation");
        return;
      }
      if (e.key === "F1") {
        e.preventDefault();
        modalCtx.openModal("shortcuts");
        return;
      }
      if ((e.key === "?" || (e.shiftKey && e.key === "/")) && !isInputActive) {
        e.preventDefault();
        modalCtx.toggleModal("shortcuts");
        return;
      }

      const isMac = typeof window !== "undefined" && navigator.platform.toUpperCase().indexOf("MAC") >= 0;
      const isModifierPressed = isMac ? e.metaKey : e.ctrlKey;

      if (isModifierPressed) {
        if (e.key === "\\") {
          e.preventDefault();
          handleToggleLeftPanel();
          return;
        }
        if (e.key.toLowerCase() === "k") {
          e.preventDefault();
          modalCtx.toggleModal("aiPromptBar");
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          modalCtx.openModal("presentation");
          return;
        }
        if (e.key.toLowerCase() === "h") {
          e.preventDefault();
          modalCtx.openModal("history");
          return;
        }
        if (e.key.toLowerCase() === "p") {
          e.preventDefault();
          modalCtx.openModal("pdfExport");
          return;
        }
        if (e.key.toLowerCase() === "z") {
          e.preventDefault();
          if (e.shiftKey) {
            const res = redo();
            if (res) {
              triggerToast(
                isKo
                  ? `[${res.action || "작업"}] 다시 실행`
                  : `Redid: ${res.action || "Action"}`
              );
            }
          } else {
            const res = undo();
            if (res) {
              triggerToast(
                isKo
                  ? `[${res.action || "작업"}] 실행 취소`
                  : `Undid: ${res.action || "Action"}`
              );
            }
          }
        } else if (e.key.toLowerCase() === "y") {
          e.preventDefault();
          const res = redo();
          if (res) {
            triggerToast(
              isKo
                ? `[${res.action || "작업"}] 다시 실행`
                : `Redid: ${res.action || "Action"}`
            );
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalCtx, undo, redo, triggerToast, isKo]);

  return (
    <div className="w-screen h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden font-sans select-none relative transition-colors duration-150">
      {/* Unified Single Top Bar */}
      <div className="no-print">
        <Navbar
          showLeftPanel={showLeftPanel}
          onToggleLeftPanel={handleToggleLeftPanel}
          onShowWelcome={onShowWelcome}
        />
      </div>

      {/* Main Canvas-First Workspace with Collapsible Script Drawer */}
      <div className="flex-1 flex overflow-hidden relative no-print bg-[var(--bg-canvas)]">
        {/* Collapsible Script Drawer */}
        {showLeftPanel && activeSlide && (
          <SlideEditor
            slide={activeSlide}
            language={language}
            onUpdateSlide={(updated, immediate, desc) => handleUpdateSlide(updated, immediate ?? false, desc)}
            onUpdateAllSlides={(newSlides) =>
              setSlidesWithHistory(
                newSlides,
                isKo ? "AI 레이아웃 생성" : "AI Layout Generation",
                activeSlideIndex,
                true
              )
            }
            onSyncMarkdownToSlides={(newSlides) =>
              setSlidesWithHistory(
                newSlides,
                isKo ? "마크다운 편집" : "Markdown Edit",
                activeSlideIndex,
                false
              )
            }
            slides={slides}
            activeSlideIndex={activeSlideIndex}
            onSelectSlide={setActiveSlideIndex}
            onAddSlide={() => modalCtx.openModal("addSlide")}
            onDuplicateSlide={handleDuplicateSlide}
            onDeleteSlide={handleDeleteSlide}
            onMoveSlide={handleMoveSlide}
            onSelectTemplate={handleSelectTemplate}
            width={leftSidebarWidth}
            theme={currentTheme}
            onUpdateTheme={setCurrentTheme}
            highlightedField={highlightedField}
            onHighlightedFieldChange={setHighlightedField}
            onHoverTransition={setHoverTransition}
            onCloseDrawer={handleToggleLeftPanel}
          />
        )}

        {/* Hairline Resizer Splitter */}
        {showLeftPanel && activeSlide && (
          <div
            onMouseDown={handleLeftResizeStart}
            onDoubleClick={handleResetSidebarWidths}
            className={`w-1 hover:w-1.5 -ml-0.5 ${Z_LAYERS.floating} cursor-col-resize select-none flex items-center justify-center group relative transition-colors ${
              isDraggingLeft ? "bg-[var(--accent-solid)]" : "bg-transparent hover:bg-[var(--accent-tint)]"
            }`}
            title={
              isKo
                ? "드래그하여 패널 너비 조절 (더블클릭 초기화)"
                : "Drag to resize panel (double-click to reset)"
            }
          >
            <div
              className={`w-0.5 rounded-full transition-all ${
                isDraggingLeft
                  ? "bg-white h-12"
                  : "bg-[var(--border-strong)] group-hover:bg-[var(--accent-ink)] group-hover:h-8 h-4"
              }`}
            />
          </div>
        )}

        {/* Center 16:9 Interactive Slide Viewport */}
        <main className="flex-1 bg-[var(--bg-canvas)] flex flex-col overflow-hidden relative">
          <div
            ref={viewportContainerRef}
            id="viewport-container"
            className="flex-1 overflow-auto flex flex-col items-center justify-center p-5 sm:p-10 relative bg-editorial-stage"
          >
            {/* Live Theme Preview Banner */}
            {previewTheme && (
              <div className={`absolute top-3 left-1/2 transform -translate-x-1/2 ${Z_LAYERS.floating} pointer-events-none animate-fadeIn`}>
                <div className="px-3 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_4px_12px_-4px_rgba(17,24,39,0.08)] flex items-center space-x-2 text-xs text-[var(--text-primary)]">
                  <span
                    className="w-2.5 h-2.5 rounded-sm border border-[var(--border-strong)]"
                    style={{ backgroundColor: previewTheme.accentColor }}
                  />
                  <span>
                    {isKo ? "테마 미리보기:" : "Theme Preview:"}{" "}
                    <strong className="font-semibold text-[var(--accent-ink)]">
                      {previewTheme.name.replace(/\s*\(.*?\)\s*$/, "")}
                    </strong>
                  </span>
                </div>
              </div>
            )}

            {/* 16:9 Slide Stage Frame */}
            <div
              className="w-full max-w-5xl aspect-video transition-transform duration-150 relative rounded-xl overflow-hidden shadow-[0_8px_30px_-8px_rgba(17,24,39,0.08)] dark:shadow-[0_16px_48px_-12px_rgba(0,0,0,0.65)] ring-1 ring-[var(--border-hairline)] flex items-center justify-center bg-[var(--bg-surface)] antialiased"
              style={{
                transform: `scale(${canvasZoom / 100})`,
                transformOrigin: "center center",
                fontFamily: "'Plus Jakarta Sans', 'Pretendard Variable', sans-serif",
                WebkitFontSmoothing: "antialiased",
                MozOsxFontSmoothing: "grayscale",
              }}
            >
              {activeSlide && (
                <SlideCanvas
                  slide={(() => {
                    const baseSlide =
                      slideCtx.previewBuildInStep !== undefined &&
                      activeSlide.buildInConfig?.enabled === false
                        ? {
                            ...activeSlide,
                            buildInConfig: {
                              animation: "slide-up" as const,
                              staggerDelay: 0.2,
                              sequenceMode: "click" as const,
                              ...activeSlide.buildInConfig,
                              enabled: true,
                            },
                          }
                        : activeSlide;
                    return previewTheme
                      ? {
                          ...baseSlide,
                          themeOverride: undefined,
                          customBg: undefined,
                          customAccentColor: undefined,
                          customAccentSecondary: undefined,
                          customBadgeBg: undefined,
                          customBadgeText: undefined,
                        }
                      : baseSlide;
                  })()}
                  language={language}
                  theme={displayedTheme}
                  totalSlides={slides.length}
                  currentSlideIndex={activeSlideIndex}
                  onEditField={(field, val) =>
                    handleUpdateSlide(
                      { ...activeSlide, [field]: val },
                      false,
                      isKo
                        ? `슬라이드 ${activeSlideIndex + 1} 편집`
                        : `Slide ${activeSlideIndex + 1} ${field} edit`
                    )
                  }
                  highlightedField={highlightedField}
                  buildInStep={slideCtx.previewBuildInStep}
                  previewTransition={hoverTransition}
                  onCanvasElementClick={(field, idx) => {
                    setHighlightedField(idx !== undefined ? `${field}-${idx}` : field);
                    setSelectedOverlayId(null);
                  }}
                  onUpdateSlide={(updated, pushHistory, actionName) =>
                    handleUpdateSlide(updated, pushHistory ?? false, actionName)
                  }
                  onHighlightedFieldChange={setHighlightedField}
                  onClearTextSelection={() => setSelectedCanvasText(null)}
                  onLanguageChange={slideCtx.setLanguage}
                  selectedOverlayId={slideCtx.selectedOverlayId}
                  onSelectOverlayId={slideCtx.setSelectedOverlayId}
                  connectorDraft={slideCtx.connectorDraft}
                  onSetConnectorDraft={slideCtx.setConnectorDraft}
                />
              )}
            </div>
          </div>

          {/* Floating Editorial Object Insert & Layout Rail */}
          <CanvasInsertBar />

          {/* Collapsible Animation Timeline Studio Drawer */}
          <AnimationTimeline />

          {/* Minimal Bottom Slide Strip Dock */}
          <SlideHorizontalDock
            slides={slides}
            activeSlideIndex={activeSlideIndex}
            onSelectSlide={setActiveSlideIndex}
            onAddSlide={() => modalCtx.openModal("addSlide")}
            onDuplicateSlide={handleDuplicateSlide}
            onDeleteSlide={handleDeleteSlide}
            onMoveSlide={handleMoveSlide}
            language={language}
          />
        </main>
      </div>

      {/* Floating Action Feedback Toast / PowerPoint Export Progress Toast */}
      {slideCtx.pptxExportProgress ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-28 left-1/2 transform -translate-x-1/2 ${Z_LAYERS.toast} animate-fadeIn pointer-events-none`}
        >
          <div className="px-4 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_6px_20px_-4px_rgba(17,24,39,0.09)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)] text-xs font-medium text-[var(--text-primary)] flex items-center space-x-3">
            <div className="w-3.5 h-3.5 rounded-full border-2 border-[var(--accent-ink)] border-t-transparent animate-spin shrink-0" />
            <span className="whitespace-nowrap">{slideCtx.pptxExportProgress.message}</span>
            <span className="text-[11px] font-mono tabular-nums text-[var(--accent-ink)] shrink-0">
              {slideCtx.pptxExportProgress.current}/{slideCtx.pptxExportProgress.total}
            </span>
          </div>
        </div>
      ) : toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-28 left-1/2 transform -translate-x-1/2 ${Z_LAYERS.toast} animate-fadeIn pointer-events-none`}
        >
          <div className="px-3.5 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_4px_16px_-4px_rgba(17,24,39,0.08)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)] text-xs font-medium text-[var(--text-primary)] flex items-center space-x-2">
            <span>{toastMessage}</span>
          </div>
        </div>
      ) : null}

      {/* Floating Pending Drive Update Banner */}
      {pendingDriveUpdate && (
        <div className={`fixed top-12 left-1/2 transform -translate-x-1/2 ${Z_LAYERS.floatingWindow} animate-slideDown max-w-lg w-full px-4`}>
          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_8px_24px_-6px_rgba(17,24,39,0.09)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)] rounded-lg p-3.5 flex items-center justify-between text-xs">
            <div className="min-w-0">
              <div className="font-semibold text-[var(--text-primary)]">
                {isKo ? "Google Drive 동기화 알림" : "Google Drive Update"}
              </div>
              <div className="text-[var(--text-muted)] mt-0.5 truncate">
                {isKo
                  ? `"${pendingDriveUpdate.fileName}"에 원격 수정사항이 감지되었습니다.`
                  : `Remote changes detected in "${pendingDriveUpdate.fileName}".`}
              </div>
            </div>
            <div className="flex items-center space-x-2 ml-3 shrink-0">
              <Button
                variant="primary"
                size="sm"
                icon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={() => {
                  setSlidesWithHistory(
                    pendingDriveUpdate.slides,
                    isKo
                      ? `Google Drive [${pendingDriveUpdate.fileName}] 변경사항 반영`
                      : `Synced Google Drive [${pendingDriveUpdate.fileName}]`,
                    activeSlideIndex,
                    true
                  );
                  const updatedConfig = {
                    ...driveSyncConfig,
                    lastModifiedTime: pendingDriveUpdate.modifiedTime,
                    lastSyncedAt: Date.now(),
                  };
                  setDriveSyncConfig(updatedConfig);
                  setPendingDriveUpdate(null);
                  triggerToast(
                    isKo
                      ? `"${pendingDriveUpdate.fileName}" 변경사항이 반영되었습니다.`
                      : `Applied updates from "${pendingDriveUpdate.fileName}".`
                  );
                }}
              >
                {isKo ? "지금 반영하기" : "Apply Now"}
              </Button>
              <Button
                variant="subtle"
                size="sm"
                onClick={() => setPendingDriveUpdate(null)}
              >
                {isKo ? "닫기" : "Dismiss"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Intranet RAG Auto-Pilot Diff & Recommendation Banner */}
      {slideCtx.showRagBanner && slideCtx.ragSuggestions.filter((s) => !s.applied).length > 0 && (
        <div className={`fixed top-12 left-1/2 transform -translate-x-1/2 ${Z_LAYERS.floatingWindow} animate-slideDown max-w-2xl w-full px-4 select-none`}>
          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_8px_24px_-6px_rgba(17,24,39,0.09)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)] rounded-lg p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent-tint)] flex items-center justify-center text-[var(--accent-ink)] shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[var(--text-primary)] tracking-tight">
                    {isKo
                      ? "최신 참조 문서 수치 변경이 감지되었습니다."
                      : "Latest source document data detected."}
                  </span>
                  <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                  <span className="text-[var(--accent-ink)] font-medium tabular-nums">
                    {isKo
                      ? `${
                          new Set(
                            slideCtx.ragSuggestions.filter((s) => !s.applied).map((s) => s.slideIndex)
                          ).size
                        }개 슬라이드`
                      : `${
                          new Set(
                            slideCtx.ragSuggestions.filter((s) => !s.applied).map((s) => s.slideIndex)
                          ).size
                        } slides updated`}
                  </span>
                </div>
                {slideCtx.ragSourceDocumentTitle && (
                  <div className="text-[var(--text-muted)] text-[11px] truncate max-w-md mt-0.5">
                    {isKo ? "출처:" : "Source:"} {slideCtx.ragSourceDocumentTitle}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
              <Button
                variant="primary"
                size="sm"
                onClick={() => modalCtx.openModal("ragDiffReview")}
              >
                {isKo ? "검토 및 적용" : "Review & Apply"}
              </Button>

              <Button
                variant="subtle"
                size="sm"
                icon={<Check className="w-3.5 h-3.5 text-[var(--text-secondary)]" />}
                onClick={() => slideCtx.applyAllRagPatches()}
                title={
                  isKo
                    ? "실행 취소가 지원되는 원클릭 일괄 업데이트"
                    : "Single-click batch update all fields with full Undo support"
                }
              >
                {isKo ? "전체 적용" : "Apply All"} (
                {slideCtx.ragSuggestions.filter((s) => !s.applied).length})
              </Button>

              <IconButton
                size="xs"
                onClick={() => slideCtx.dismissRagBanner()}
                title={isKo ? "닫기" : "Dismiss"}
                aria-label={isKo ? "배너 닫기" : "Dismiss banner"}
              >
                <X className="w-3.5 h-3.5" />
              </IconButton>
            </div>
          </div>
        </div>
      )}

      {/* All Presentation & Tooling Modals (Zero Props Drilling) */}
      <ModalContainer />
    </div>
  );
}

function StandalonePresenterWindow() {
  const { slides, displayedTheme, language, activeSlideIndex } = useSlideContext();
  useUiTheme();
  const params =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const sessionId = params?.get("session") || "default";

  return (
    <div className="w-screen h-screen overflow-hidden bg-[var(--bg-canvas)]">
      <PresenterView
        slides={slides}
        theme={displayedTheme}
        language={language}
        sessionId={sessionId}
        mode="window"
        initialIndex={activeSlideIndex}
      />
    </div>
  );
}

function AppEntryGate() {
  const auth = useAuthContext();
  useUiTheme();
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    const params = new URLSearchParams(window.location.search);
    if (params.has("slideIndex") || params.has("theme")) {
      return false;
    }
    return true;
  });

  const prevAuthRef = useRef<boolean>(auth.isAuthenticated);
  useEffect(() => {
    if (!prevAuthRef.current && auth.isAuthenticated) {
      setShowWelcome(false);
    }
    prevAuthRef.current = auth.isAuthenticated;
  }, [auth.isAuthenticated]);

  if (showWelcome) {
    return (
      <>
        <WelcomeScreen onEnterGuestMode={() => setShowWelcome(false)} />
        <ModalContainer />
      </>
    );
  }

  return <AppWorkspace onShowWelcome={() => setShowWelcome(true)} />;
}

export default function App() {
  const isPresenterWindow =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("presenter") === "1";

  return (
    <AuthProvider>
      <SlideProvider>
        <CollabProvider>
          <ModalProvider>
            {isPresenterWindow ? <StandalonePresenterWindow /> : <AppEntryGate />}
          </ModalProvider>
        </CollabProvider>
      </SlideProvider>
    </AuthProvider>
  );
}
