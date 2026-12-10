import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Image as ImageIcon,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import { BrandKit, BrandLogoPosition } from "../types";
import { useModalContext } from "../context/ModalContext";
import { useSlideContext } from "../context/SlideContext";
import {
  CURATED_GOOGLE_FONTS,
  formatCssFontFamily,
  loadGoogleFont,
} from "../utils/googleFonts";
import { STARTER_BRAND_KITS } from "../utils/corporateAssetsStore";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button, IconButton } from "./ui/Button";
import { Input, SegmentedControl, Select } from "./ui/FormControls";

const POSITION_OPTIONS: {
  id: BrandLogoPosition;
  label: string;
  labelKo: string;
}[] = [
  { id: "top-left", label: "Top-Left", labelKo: "좌측 상단" },
  { id: "top-right", label: "Top-Right", labelKo: "우측 상단" },
  { id: "bottom-right", label: "Bottom-Right", labelKo: "우측 하단" },
  { id: "hidden-on-title", label: "Hidden on Title Slides", labelKo: "표지 숨김" },
];

function createEmptyDraft(base?: Partial<BrandKit>): BrandKit {
  const now = Date.now();
  return {
    id: base?.id || "",
    name: base?.name || "Corporate Brand Kit",
    primaryColor: base?.primaryColor || "#1E40AF",
    secondaryColor: base?.secondaryColor || "#0EA5E9",
    accentColor: base?.accentColor || "#F59E0B",
    headingFont: base?.headingFont || "Outfit",
    bodyFont: base?.bodyFont || "Plus Jakarta Sans",
    logoUrl: base?.logoUrl || "",
    logoPosition: base?.logoPosition || "top-right",
    hideLogoOnTitleSlide: base?.hideLogoOnTitleSlide ?? true,
    surfaceMode: base?.surfaceMode || "dark",
    createdAt: base?.createdAt || now,
    updatedAt: now,
  };
}

