import React, { useState, useRef } from "react";
import { FileUp, Upload, ArrowRight, Loader2 } from "lucide-react";
import { SlideData } from "../types";
import { useSlideContext } from "../context/SlideContext";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { Textarea } from "./ui/FormControls";

interface AiImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportUpgradedSlides: (slides: SlideData[]) => void;
}

export const AiImportModal: React.FC<AiImportModalProps> = ({
  isOpen,
  onClose,
  onImportUpgradedSlides,
}) => {
  const { constitution, language } = useSlideContext();
  const isKo = language === "ko";
  const [rawText, setRawText] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setRawText(content);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleProcessUpgrade = async () => {
    if (!rawText.trim()) {
      setStatusMsg(
        isKo
          ? "가져올 문서 내용이나 발표 개요를 입력해주세요."
          : "Please enter document content or a presentation outline."
      );
      return;
    }

    setIsProcessing(true);
    setStatusMsg(
      isKo
        ? "문서를 분석하여 16:9 슬라이드 구조로 변환하는 중입니다..."
        : "Analyzing document and structuring 16:9 slides..."
    );

    try {
      const response = await fetch("/api/generate-slides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawData: rawText, constitution }),
      });
      const data = await response.json();

      if (data.slides && Array.isArray(data.slides) && data.slides.length > 0) {
        onImportUpgradedSlides(data.slides);
        setStatusMsg(
          isKo
            ? `${data.slides.length}개의 슬라이드로 변환 완료되었습니다.`
            : `Converted into ${data.slides.length} slides.`
        );
        setTimeout(() => {
          setIsProcessing(false);
          onClose();
        }, 1000);
      } else {
        setStatusMsg(isKo ? "슬라이드 생성에 실패했습니다." : "Failed to generate slides.");
        setIsProcessing(false);
      }
    } catch (err: any) {
      setStatusMsg((isKo ? "오류 발생: " : "Error: ") + (err?.message || (isKo ? "변환 실패" : "Conversion failed")));
      setIsProcessing(false);
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      canClose={!isProcessing}
      size="xl"
      height="md"
      ariaLabel={isKo ? "문서 가져오기 및 슬라이드 변환" : "Import Document & Generate Slides"}
    >
      <ModalHeader
        icon={FileUp}
        title={isKo ? "문서 가져오기 및 슬라이드 변환" : "Import Document & Generate Slides"}
        helpText={
          isKo
            ? "발표 개요, 보고서 요약, 회의록 텍스트를 붙여넣거나 .txt, .md, .json, .csv 파일을 첨부하면 AI가 16:9 슬라이드 구조로 자동 변환합니다."
            : "Paste outlines, reports, or meeting notes—or attach .txt, .md, .json, or .csv files—and AI will structure them into 16:9 slides."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        closeDisabled={isProcessing}
        onClose={onClose}
      />

      <ModalBody className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {isKo ? "원본 텍스트 입력 또는 파일 첨부" : "Source text or document file"}
          </span>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".txt,.md,.json,.csv"
            className="hidden"
          />
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => fileInputRef.current?.click()}
            icon={<Upload className="w-3.5 h-3.5 text-[var(--accent-ink)]" />}
          >
            {isKo ? "파일 선택 (.txt, .md)" : "Choose File (.txt, .md)"}
          </Button>
        </div>

        <Textarea
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={
            isKo
              ? "기존 발표 개요, 보고서 요약, 회의록 텍스트를 붙여넣으세요..."
              : "Paste presentation outlines, executive summaries, or meeting notes..."
          }
          rows={9}
          className="resize-none"
        />

        {statusMsg && (
          <div className="text-xs text-[var(--accent-ink)] flex items-center space-x-2">
            {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-ink)] shrink-0" />}
            <span>{statusMsg}</span>
          </div>
        )}
      </ModalBody>

      <ModalFooter>
        <Button type="button" variant="ghost" size="lg" onClick={onClose} disabled={isProcessing}>
          {isKo ? "취소" : "Cancel"}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={handleProcessUpgrade}
          disabled={isProcessing || !rawText.trim()}
        >
          <span>{isKo ? "슬라이드 생성" : "Generate Slides"}</span>
          <ArrowRight className="w-3.5 h-3.5 inline ml-1" />
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
