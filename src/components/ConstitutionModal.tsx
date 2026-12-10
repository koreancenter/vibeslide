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
      <ModalBody className="space-y-5">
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
              className={`rounded-xl border border-dashed px-4 py-3.5 transition cursor-pointer flex items-center justify-between gap-3 ${
                isDragging
                  ? "border-[var(--accent-solid)] bg-[var(--accent-tint)]"
                  : "border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent-solid)]"
              }`}
            >
              <div className="flex items-center space-x-3 min-w-0">
                {isExtracting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-ink)] shrink-0" />
                ) : (
                  <UploadCloud className="w-4 h-4 text-[var(--accent-ink)] shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                    {isExtracting
                      ? isKo ? "문서에서 스타일 규칙 추출 중..." : "Extracting style rules..."
                      : isKo ? "스타일 가이드 문서를 드롭하거나 클릭해 첨부" : "Drop or click to attach style guide"}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    {isKo ? ".txt, .md, .json, .pdf 지원" : "Supports .txt, .md, .json, .pdf"}
                  </div>
                </div>
              </div>

              <span className="text-xs font-medium text-[var(--accent-ink)] whitespace-nowrap shrink-0">
                {isKo ? "파일 선택" : "Browse"}
              </span>
            </div>

            {localConstitution.attachedFileName && (
              <div className="mt-2.5 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <div className="flex items-center space-x-2 min-w-0">
                  <FileText className="w-3.5 h-3.5 text-[var(--accent-ink)] shrink-0" />
                  <span className="truncate">{localConstitution.attachedFileName}</span>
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
                  <Trash2 className="w-3.5 h-3.5" />
                </IconButton>
              </div>
            )}

            {extractError && (
              <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{extractError}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="constitution-rules-textarea"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                {isKo ? "어조 및 스타일 지침" : "Tone & Style Guidelines"}
              </label>
              <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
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
              className="sm:text-[13px] resize-y"
            />
          </div>
      </ModalBody>

      <ModalFooter>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={() => modalCtx.closeModal("constitution")}
          disabled={isExtracting}
        >
          {isKo ? "취소" : "Cancel"}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={handleSave}
          disabled={isExtracting}
        >
          {isKo ? "저장 및 적용" : "Save & Apply"}
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