export const BrandKitModal: React.FC = () => {
  const modalCtx = useModalContext();
  const {
    brandKits,
    activeBrandKitId,
    saveBrandKit,
    deleteBrandKit,
    applyBrandKitToDeck,
    clearBrandKitFromDeck,
    language,
    triggerToast,
  } = useSlideContext();

  const isOpen = modalCtx.isModalOpen("brandKit");
  const isKo = language === "ko";

  const [selectedKitId, setSelectedKitId] = useState<string | null>(null);
  const [draft, setDraft] = useState<BrandKit>(() => createEmptyDraft());
  const [previewSlideType, setPreviewSlideType] = useState<"content" | "title">("content");
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const preferred =
      brandKits.find((k) => k.id === activeBrandKitId) || brandKits[0] || null;
    if (preferred) {
      setSelectedKitId(preferred.id);
      setDraft({ ...preferred });
    } else {
      setSelectedKitId(null);
      setDraft(createEmptyDraft(STARTER_BRAND_KITS[0]));
    }
  }, [isOpen, brandKits, activeBrandKitId]);

  useEffect(() => {
    if (!isOpen) return;
    if (draft.headingFont) loadGoogleFont(draft.headingFont);
    if (draft.bodyFont) loadGoogleFont(draft.bodyFont);
  }, [isOpen, draft.headingFont, draft.bodyFont]);

  if (!isOpen) return null;

  const handleSelectKit = (kit: BrandKit) => {
    setSelectedKitId(kit.id);
    setDraft({ ...kit });
  };

  const handleCreateNew = () => {
    setSelectedKitId(null);
    setDraft(
      createEmptyDraft({
        name: isKo ? `브랜드 키트 ${brandKits.length + 1}` : `Brand Kit ${brandKits.length + 1}`,
      })
    );
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === "string") {
        setDraft((prev) => ({ ...prev, logoUrl: result }));
      }
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSaveKitOnly = async () => {
    if (!draft.name.trim()) {
      triggerToast(isKo ? "브랜드 키트 이름을 입력하세요." : "Please enter a Brand Kit name.");
      return;
    }
    setIsSaving(true);
    try {
      const saved = await saveBrandKit(draft);
      setSelectedKitId(saved.id);
      setDraft(saved);
      triggerToast(
        isKo
          ? `"${saved.name}" 브랜드 키트가 저장되었습니다.`
          : `Saved Brand Kit "${saved.name}".`
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleApplyToDeck = async () => {
    if (!draft.name.trim()) {
      triggerToast(isKo ? "브랜드 키트 이름을 입력하세요." : "Please enter a Brand Kit name.");
      return;
    }
    setIsSaving(true);
    try {
      await applyBrandKitToDeck(draft);
      modalCtx.closeModal("brandKit");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteKit = async (id: string, name: string) => {
    await deleteBrandKit(id);
    if (selectedKitId === id) {
      setSelectedKitId(null);
      setDraft(createEmptyDraft());
    }
    triggerToast(isKo ? `"${name}" 브랜드 키트가 삭제되었습니다.` : `Deleted Brand Kit "${name}".`);
  };

  const isLightPreview = draft.surfaceMode === "light";
  const effectiveHideOnTitle =
    Boolean(draft.hideLogoOnTitleSlide) || draft.logoPosition === "hidden-on-title";
  const showLogoInPreview =
    Boolean(draft.logoUrl?.trim()) &&
    !(previewSlideType === "title" && effectiveHideOnTitle);

  const previewCornerPosition =
    draft.logoPosition === "hidden-on-title" ? "top-right" : draft.logoPosition;

  const logoPositionClass =
    previewCornerPosition === "top-left"
      ? "top-3 left-3.5"
      : previewCornerPosition === "bottom-right"
      ? "bottom-3 right-3.5"
      : "top-3 right-3.5";

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => modalCtx.closeModal("brandKit")}
      size="4xl"
      height="xl"
      ariaLabel={isKo ? "브랜드 키트 관리자" : "Brand Kit Manager"}
    >
        <ModalHeader
          icon={Palette}
          title={isKo ? "브랜드 키트 관리자" : "Brand Kit Manager"}
          helpText={
            isKo
              ? "기업 컬러, Google 폰트, 로고 워터마크를 저장하고 프레젠테이션 전체 덱에 일괄 적용합니다."
              : "Configure corporate colors, Google Fonts, and logo watermarks to apply consistently across your entire deck."
          }
          helpAriaLabel={isKo ? "도움말" : "Help"}
          closeAriaLabel={isKo ? "브랜드 키트 관리자 닫기" : "Close Brand Kit Manager"}
          onClose={() => modalCtx.closeModal("brandKit")}
        />

        {/* Main 2-Pane Body */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
          {/* Left Rail: Saved Brand Kits */}
          <aside className="w-full md:w-64 bg-[var(--bg-surface)] border-b md:border-b-0 md:border-r border-[var(--border-hairline)] p-4 flex flex-col gap-3 shrink-0 overflow-y-auto custom-scrollbar">
            <Button
              type="button"
              id="btn-new-brand-kit"
              variant="subtle"
              size="md"
              onClick={handleCreateNew}
              icon={<Plus className="w-3.5 h-3.5" />}
              className="w-full"
            >
              {isKo ? "새 브랜드 키트" : "New Brand Kit"}
            </Button>

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[var(--text-muted)] px-1 tabular-nums">
                {isKo ? `저장된 키트 (${brandKits.length})` : `Saved Kits (${brandKits.length})`}
              </div>

              {brandKits.length === 0 ? (
                <div className="p-3 rounded-lg border border-dashed border-[var(--border-strong)] text-[11px] text-[var(--text-muted)] leading-relaxed">
                  {isKo
                    ? "저장된 브랜드 키트가 없습니다. 오른쪽에서 설정 후 저장하세요."
                    : "No saved kits yet. Configure your kit on the right and save."}
                </div>
              ) : (
                brandKits.map((kit) => {
                  const isSelected = selectedKitId === kit.id;
                  const isApplied = activeBrandKitId === kit.id;
                  return (
                    <div
                      key={kit.id}
                      onClick={() => handleSelectKit(kit)}
                      className={`group p-2.5 rounded-lg border transition cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? "bg-[var(--accent-tint)] border-[var(--accent-solid)] text-[var(--text-primary)]"
                          : "bg-[var(--bg-canvas)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-secondary)]"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">{kit.name}</span>
                          {isApplied && (
                            <span className="text-[10px] text-[var(--accent-ink)] font-medium shrink-0">
                              {isKo ? "· 적용됨" : "· Active"}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-[var(--border-strong)]"
                            style={{ backgroundColor: kit.primaryColor }}
                            title={isKo ? `기본색: ${kit.primaryColor}` : `Primary: ${kit.primaryColor}`}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-[var(--border-strong)]"
                            style={{ backgroundColor: kit.secondaryColor }}
                            title={isKo ? `보조색: ${kit.secondaryColor}` : `Secondary: ${kit.secondaryColor}`}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-[var(--border-strong)]"
                            style={{ backgroundColor: kit.accentColor }}
                            title={isKo ? `강조색: ${kit.accentColor}` : `Accent: ${kit.accentColor}`}
                          />
                          <span className="text-[10px] text-[var(--text-muted)] truncate ml-1">
                            {kit.headingFont}
                          </span>
                        </div>
                      </div>

                      <IconButton
                        type="button"
                        variant="danger"
                        size="xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteKit(kit.id, kit.name);
                        }}
                        className="opacity-0 group-hover:opacity-100"
                        title={isKo ? "삭제" : "Delete Brand Kit"}
                        aria-label={isKo ? `${kit.name} 삭제` : `Delete ${kit.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </IconButton>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Starters */}
            <div className="pt-3 border-t border-[var(--border-hairline)] space-y-1.5">
              <div className="text-[11px] font-medium text-[var(--text-muted)] px-1">
                {isKo ? "스타터 프리셋" : "Starter Presets"}
              </div>
              {STARTER_BRAND_KITS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setSelectedKitId(null);
                    setDraft(createEmptyDraft(preset));
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg bg-[var(--bg-canvas)] hover:bg-[var(--hover-surface)] border border-[var(--border-hairline)] transition cursor-pointer flex items-center justify-between gap-2"
                >
                  <span className="text-[11px] text-[var(--text-secondary)] truncate">{preset.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm"
                      style={{ backgroundColor: preset.primaryColor }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-sm"
                      style={{ backgroundColor: preset.accentColor }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </aside>

          {/* Right Form & Live Preview */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
            {/* Kit Name & Surface Mode */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="brand-kit-name-input"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  {isKo ? "브랜드 키트 이름" : "Brand Kit Name"}
                </label>
                <Input
                  id="brand-kit-name-input"
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder={isKo ? "예: 2026 기업 브랜드 키트" : "e.g. Global Enterprise 2026"}
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  {isKo ? "캔버스 바탕" : "Slide Surface"}
                </span>
                <SegmentedControl
                  size="md"
                  fullWidth
                  value={draft.surfaceMode === "light" ? "light" : "dark"}
                  onChange={(mode) => setDraft((prev) => ({ ...prev, surfaceMode: mode }))}
                  options={[
                    { value: "dark", label: isKo ? "다크" : "Dark" },
                    { value: "light", label: isKo ? "라이트" : "Light" },
                  ]}
                />
              </div>
            </div>

            {/* Color Tokens: Primary / Secondary / Accent */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Palette className="w-3.5 h-3.5 text-[var(--accent-ink)]" />
                <span>{isKo ? "브랜드 컬러 토큰 (Hex)" : "Brand Color Tokens"}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    { key: "primaryColor", label: isKo ? "Primary 컬러" : "Primary Color" },
                    { key: "secondaryColor", label: isKo ? "Secondary 컬러" : "Secondary Color" },
                    { key: "accentColor", label: isKo ? "Accent 컬러" : "Accent Color" },
                  ] as const
                ).map((item) => {
                  const val = draft[item.key];
                  return (
                    <div
                      key={item.key}
                      className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-2"
                    >
                      <span className="text-[11px] font-medium text-[var(--text-muted)] block">
                        {item.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label={item.label}
                          value={/^#[0-9a-fA-F]{6}$/.test(val) ? val : "#1E40AF"}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              [item.key]: e.target.value.toUpperCase(),
                            }))
                          }
                          className="w-8 h-8 rounded border border-[var(--border-strong)] bg-transparent cursor-pointer shrink-0"
                        />
                        <Input
                          uiSize="sm"
                          surface="canvas"
                          mono
                          type="text"
                          value={val}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, [item.key]: e.target.value }))
                          }
                          placeholder="#1E40AF"
                          className="flex-1 min-w-0 tabular-nums uppercase"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Google Fonts: Heading & Body */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Type className="w-3.5 h-3.5 text-[var(--accent-ink)]" />
                <span>{isKo ? "Google Fonts 타이포그래피" : "Google Fonts Pairing"}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-1.5">
                  <label
                    htmlFor="brand-heading-font"
                    className="text-[11px] font-medium text-[var(--text-muted)] block"
                  >
                    {isKo ? "제목 (Heading) 폰트" : "Heading Google Font"}
                  </label>
                  <Select
                    id="brand-heading-font"
                    surface="canvas"
                    value={draft.headingFont}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, headingFont: e.target.value }))
                    }
                    className="w-full"
                  >
                    {CURATED_GOOGLE_FONTS.map((f) => (
                      <option key={f.family} value={f.family}>
                        {f.family} ({f.note})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-1.5">
                  <label
                    htmlFor="brand-body-font"
                    className="text-[11px] font-medium text-[var(--text-muted)] block"
                  >
                    {isKo ? "본문 (Body) 폰트" : "Body Google Font"}
                  </label>
                  <Select
                    id="brand-body-font"
                    surface="canvas"
                    value={draft.bodyFont}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, bodyFont: e.target.value }))
                    }
                    className="w-full"
                  >
                    {CURATED_GOOGLE_FONTS.map((f) => (
                      <option key={f.family} value={f.family}>
                        {f.family} ({f.note})
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            </div>

            {/* Brand Logo Upload/URL & Placement */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <ImageIcon className="w-3.5 h-3.5 text-[var(--accent-ink)]" />
                <span>{isKo ? "브랜드 로고 및 워터마크 위치" : "Brand Logo & Watermark Position"}</span>
              </div>

              <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.svg"
                  onChange={handleLogoUpload}
                  className="hidden"
                />

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="w-24 h-12 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex items-center justify-center overflow-hidden shrink-0 px-2">
                    {draft.logoUrl ? (
                      <img
                        src={draft.logoUrl}
                        alt="Brand logo preview"
                        className="max-h-9 max-w-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {isKo ? "로고 없음" : "No Logo"}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <Input
                      type="url"
                      surface="canvas"
                      value={draft.logoUrl || ""}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, logoUrl: e.target.value }))
                      }
                      placeholder={
                        isKo
                          ? "로고 이미지 URL 입력 또는 파일 업로드..."
                          : "Paste logo image URL or upload file..."
                      }
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="subtle"
                      size="md"
                      onClick={() => fileInputRef.current?.click()}
                      icon={<Upload className="w-3.5 h-3.5" />}
                    >
                      {isKo ? "업로드" : "Upload"}
                    </Button>
                    {draft.logoUrl && (
                      <IconButton
                        type="button"
                        variant="danger"
                        size="md"
                        onClick={() => setDraft((prev) => ({ ...prev, logoUrl: "" }))}
                        className="p-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-700 dark:text-rose-300"
                        title={isKo ? "로고 제거" : "Remove logo"}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </IconButton>
                    )}
                  </div>
                </div>

                {/* Position Segmented Control */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
                  <SegmentedControl
                    size="sm"
                    value={draft.logoPosition}
                    onChange={(pos) =>
                      setDraft((prev) => ({
                        ...prev,
                        logoPosition: pos,
                        hideLogoOnTitleSlide:
                          pos === "hidden-on-title" ? true : prev.hideLogoOnTitleSlide,
                      }))
                    }
                    className="flex-wrap"
                    options={POSITION_OPTIONS.map((opt) => ({
                      value: opt.id,
                      label: isKo ? opt.labelKo : opt.label,
                    }))}
                  />

                  {draft.logoPosition !== "hidden-on-title" && (
                    <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={Boolean(draft.hideLogoOnTitleSlide)}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            hideLogoOnTitleSlide: e.target.checked,
                          }))
                        }
                        className="rounded border-[var(--border-strong)] bg-[var(--bg-canvas)] accent-[var(--accent-solid)] cursor-pointer"
                      />
                      <span>
                        {isKo ? "표지 슬라이드에서 로고 숨기기" : "Hide on title slides"}
                      </span>
                    </label>
                  )}
                </div>
              </div>
            </div>

            {/* Live Brand Kit Slide Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {isKo ? "실시간 브랜드 적용 미리보기" : "Live Slide Preview"}
                </span>
                <SegmentedControl
                  size="xs"
                  value={previewSlideType}
                  onChange={setPreviewSlideType}
                  options={[
                    { value: "content", label: isKo ? "내용 슬라이드" : "Content Slide" },
                    { value: "title", label: isKo ? "표지 슬라이드" : "Title Slide" },
                  ]}
                />
              </div>

              <div
                className="relative rounded-xl border p-5 overflow-hidden transition-colors"
                style={{
                  backgroundColor: isLightPreview ? "#ffffff" : "#0b1120",
                  borderColor: isLightPreview ? "#e2e8f0" : "#273449",
                  color: isLightPreview ? "#0f172a" : "#f8fafc",
                  fontFamily: formatCssFontFamily(draft.bodyFont),
                }}
              >
                {showLogoInPreview && draft.logoUrl && (
                  <img
                    src={draft.logoUrl}
                    alt={isKo ? "로고 워터마크 미리보기" : "Logo watermark preview"}
                    className={`absolute ${logoPositionClass} max-h-6 max-w-[110px] object-contain opacity-90 pointer-events-none`}
                    referrerPolicy="no-referrer"
                  />
                )}

                <div className="flex items-center gap-2 mb-2">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: draft.primaryColor }}
                  />
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: isLightPreview ? "#475569" : "#94a3b8" }}
                  >
                    {previewSlideType === "title"
                      ? isKo
                        ? "임원용 표지"
                        : "Executive Cover"
                      : isKo
                      ? "전략 요약"
                      : "Strategic Summary"}
                  </span>
                </div>

                <h4
                  className="text-lg font-bold tracking-tight"
                  style={{ fontFamily: formatCssFontFamily(draft.headingFont) }}
                >
                  {draft.name || (isKo ? "기업 프레젠테이션" : "Corporate Presentation")} —{" "}
                  {isKo ? "4분기 로드맵" : "Q4 Roadmap"}
                </h4>
                <p
                  className="text-xs mt-1 max-w-xl"
                  style={{ color: isLightPreview ? "#475569" : "#94a3b8" }}
                >
                  {isKo
                    ? `제목은 ${draft.headingFont}, 본문과 데이터 카드는 ${draft.bodyFont} 폰트로 표시됩니다.`
                    : `Heading uses ${draft.headingFont}; body copy and data cards render in ${draft.bodyFont}.`}
                </p>

                <div className="grid grid-cols-3 gap-2.5 mt-4">
                  {[
                    {
                      label: isKo ? "매출 성장률" : "Revenue Growth",
                      val: "+34%",
                      bar: draft.primaryColor,
                    },
                    {
                      label: isKo ? "엔터프라이즈 SLA" : "Enterprise SLA",
                      val: "99.9%",
                      bar: draft.secondaryColor,
                    },
                    {
                      label: isKo ? "목표 달성 속도" : "Target Velocity",
                      val: "2.4x",
                      bar: draft.accentColor,
                    },
                  ].map((card) => (
                    <div
                      key={card.label}
                      className="p-2.5 rounded-lg border"
                      style={{
                        backgroundColor: isLightPreview ? "#f8fafc" : "#151d2e",
                        borderColor: isLightPreview ? "#e2e8f0" : "#273449",
                      }}
                    >
                      <div className="w-7 h-1 rounded-full mb-1.5" style={{ backgroundColor: card.bar }} />
                      <div
                        className="text-sm font-bold tabular-nums"
                        style={{ fontFamily: formatCssFontFamily(draft.headingFont) }}
                      >
                        {card.val}
                      </div>
                      <div
                        className="text-[10px]"
                        style={{ color: isLightPreview ? "#475569" : "#94a3b8" }}
                      >
                        {card.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <ModalFooter
          left={
            activeBrandKitId ? (
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={() => {
                  clearBrandKitFromDeck();
                  modalCtx.closeModal("brandKit");
                }}
                icon={<RotateCcw className="w-3.5 h-3.5" />}
              >
                {isKo ? "브랜드 적용 해제" : "Clear Active Brand"}
              </Button>
            ) : undefined
          }
        >
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={() => modalCtx.closeModal("brandKit")}
          >
            {isKo ? "닫기" : "Cancel"}
          </Button>
          <Button
            type="button"
            id="btn-save-brand-kit"
            variant="subtle"
            size="lg"
            disabled={isSaving}
            onClick={handleSaveKitOnly}
          >
            {isKo ? "키트 저장" : "Save Kit"}
          </Button>
          <Button
            type="button"
            id="btn-apply-brand-kit-to-deck"
            variant="primary"
            size="lg"
            disabled={isSaving}
            onClick={handleApplyToDeck}
            icon={<Check className="w-3.5 h-3.5" />}
            className="shadow-sm"
          >
            {isKo ? "덱 전체에 적용" : "Apply Brand Kit to Deck"}
          </Button>
        </ModalFooter>
    </ModalShell>
  );
};
