import React, { useState, useEffect, useRef } from "react";
import { UploadCloud, FileText, Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { useModalContext } from "../context/ModalContext";
import { useSlideContext } from "../context/SlideContext";
import {
  DesignConstitution,
  DEFAULT_DESIGN_CONSTITUTION,
  processConstitutionReferenceFile,
} from "../utils/constitution";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button, IconButton } from "./ui/Button";
import { Switch, Textarea } from "./ui/FormControls";

export const ConstitutionModal: React.FC = () => {
  const modalCtx = useModalContext();
  const slideCtx = useSlideContext();

  const isOpen = modalCtx.isModalOpen("constitution");
  const isKo = slideCtx.language === "ko";

  const [localConstitution, setLocalConstitution] = useState<DesignConstitution>(
    slideCtx.constitution || DEFAULT_DESIGN_CONSTITUTION
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setLocalConstitution(slideCtx.constitution || DEFAULT_DESIGN_CONSTITUTION);
      setIsDragging(false);
      setIsExtracting(false);
      setExtractError(null);
    }
  }, [isOpen, slideCtx.constitution]);

  if (!isOpen) return null;

  const handleFileSelected = async (file: File) => {
    setExtractError(null);
    setIsExtracting(true);
    try {
      const result = await processConstitutionReferenceFile(file);
      setLocalConstitution((prev) => ({
        ...prev,
        rulesText: result.rulesText || prev.rulesText,
        attachedFileName: result.fileName || file.name,
      }));
      slideCtx.triggerToast(
        isKo
          ? `"${file.name}"에서 스타일 규칙이 추출되었습니다.`
          : `Extracted style rules from "${file.name}".`
      );
    } catch (err: any) {
      const msg =
        err?.message ||
        (isKo
          ? "파일에서 스타일 규칙을 추출하는 중 오류가 발생했습니다."
          : "Failed to extract style rules from file.");
      setExtractError(msg);
      slideCtx.triggerToast(msg);
    } finally {
      setIsExtracting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelected(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelected(file);
    }
  };

  const handleSave = () => {
    slideCtx.updateConstitution({
      enabled: localConstitution.enabled,
      rulesText: localConstitution.rulesText.trim(),
      attachedFileName: localConstitution.attachedFileName,
    });
    slideCtx.triggerToast(
      localConstitution.enabled
        ? isKo ? "디자인 헌법이 저장 및 적용되었습니다." : "Design Constitution saved and active."
        : isKo ? "디자인 헌법이 비활성화되었습니다." : "Design Constitution disabled."
    );
    modalCtx.closeModal("constitution");
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => modalCtx.closeModal("constitution")}
      canClose={!isExtracting}
      size="lg"
      height="lg"
      ariaLabel={isKo ? "디자인 헌법 및 거버넌스" : "Design Constitution"}
      dialogClassName="bg-white dark:bg-zinc-950 border-[#e5e7eb] dark:border-white/[0.1] text-[#18181b] dark:text-zinc-100"
    >
      <ModalHeader
        icon={ShieldCheck}
        title={isKo ? "디자인 헌법 및 거버넌스" : "Design Constitution"}
        helpText={
          isKo
            ? "스타일 가이드 문서(.txt, .md, .json, .pdf)를 첨부하거나 어조·금지 표현 규칙을 직접 작성해 AI 슬라이드 생성 및 편집 품질을 일관되게 유지합니다."
            : "Attach a style guide (.txt, .md, .json, .pdf) or specify tone and terminology rules to govern all AI slide generation and edits."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        closeDisabled={isExtracting}
        onClose={() => modalCtx.closeModal("constitution")}
        actions={
          <Switch
            checked={localConstitution.enabled}
            onChange={(next) => setLocalConstitution((prev) => ({ ...prev, enabled: next }))}
            label={
              localConstitution.enabled
                ? isKo ? "활성" : "Active"
                : isKo ? "해제" : "Off"
            }
            className="mr-1 font-medium"
          />
        }
      />

      {/* Body */}
      <ModalBody className="space-y-5 bg-white dark:bg-zinc-950">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.json,.pdf,text/plain,text/markdown,application/json,application/pdf"
              onChange={handleFileInputChange}
              className="hidden"
            />

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !isExtracting && fileInputRef.current?.click()}
              className={`rounded-lg border border-dashed px-4 py-4 transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                isDragging
                  ? "border-[#2563eb] bg-[#eff6ff]/70 dark:bg-blue-500/10"
                  : "border-[#d4d4d8] dark:border-white/15 bg-white dark:bg-zinc-900/40 hover:bg-[#fafafa] hover:border-[#a1a1aa] dark:hover:bg-white/[0.04] dark:hover:border-white/25"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-md bg-[#f4f4f5] dark:bg-white/[0.06] border border-[#e5e7eb] dark:border-white/[0.08] flex items-center justify-center shrink-0">
                  {isExtracting ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#2563eb] dark:text-blue-400" />
                  ) : (
                    <UploadCloud className="w-4 h-4 text-[#52525b] dark:text-zinc-300" strokeWidth={1.5} />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#18181b] dark:text-zinc-100 truncate">
                    {isExtracting
                      ? isKo ? "문서에서 스타일 규칙 추출 중..." : "Extracting style rules..."
                      : isKo ? "스타일 가이드 문서를 드롭하거나 클릭해 첨부" : "Drop or click to attach style guide"}
                  </div>
                  <div className="text-[11px] text-[#52525b] dark:text-zinc-400 mt-0.5">
                    {isKo ? ".txt, .md, .json, .pdf 지원" : "Supports .txt, .md, .json, .pdf"}
                  </div>
                </div>
              </div>

              <span className="px-2.5 py-1 rounded-md border border-[#e5e7eb] dark:border-white/[0.1] bg-white dark:bg-zinc-900 text-[11px] font-medium text-[#18181b] dark:text-zinc-200 whitespace-nowrap shrink-0">
                {isKo ? "파일 선택" : "Browse"}
              </span>
            </div>

            {localConstitution.attachedFileName && (
              <div className="mt-2.5 px-3 py-2 rounded-md border border-[#e5e7eb] dark:border-white/[0.09] bg-[#f9fafb] dark:bg-white/[0.04] flex items-center justify-between text-xs text-[#52525b] dark:text-zinc-300">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-3.5 h-3.5 text-[#52525b] dark:text-zinc-400 shrink-0" strokeWidth={1.5} />
                  <span className="truncate font-medium text-[#18181b] dark:text-zinc-100">
                    {localConstitution.attachedFileName}
                  </span>
                </div>
                <IconButton
                  type="button"
                  variant="danger"
                  size="xs"
                  onClick={() =>
                    setLocalConstitution((prev) => ({ ...prev, attachedFileName: undefined }))
                  }
                  title={isKo ? "첨부 파일 제거" : "Remove file"}
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </IconButton>
              </div>
            )}

            {extractError && (
              <p className="mt-2 text-xs text-red-600 dark:text-red-400">{extractError}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="constitution-rules-textarea"
                className="text-xs font-semibold text-[#18181b] dark:text-zinc-100"
              >
                {isKo ? "어조 및 스타일 지침" : "Tone & Style Guidelines"}
              </label>
              <span className="text-[11px] text-[#52525b] dark:text-zinc-400 font-mono tabular-nums">
                {isKo
                  ? `${localConstitution.rulesText.length}자`
                  : `${localConstitution.rulesText.length} chars`}
              </span>
            </div>
            <Textarea
              id="constitution-rules-textarea"
              rows={8}
              value={localConstitution.rulesText}
              onChange={(e) =>
                setLocalConstitution((prev) => ({ ...prev, rulesText: e.target.value }))
              }
              placeholder={
                isKo
                  ? "원하는 어조, 문체 규칙, 금지 표현 등을 자유롭게 입력하세요..."
                  : "Define required editorial tone, typography constraints, and banned terms..."
              }
              className="bg-white dark:bg-zinc-900 border-[#e5e7eb] dark:border-white/[0.12] text-[#18181b] dark:text-zinc-100 placeholder:text-[#71717a] px-3.5 py-3 sm:text-[13px] resize-y"
            />
          </div>
      </ModalBody>

      <ModalFooter className="px-6 py-3.5 bg-[#fafafa] dark:bg-zinc-900/80 border-t border-[#e5e7eb] dark:border-white/[0.08]">
        <Button
          type="button"
          variant="ghost"
          size="md"
          onClick={() => modalCtx.closeModal("constitution")}
          disabled={isExtracting}
          className="h-8 px-3.5 py-0 text-xs font-medium text-[#52525b] hover:text-[#18181b] hover:bg-neutral-200/60 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          {isKo ? "취소" : "Cancel"}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={handleSave}
          disabled={isExtracting}
          className="h-8 px-4 py-0 text-xs font-medium"
        >
          {isKo ? "저장 및 적용" : "Save & Apply"}
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
