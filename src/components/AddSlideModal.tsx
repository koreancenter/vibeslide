import React, { useState } from "react";
import { Bookmark, LayoutGrid, Plus } from "lucide-react";
import { SlideLayout } from "../types";
import { useModalContext } from "../context/ModalContext";
import { useSlideContext } from "../context/SlideContext";
import {
  SLIDE_LAYOUT_OPTIONS,
  renderLayoutMiniWireframe,
} from "./editor/wireframeHelpers";
import { TemplateLibrary } from "./TemplateLibrary";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalShell } from "./ui/ModalShell";

export const AddSlideModal: React.FC = () => {
  const modalCtx = useModalContext();
  const { handleAddSlide, customTemplates, language } = useSlideContext();

  const isOpen = modalCtx.isModalOpen("addSlide");
  const isKo = language === "ko";
  const [activeTab, setActiveTab] = useState<"layouts" | "templates">("layouts");

  const handleInsertLayout = (layout: SlideLayout) => {
    handleAddSlide(layout);
    modalCtx.closeModal("addSlide");
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => modalCtx.closeModal("addSlide")}
      size="3xl"
      height="lg"
      ariaLabel={isKo ? "새 슬라이드 추가" : "Add New Slide"}
    >
        {/* Standardized Header */}
        <ModalHeader
          icon={LayoutGrid}
          title={isKo ? "새 슬라이드 추가" : "Add New Slide"}
          helpText={
            isKo
              ? "새 슬라이드에 적용할 16:9 표준 레이아웃을 선택하거나 저장한 개인 템플릿을 바로 삽입할 수 있습니다."
              : "Choose a preset 16:9 layout or insert one of your saved custom slide templates."
          }
          helpAriaLabel={isKo ? "도움말" : "Help"}
          closeAriaLabel={isKo ? "새 슬라이드 추가 창 닫기" : "Close Add Slide Modal"}
          onClose={() => modalCtx.closeModal("addSlide")}
          actions={
            <div className="flex items-center gap-1 p-1 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-lg">
              <button
                type="button"
                id="tab-add-slide-layouts"
                onClick={() => setActiveTab("layouts")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === "layouts"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{isKo ? "표준 레이아웃" : "Standard Layouts"}</span>
              </button>

              <button
                type="button"
                id="tab-add-slide-templates"
                onClick={() => setActiveTab("templates")}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === "templates"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>
                  {isKo
                    ? `내 템플릿 (${customTemplates.length})`
                    : `My Templates (${customTemplates.length})`}
                </span>
              </button>
            </div>
          }
        />

        {/* Body */}
        <ModalBody>
          {activeTab === "layouts" ? (
            <div className="space-y-4">
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => handleInsertLayout("cards-3")}
                  className="px-3 py-1.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--hover-surface)] border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isKo ? "빠른 빈 슬라이드" : "Quick Blank Slide"}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {SLIDE_LAYOUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleInsertLayout(opt.id)}
                    className="text-left p-3.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--hover-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-solid)] transition cursor-pointer flex flex-col gap-3 group"
                  >
                    <div className="w-full py-2.5 flex items-center justify-center text-[var(--text-secondary)] group-hover:text-[var(--accent-ink)] transition">
                      {renderLayoutMiniWireframe(opt.id, true)}
                    </div>
                    <div className="min-w-0 pt-2 border-t border-[var(--border-hairline)]">
                      <div className="text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-ink)] truncate transition">
                        {isKo ? opt.labelKo : opt.label}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                        {isKo ? opt.categoryKo : opt.category}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <TemplateLibrary onInserted={() => modalCtx.closeModal("addSlide")} />
          )}
        </ModalBody>
    </ModalShell>
  );
};
