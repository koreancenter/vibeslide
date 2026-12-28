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
import { Input, Select } from "./ui/FormControls";

const POSITION_OPTIONS: {
  id: BrandLogoPosition;
  label: string;
  labelKo: string;
}[] = [
  { id: "top-left", label: "Top-Left", labelKo: "좌측 상단" },
  { id: "top-right", label: "Top-Right", labelKo: "우측 상단" },
  { id: "bottom-right", label: "Bottom-Right", labelKo: "우측 하단" },
  { id: "hidden-on-title", label: "Hidden on Title", labelKo: "표지 숨김" },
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
      ? "top-4 left-5"
      : previewCornerPosition === "bottom-right"
      ? "bottom-4 right-5"
      : "top-4 right-5";

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => modalCtx.closeModal("brandKit")}
      size="4xl"
      height="xl"
      ariaLabel={isKo ? "브랜드 키트 관리자" : "Brand Kit Manager"}
      dialogClassName="bg-white dark:bg-zinc-950 border-[#e5e7eb] dark:border-white/[0.1] text-[#18181b] dark:text-zinc-100"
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
        {/* Left Rail: Saved Brand Kits & Starter Presets */}
        <aside className="w-full md:w-64 bg-[#fafafa] dark:bg-zinc-900/50 border-b md:border-b-0 md:border-r border-[#e5e7eb] dark:border-white/[0.08] p-4 flex flex-col gap-5 shrink-0 overflow-y-auto custom-scrollbar">
          <button
            type="button"
            id="btn-new-brand-kit"
            onClick={handleCreateNew}
            className="w-full h-9 px-3 rounded-lg bg-white dark:bg-zinc-900 border border-[#e5e7eb] dark:border-white/[0.12] hover:bg-[#f4f4f5] dark:hover:bg-white/[0.06] hover:border-[#d4d4d8] dark:hover:border-white/20 text-xs font-medium text-[#18181b] dark:text-zinc-100 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-[#52525b] dark:text-zinc-400" strokeWidth={1.75} />
            <span>{isKo ? "새 브랜드 키트" : "New Brand Kit"}</span>
          </button>

          {/* Saved Kits */}
          <div className="space-y-2">
            <div className="text-[11px] font-medium text-[#52525b] dark:text-zinc-400 px-1 tabular-nums">
              {isKo ? `저장된 키트 (${brandKits.length})` : `Saved Kits (${brandKits.length})`}
            </div>

            {brandKits.length === 0 ? (
              <div className="px-3 py-3.5 rounded-lg border border-dashed border-[#d4d4d8] dark:border-white/[0.14] bg-white dark:bg-zinc-900/40 text-[11px] text-[#52525b] dark:text-zinc-400 leading-relaxed">
                {isKo
                  ? "저장된 브랜드 키트가 없습니다. 오른쪽에서 설정 후 저장하세요."
                  : "No saved kits yet. Configure your kit on the right and save."}
              </div>
            ) : (
              <div className="space-y-1.5">
                {brandKits.map((kit) => {
                  const isSelected = selectedKitId === kit.id;
                  const isApplied = activeBrandKitId === kit.id;
                  return (
                    <div
                      key={kit.id}
                      onClick={() => handleSelectKit(kit)}
                      className={`group p-2.5 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? "bg-white dark:bg-blue-500/10 border-[#2563eb] dark:border-blue-500/60 ring-1 ring-[#2563eb]/15"
                          : "bg-white dark:bg-zinc-900/70 border-[#e5e7eb] dark:border-white/[0.08] hover:border-[#d4d4d8] dark:hover:border-white/[0.16]"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-[#18181b] dark:text-zinc-100 truncate">
                            {kit.name}
                          </span>
                          {isApplied && (
                            <span className="text-[10px] text-[#2563eb] dark:text-blue-400 font-medium shrink-0">
                              {isKo ? "· 적용됨" : "· Active"}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <span
                            className="w-3 h-3 rounded-[3px] border border-black/10 dark:border-white/15 shrink-0"
                            style={{ backgroundColor: kit.primaryColor }}
                            title={
                              isKo
                                ? `기본색: ${kit.primaryColor}`
                                : `Primary: ${kit.primaryColor}`
                            }
                          />
                          <span
                            className="w-3 h-3 rounded-[3px] border border-black/10 dark:border-white/15 shrink-0"
                            style={{ backgroundColor: kit.secondaryColor }}
                            title={
                              isKo
                                ? `보조색: ${kit.secondaryColor}`
                                : `Secondary: ${kit.secondaryColor}`
                            }
                          />
                          <span
                            className="w-3 h-3 rounded-[3px] border border-black/10 dark:border-white/15 shrink-0"
                            style={{ backgroundColor: kit.accentColor }}
                            title={
                              isKo
                                ? `강조색: ${kit.accentColor}`
                                : `Accent: ${kit.accentColor}`
                            }
                          />
                          <span className="text-[10px] text-[#52525b] dark:text-zinc-400 truncate ml-1">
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
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100"
                        title={isKo ? "삭제" : "Delete Brand Kit"}
                        aria-label={isKo ? `${kit.name} 삭제` : `Delete ${kit.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </IconButton>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Starter Presets */}
          <div className="pt-4 border-t border-[#e5e7eb] dark:border-white/[0.08] space-y-2">
            <div className="text-[11px] font-medium text-[#52525b] dark:text-zinc-400 px-1">
              {isKo ? "스타터 프리셋" : "Starter Presets"}
            </div>
            <div className="space-y-1">
              {STARTER_BRAND_KITS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setSelectedKitId(null);
                    setDraft(createEmptyDraft(preset));
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg bg-transparent hover:bg-white dark:hover:bg-white/[0.05] border border-transparent hover:border-[#e5e7eb] dark:hover:border-white/[0.1] transition-colors cursor-pointer flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-medium text-[#52525b] hover:text-[#18181b] dark:text-zinc-300 truncate">
                    {preset.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className="w-2.5 h-2.5 rounded-[2px] border border-black/10 dark:border-white/15"
                      style={{ backgroundColor: preset.primaryColor }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-[2px] border border-black/10 dark:border-white/15"
                      style={{ backgroundColor: preset.secondaryColor }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-[2px] border border-black/10 dark:border-white/15"
                      style={{ backgroundColor: preset.accentColor }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Form & Live Preview */}
        <div className="flex-1 overflow-y-auto bg-white dark:bg-zinc-950 p-6 sm:p-7 space-y-7 custom-scrollbar">
          {/* Kit Name & Surface Mode */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-5 items-end">
            <div className="sm:col-span-2">
              <label
                htmlFor="brand-kit-name-input"
                className="block text-xs font-semibold text-[#18181b] dark:text-zinc-100 mb-2"
              >
                {isKo ? "브랜드 키트 이름" : "Brand Kit Name"}
              </label>
              <Input
                id="brand-kit-name-input"
                type="text"
                value={draft.name}
                onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                placeholder={isKo ? "예: 2026 기업 브랜드 키트" : "e.g. Global Enterprise 2026"}
                className="h-9 bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.12] text-[#18181b] dark:text-zinc-100 placeholder:text-[#71717a]"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#18181b] dark:text-zinc-100 mb-2">
                {isKo ? "캔버스 바탕" : "Slide Surface"}
              </span>
              <div
                role="group"
                aria-label={isKo ? "캔버스 바탕" : "Slide Surface"}
                className="flex w-full h-9 items-center gap-0.5 p-0.5 rounded-lg bg-[#f4f4f5] dark:bg-white/[0.06] border border-[#e5e7eb] dark:border-white/[0.09]"
              >
                {(
                  [
                    { value: "dark", label: isKo ? "다크" : "Dark" },
                    { value: "light", label: isKo ? "라이트" : "Light" },
                  ] as const
                ).map((opt) => {
                  const active = (draft.surfaceMode === "light" ? "light" : "dark") === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, surfaceMode: opt.value }))}
                      aria-pressed={active}
                      className={`flex-1 h-full rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? "bg-white dark:bg-zinc-900 text-[#18181b] dark:text-zinc-100 border border-[#e5e7eb] dark:border-white/[0.12]"
                          : "text-[#52525b] dark:text-zinc-400 hover:text-[#18181b] dark:hover:text-zinc-200 border border-transparent"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <hr className="border-t border-[#e5e7eb] dark:border-white/[0.08]" />

          {/* Color Tokens: Primary / Secondary / Accent */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#18181b] dark:text-zinc-100">
                <Palette className="w-3.5 h-3.5 text-[#52525b] dark:text-zinc-400" strokeWidth={1.5} />
                <span>{isKo ? "브랜드 컬러 토큰" : "Brand Color Tokens"}</span>
              </div>
              <span className="text-[11px] text-[#52525b] dark:text-zinc-400 font-mono">
                HEX
              </span>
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
                const safeHex = /^#[0-9a-fA-F]{6}$/.test(val) ? val : "#1E40AF";
                return (
                  <div
                    key={item.key}
                    className="p-3 rounded-lg bg-[#fafafa] dark:bg-zinc-900/50 border border-[#e5e7eb] dark:border-white/[0.09] space-y-2"
                  >
                    <span className="text-[11px] font-medium text-[#52525b] dark:text-zinc-400 block">
                      {item.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <label
                        className="relative w-8 h-8 rounded-md border border-[#e5e7eb] dark:border-white/[0.14] bg-white dark:bg-zinc-900 p-0.5 cursor-pointer shrink-0 overflow-hidden"
                        title={item.label}
                      >
                        <span
                          className="block w-full h-full rounded-[4px] border border-black/10 dark:border-white/10"
                          style={{ backgroundColor: safeHex }}
                        />
                        <input
                          type="color"
                          aria-label={item.label}
                          value={safeHex}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              [item.key]: e.target.value.toUpperCase(),
                            }))
                          }
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                      </label>
                      <Input
                        uiSize="sm"
                        mono
                        type="text"
                        value={val}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, [item.key]: e.target.value }))
                        }
                        placeholder="#1E40AF"
                        className="flex-1 min-w-0 h-8 bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.12] text-[#18181b] dark:text-zinc-100 tabular-nums uppercase"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <hr className="border-t border-[#e5e7eb] dark:border-white/[0.08]" />

          {/* Google Fonts: Heading & Body */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#18181b] dark:text-zinc-100">
              <Type className="w-3.5 h-3.5 text-[#52525b] dark:text-zinc-400" strokeWidth={1.5} />
              <span>{isKo ? "Google Fonts 타이포그래피" : "Google Fonts Pairing"}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="brand-heading-font"
                  className="text-[11px] font-medium text-[#52525b] dark:text-zinc-400 block"
                >
                  {isKo ? "제목 (Heading) 폰트" : "Heading Google Font"}
                </label>
                <Select
                  id="brand-heading-font"
                  value={draft.headingFont}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, headingFont: e.target.value }))
                  }
                  className="w-full h-9 bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.12] text-[#18181b] dark:text-zinc-100"
                >
                  {CURATED_GOOGLE_FONTS.map((f) => (
                    <option key={f.family} value={f.family}>
                      {f.family} ({f.note})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="brand-body-font"
                  className="text-[11px] font-medium text-[#52525b] dark:text-zinc-400 block"
                >
                  {isKo ? "본문 (Body) 폰트" : "Body Google Font"}
                </label>
                <Select
                  id="brand-body-font"
                  value={draft.bodyFont}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, bodyFont: e.target.value }))
                  }
                  className="w-full h-9 bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.12] text-[#18181b] dark:text-zinc-100"
                >
                  {CURATED_GOOGLE_FONTS.map((f) => (
                    <option key={f.family} value={f.family}>
                      {f.family} ({f.note})
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </section>

          <hr className="border-t border-[#e5e7eb] dark:border-white/[0.08]" />

          {/* Brand Logo Upload/URL & Placement */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#18181b] dark:text-zinc-100">
              <ImageIcon className="w-3.5 h-3.5 text-[#52525b] dark:text-zinc-400" strokeWidth={1.5} />
              <span>
                {isKo ? "브랜드 로고 및 워터마크 위치" : "Brand Logo & Watermark Position"}
              </span>
            </div>

            <div className="p-4 rounded-lg bg-[#fafafa] dark:bg-zinc-900/50 border border-[#e5e7eb] dark:border-white/[0.09] space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.svg"
                onChange={handleLogoUpload}
                className="hidden"
              />

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="w-24 h-12 rounded-md bg-white dark:bg-zinc-900 border border-[#e5e7eb] dark:border-white/[0.1] flex items-center justify-center overflow-hidden shrink-0 px-2">
                  {draft.logoUrl ? (
                    <img
                      src={draft.logoUrl}
                      alt="Brand logo preview"
                      className="max-h-9 max-w-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-[11px] text-[#71717a] dark:text-zinc-400">
                      {isKo ? "로고 없음" : "No Logo"}
                    </span>
                  )}
                </div>

                <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <Input
                    type="url"
                    value={draft.logoUrl || ""}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, logoUrl: e.target.value }))
                    }
                    placeholder={
                      isKo
                        ? "로고 이미지 URL 입력 또는 파일 업로드..."
                        : "Paste logo image URL or upload file..."
                    }
                    className="flex-1 h-9 bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.12] text-[#18181b] dark:text-zinc-100 placeholder:text-[#71717a]"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 px-3 py-0 bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.12] text-[#18181b] dark:text-zinc-100 hover:bg-[#f4f4f5] dark:hover:bg-white/[0.06]"
                    icon={<Upload className="w-3.5 h-3.5 text-[#52525b]" strokeWidth={1.5} />}
                  >
                    {isKo ? "업로드" : "Upload"}
                  </Button>
                  {draft.logoUrl && (
                    <IconButton
                      type="button"
                      variant="danger"
                      size="md"
                      onClick={() => setDraft((prev) => ({ ...prev, logoUrl: "" }))}
                      className="h-9 w-9 border border-[#e5e7eb] dark:border-white/[0.1] bg-white dark:bg-zinc-900"
                      title={isKo ? "로고 제거" : "Remove logo"}
                      aria-label={isKo ? "로고 제거" : "Remove logo"}
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </IconButton>
                  )}
                </div>
              </div>

              {/* Position Segmented Control */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3.5 border-t border-[#e5e7eb] dark:border-white/[0.08]">
                <div
                  role="group"
                  aria-label={isKo ? "로고 위치" : "Logo Position"}
                  className="inline-flex flex-wrap items-center gap-0.5 p-0.5 rounded-lg bg-[#f4f4f5] dark:bg-white/[0.06] border border-[#e5e7eb] dark:border-white/[0.09] w-fit"
                >
                  {POSITION_OPTIONS.map((opt) => {
                    const active = draft.logoPosition === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            logoPosition: opt.id,
                            hideLogoOnTitleSlide:
                              opt.id === "hidden-on-title" ? true : prev.hideLogoOnTitleSlide,
                          }))
                        }
                        aria-pressed={active}
                        className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? "bg-white dark:bg-zinc-900 text-[#18181b] dark:text-zinc-100 border border-[#e5e7eb] dark:border-white/[0.12]"
                            : "text-[#52525b] dark:text-zinc-400 hover:text-[#18181b] dark:hover:text-zinc-200 border border-transparent"
                        }`}
                      >
                        {isKo ? opt.labelKo : opt.label}
                      </button>
                    );
                  })}
                </div>

                {draft.logoPosition !== "hidden-on-title" && (
                  <label className="flex items-center gap-2 text-xs text-[#52525b] dark:text-zinc-300 cursor-pointer select-none whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.hideLogoOnTitleSlide)}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          hideLogoOnTitleSlide: e.target.checked,
                        }))
                      }
                      className="rounded border-[#d4d4d8] dark:border-white/20 bg-white dark:bg-zinc-900 accent-[#2563eb] cursor-pointer"
                    />
                    <span>
                      {isKo ? "표지 슬라이드에서 로고 숨기기" : "Hide on title slides"}
                    </span>
                  </label>
                )}
              </div>
            </div>
          </section>

          <hr className="border-t border-[#e5e7eb] dark:border-white/[0.08]" />

          {/* Live Brand Kit Slide Preview */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#18181b] dark:text-zinc-100">
                {isKo ? "실시간 브랜드 적용 미리보기" : "Live Slide Preview"}
              </span>
              <div
                role="group"
                aria-label={isKo ? "미리보기 슬라이드 유형" : "Preview Slide Type"}
                className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#f4f4f5] dark:bg-white/[0.06] border border-[#e5e7eb] dark:border-white/[0.09]"
              >
                {(
                  [
                    { value: "content", label: isKo ? "내용 슬라이드" : "Content Slide" },
                    { value: "title", label: isKo ? "표지 슬라이드" : "Title Slide" },
                  ] as const
                ).map((opt) => {
                  const active = previewSlideType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPreviewSlideType(opt.value)}
                      aria-pressed={active}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? "bg-white dark:bg-zinc-900 text-[#18181b] dark:text-zinc-100 border border-[#e5e7eb] dark:border-white/[0.12]"
                          : "text-[#52525b] dark:text-zinc-400 hover:text-[#18181b] dark:hover:text-zinc-200 border border-transparent"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="relative rounded-xl border p-6 overflow-hidden transition-colors"
              style={{
                backgroundColor: isLightPreview ? "#ffffff" : "#0b1120",
                borderColor: isLightPreview ? "#e5e7eb" : "#273449",
                color: isLightPreview ? "#18181b" : "#f8fafc",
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

              <div className="flex items-center gap-2 mb-2.5">
                <span
                  className="w-4 h-[2px] rounded-full shrink-0"
                  style={{ backgroundColor: draft.primaryColor }}
                />
                <span
                  className="text-[11px] font-medium"
                  style={{ color: isLightPreview ? "#52525b" : "#94a3b8" }}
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
                className="text-xs mt-1.5 max-w-xl leading-relaxed"
                style={{ color: isLightPreview ? "#52525b" : "#94a3b8" }}
              >
                {isKo
                  ? `제목은 ${draft.headingFont}, 본문과 데이터 카드는 ${draft.bodyFont} 폰트로 표시됩니다.`
                  : `Heading uses ${draft.headingFont}; body copy and data cards render in ${draft.bodyFont}.`}
              </p>

              <div className="grid grid-cols-3 gap-3 mt-5">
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
                    className="p-3 rounded-lg border"
                    style={{
                      backgroundColor: isLightPreview ? "#fafafa" : "#151d2e",
                      borderColor: isLightPreview ? "#e5e7eb" : "#273449",
                    }}
                  >
                    <div
                      className="w-7 h-1 rounded-full mb-2"
                      style={{ backgroundColor: card.bar }}
                    />
                    <div
                      className="text-sm font-bold tabular-nums"
                      style={{ fontFamily: formatCssFontFamily(draft.headingFont) }}
                    >
                      {card.val}
                    </div>
                    <div
                      className="text-[10px] mt-0.5"
                      style={{ color: isLightPreview ? "#52525b" : "#94a3b8" }}
                    >
                      {card.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      <ModalFooter
        className="px-6 py-3.5 bg-[#fafafa] dark:bg-zinc-900/80 border-t border-[#e5e7eb] dark:border-white/[0.08]"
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
              className="h-8 px-3 py-0 text-xs font-medium text-[#52525b] hover:text-[#18181b] hover:bg-neutral-200/60 dark:text-zinc-400 dark:hover:text-zinc-100"
              icon={<RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />}
            >
              {isKo ? "브랜드 적용 해제" : "Clear Active Brand"}
            </Button>
          ) : undefined
        }
      >
        <Button
          type="button"
          variant="ghost"
          size="md"
          onClick={() => modalCtx.closeModal("brandKit")}
          className="h-8 px-3.5 py-0 text-xs font-medium text-[#52525b] hover:text-[#18181b] hover:bg-neutral-200/60 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          {isKo ? "닫기" : "Cancel"}
        </Button>
        <Button
          type="button"
          id="btn-save-brand-kit"
          variant="secondary"
          size="md"
          disabled={isSaving}
          onClick={handleSaveKitOnly}
          className="h-8 px-3.5 py-0 text-xs font-medium bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.12] text-[#18181b] dark:text-zinc-100 hover:bg-[#f4f4f5] dark:hover:bg-white/[0.06]"
        >
          {isKo ? "키트 저장" : "Save Kit"}
        </Button>
        <Button
          type="button"
          id="btn-apply-brand-kit-to-deck"
          variant="primary"
          size="md"
          disabled={isSaving}
          onClick={handleApplyToDeck}
          className="h-8 px-4 py-0 text-xs font-medium"
          icon={<Check className="w-3.5 h-3.5" strokeWidth={1.75} />}
        >
          {isKo ? "덱 전체에 적용" : "Apply Brand Kit to Deck"}
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
