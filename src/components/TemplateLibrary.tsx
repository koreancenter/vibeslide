import React, { useEffect, useMemo, useState } from "react";
import {
  BookmarkPlus,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { PersonalSlideTemplate } from "../types";
import { useSlideContext } from "../context/SlideContext";
import { getSlideLayoutLabel, renderLayoutMiniWireframe } from "./editor/wireframeHelpers";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button, IconButton } from "./ui/Button";
import { Input, SegmentedControl } from "./ui/FormControls";

interface TemplateLibraryProps {
  onInserted?: () => void;
}

export const TemplateLibrary: React.FC<TemplateLibraryProps> = ({ onInserted }) => {
  const {
    customTemplates,
    deleteCustomTemplate,
    insertSlideFromTemplate,
    language,
  } = useSlideContext();

  const isKo = language === "ko";
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const categories = useMemo(() => {
    const set = new Set<string>();
    customTemplates.forEach((tpl) => {
      if (tpl.category?.trim()) set.add(tpl.category.trim());
    });
    return Array.from(set);
  }, [customTemplates]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customTemplates.filter((tpl) => {
      if (selectedCategory !== "all" && tpl.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        (tpl.category || "").toLowerCase().includes(q) ||
        tpl.slide.layout.toLowerCase().includes(q)
      );
    });
  }, [customTemplates, searchQuery, selectedCategory]);

  const handleUseTemplate = (tpl: PersonalSlideTemplate) => {
    insertSlideFromTemplate(tpl);
    onInserted?.();
  };

  if (customTemplates.length === 0) {
    return (
      <div className="py-12 px-6 flex flex-col items-center justify-center text-center border border-dashed border-[var(--border-strong)] rounded-xl bg-[var(--bg-subtle)]">
        <BookmarkPlus className="w-8 h-8 text-[var(--accent-ink)] mb-3" />
        <h4 className="text-sm font-semibold text-[var(--text-primary)]">
          {isKo ? "저장된 개인 슬라이드 템플릿이 없습니다" : "No Custom Templates Saved Yet"}
        </h4>
        <p className="text-xs text-[var(--text-muted)] max-w-md mt-1.5 leading-relaxed">
          {isKo
            ? "하단 슬라이드 썸네일을 우클릭한 뒤 '슬라이드를 템플릿으로 저장'을 선택하면 레이아웃과 스타일이 라이브러리에 저장됩니다."
            : "Right-click any slide thumbnail in the slide dock and select 'Save Slide as Template' to store reusable layouts, content, and styling."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <Input
          uiSize="sm"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            isKo ? "템플릿 이름 또는 레이아웃 검색..." : "Search custom templates..."
          }
          leadingIcon={<Search className="w-3.5 h-3.5" />}
          wrapperClassName="flex-1"
        />

        {categories.length > 0 && (
          <SegmentedControl
            size="sm"
            value={selectedCategory}
            onChange={setSelectedCategory}
            className="overflow-x-auto"
            options={[
              { value: "all", label: isKo ? "전체" : "All" },
              ...categories.map((cat) => ({ value: cat, label: cat })),
            ]}
          />
        )}
      </div>

      {/* Templates Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="py-10 text-center text-xs text-[var(--text-muted)]">
          {isKo ? "검색 조건과 일치하는 템플릿이 없습니다." : "No templates match your filter."}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredTemplates.map((tpl) => {
            const overlayCount = tpl.slide.overlayElements?.length || 0;
            const bulletCount = tpl.slide.bullets?.length || 0;
            const statCount = tpl.slide.stats?.length || 0;
            const savedDate = new Date(tpl.createdAt).toLocaleDateString();

            return (
              <div
                key={tpl.id}
                className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-solid)]/45 p-3.5 flex flex-col justify-between gap-3 transition"
              >
                {/* Visual Preview Header */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="text-[var(--text-secondary)] shrink-0">
                    {renderLayoutMiniWireframe(tpl.slide.layout, true)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h5
                      className="text-xs font-semibold text-[var(--text-primary)] truncate"
                      title={tpl.name}
                    >
                      {tpl.name}
                    </h5>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-1 flex flex-wrap items-center gap-1.5">
                      <span>{getSlideLayoutLabel(tpl.slide.layout, isKo)}</span>
                      {tpl.category && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[110px]">{tpl.category}</span>
                        </>
                      )}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] mt-1 font-mono tabular-nums flex items-center gap-1.5">
                      <span>{savedDate}</span>
                      {bulletCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{isKo ? `카드 ${bulletCount}` : `${bulletCount} cards`}</span>
                        </>
                      )}
                      {statCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{isKo ? `지표 ${statCount}` : `${statCount} stats`}</span>
                        </>
                      )}
                      {overlayCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{isKo ? `개체 ${overlayCount}` : `${overlayCount} objects`}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
                  <Button
                    type="button"
                    variant="subtle"
                    size="sm"
                    onClick={() => handleUseTemplate(tpl)}
                    icon={<Plus className="w-3.5 h-3.5" />}
                    className="flex-1 hover:bg-[var(--accent-solid)] hover:text-white hover:border-transparent"
                  >
                    {isKo ? "슬라이드 삽입" : "Use Template"}
                  </Button>

                  <IconButton
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => deleteCustomTemplate(tpl.id)}
                    className="rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] hover:border-rose-500/35"
                    title={isKo ? "템플릿 삭제" : "Delete Template"}
                    aria-label={isKo ? `템플릿 삭제: ${tpl.name}` : `Delete template ${tpl.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </IconButton>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const SaveSlideTemplateModal: React.FC = () => {
  const {
    slides,
    saveTemplateTargetIndex,
    setSaveTemplateTargetIndex,
    saveSlideAsTemplate,
    language,
  } = useSlideContext();

  const isKo = language === "ko";
  const targetSlide =
    saveTemplateTargetIndex !== null ? slides[saveTemplateTargetIndex] : null;

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (targetSlide) {
      const defaultName =
        (isKo
          ? targetSlide.titleKo || targetSlide.titleId
          : targetSlide.titleId || targetSlide.titleKo) ||
        (isKo ? `슬라이드 ${saveTemplateTargetIndex! + 1} 템플릿` : `Slide ${saveTemplateTargetIndex! + 1} Template`);
      setName(defaultName);
      setCategory(
        (isKo
          ? targetSlide.categoryKo || targetSlide.categoryId
          : targetSlide.categoryId || targetSlide.categoryKo) || (isKo ? "사용자 지정" : "Custom")
      );
    }
  }, [targetSlide, saveTemplateTargetIndex, isKo]);

  if (saveTemplateTargetIndex === null || !targetSlide) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSaving(true);
    try {
      await saveSlideAsTemplate(saveTemplateTargetIndex, name.trim(), category.trim());
      setSaveTemplateTargetIndex(null);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ModalShell
      isOpen={saveTemplateTargetIndex !== null && Boolean(targetSlide)}
      onClose={() => setSaveTemplateTargetIndex(null)}
      canClose={!isSaving}
      size="sm"
      height="auto"
      asForm
      onSubmit={handleSubmit}
      ariaLabel={isKo ? "슬라이드를 템플릿으로 저장" : "Save Slide as Template"}
    >
      <ModalHeader
        icon={BookmarkPlus}
        title={isKo ? "슬라이드를 템플릿으로 저장" : "Save Slide as Template"}
        helpText={
          isKo
            ? "현재 슬라이드의 레이아웃, 본문 콘텐츠, 스타일 및 자유 개체를 포함해 나만의 템플릿 라이브러리에 저장합니다."
            : "Saves the active slide's layout, content, styling, and canvas objects into your reusable template library."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        closeDisabled={isSaving}
        onClose={() => setSaveTemplateTargetIndex(null)}
      />

      <ModalBody className="space-y-4">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
          <div className="text-[var(--text-secondary)] shrink-0">
            {renderLayoutMiniWireframe(targetSlide.layout, true)}
          </div>
          <div className="min-w-0 text-xs">
            <div className="font-medium text-[var(--text-primary)] truncate">
              {isKo ? `슬라이드 #${saveTemplateTargetIndex + 1}` : `Slide #${saveTemplateTargetIndex + 1}`} ·{" "}
              {getSlideLayoutLabel(targetSlide.layout, isKo)}
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="save-template-name"
            className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
          >
            {isKo ? "템플릿 이름" : "Template Name"}
          </label>
          <Input
            id="save-template-name"
            type="text"
            required
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isKo ? "예: Q4 KPI 요약 카드" : "e.g. Q4 KPI Scorecard"}
          />
        </div>

        <div>
          <label
            htmlFor="save-template-category"
            className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
          >
            {isKo ? "카테고리 (선택)" : "Category (optional)"}
          </label>
          <Input
            id="save-template-category"
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder={isKo ? "예: 경영 요약, 재무 지표" : "e.g. Executive Summary, Financial"}
          />
        </div>
      </ModalBody>

      <ModalFooter>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={() => setSaveTemplateTargetIndex(null)}
          disabled={isSaving}
        >
          {isKo ? "취소" : "Cancel"}
        </Button>
        <Button type="submit" variant="primary" size="lg" disabled={isSaving || !name.trim()}>
          {isKo ? "라이브러리에 저장" : "Save Template"}
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
