import React, { useState, useRef } from "react";
import { X, Upload, ArrowRight, Loader2 } from "lucide-react";
import { SlideData } from "../types";
import { useSlideContext } from "../context/SlideContext";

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
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-[#0e1118] border border-white/[0.1] rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col text-slate-200 font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#121620] border-b border-white/[0.08] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white tracking-tight">
            {isKo ? "문서 가져오기 및 슬라이드 변환" : "Import Document & Generate Slides"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
            aria-label={isKo ? "닫기" : "Close"}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">
              {isKo ? "원본 텍스트 입력 또는 파일 첨부" : "Source text or document file"}
            </span>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".txt,.md,.json,.csv"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-xs text-slate-200 flex items-center space-x-1.5 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-blue-400" />
              <span>{isKo ? "파일 선택 (.txt, .md)" : "Choose File (.txt, .md)"}</span>
            </button>
          </div>

          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={
              isKo
                ? "기존 발표 개요, 보고서 요약, 회의록 텍스트를 붙여넣으세요..."
                : "Paste presentation outlines, executive summaries, or meeting notes..."
            }
            rows={9}
            className="w-full bg-[#090b0f] border border-white/[0.1] focus:border-blue-500 rounded-xl p-3.5 text-xs text-white placeholder-slate-500 focus:outline-none resize-none leading-relaxed"
          />

          {statusMsg && (
            <div className="text-xs text-blue-300 flex items-center space-x-2">
              {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400 shrink-0" />}
              <span>{statusMsg}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#121620] border-t border-white/[0.08] flex justify-end items-center space-x-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-slate-300 hover:bg-white/[0.08] text-xs font-medium transition cursor-pointer"
          >
            {isKo ? "취소" : "Cancel"}
          </button>
          <button
            type="button"
            onClick={handleProcessUpgrade}
            disabled={isProcessing || !rawText.trim()}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer"
          >
            <span>{isKo ? "슬라이드 생성" : "Generate Slides"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
