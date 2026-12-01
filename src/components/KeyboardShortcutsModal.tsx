import React, { useState } from "react";
import { X, Search } from "lucide-react";
import { useSlideContext } from "../context/SlideContext";

interface ShortcutItem {
  keys: string[];
  descriptionKo: string;
  descriptionEn: string;
  category: "presentation" | "editing" | "canvas" | "system";
}

const SHORTCUT_LIST: ShortcutItem[] = [
  { keys: ["F5"], descriptionKo: "16:9 전체화면 프레젠테이션 시작", descriptionEn: "Start 16:9 fullscreen presentation", category: "presentation" },
  { keys: ["Ctrl", "Enter"], descriptionKo: "전체화면 발표 모드 전환", descriptionEn: "Enter presentation mode", category: "presentation" },
  { keys: ["→", "Space", "PageDown"], descriptionKo: "다음 슬라이드로 이동", descriptionEn: "Next slide", category: "presentation" },
  { keys: ["←", "PageUp"], descriptionKo: "이전 슬라이드로 이동", descriptionEn: "Previous slide", category: "presentation" },
  { keys: ["Home", "End"], descriptionKo: "첫 번째 또는 마지막 슬라이드로 이동", descriptionEn: "Jump to first or last slide", category: "presentation" },
  { keys: ["T"], descriptionKo: "슬라이드 전환 효과 메뉴 열기", descriptionEn: "Open slide transitions", category: "presentation" },
  { keys: ["L"], descriptionKo: "발표 모드 레이저 포인터 전환", descriptionEn: "Toggle presenter laser pointer", category: "presentation" },
  { keys: ["N"], descriptionKo: "발표자 대본 오버레이 전환", descriptionEn: "Toggle speaker notes overlay", category: "presentation" },
  { keys: ["Esc"], descriptionKo: "발표 모드 종료 및 열린 창 닫기", descriptionEn: "Exit presenter or close modal", category: "presentation" },
  { keys: ["Ctrl", "Z"], descriptionKo: "실행 취소", descriptionEn: "Undo last edit", category: "editing" },
  { keys: ["Ctrl", "Y"], descriptionKo: "다시 실행", descriptionEn: "Redo edit", category: "editing" },
  { keys: ["Ctrl", "Shift", "Z"], descriptionKo: "다시 실행 대체 단축키", descriptionEn: "Alternative Redo", category: "editing" },
  { keys: ["Ctrl", "H"], descriptionKo: "편집 히스토리 창 열기", descriptionEn: "Open edit history", category: "editing" },
  { keys: ["Ctrl", "N"], descriptionKo: "새 슬라이드 추가", descriptionEn: "Add new slide", category: "editing" },
  { keys: ["Ctrl", "B"], descriptionKo: "좌측 슬라이드 목록 패널 전환", descriptionEn: "Toggle left sidebar panel", category: "canvas" },
  { keys: ["Ctrl", "K"], descriptionKo: "명령어 프롬프트 바 열기", descriptionEn: "Open AI command bar", category: "canvas" },
  { keys: ["Ctrl", "D"], descriptionKo: "현재 슬라이드 복제", descriptionEn: "Duplicate current slide", category: "editing" },
  { keys: ["Ctrl", "+"], descriptionKo: "슬라이드 캔버스 확대", descriptionEn: "Zoom in canvas", category: "canvas" },
  { keys: ["Ctrl", "-"], descriptionKo: "슬라이드 캔버스 축소", descriptionEn: "Zoom out canvas", category: "canvas" },
  { keys: ["Ctrl", "0"], descriptionKo: "캔버스 배율 기본값 복원", descriptionEn: "Reset canvas zoom", category: "canvas" },
  { keys: ["Ctrl", "P"], descriptionKo: "PDF 내보내기 및 인쇄", descriptionEn: "Export PDF & Print", category: "system" },
  { keys: ["?"], descriptionKo: "단축키 안내 열기", descriptionEn: "Open keyboard shortcuts", category: "system" },
];

const CATEGORIES = [
  { id: "all", labelKo: "전체", labelEn: "All" },
  { id: "presentation", labelKo: "발표", labelEn: "Present" },
  { id: "editing", labelKo: "편집", labelEn: "Editing" },
  { id: "canvas", labelKo: "캔버스", labelEn: "Canvas" },
  { id: "system", labelKo: "인쇄 및 기타", labelEn: "System" },
];

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { language } = useSlideContext();
  const isKo = language === "ko";
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  if (!isOpen) return null;

  const filteredShortcuts = SHORTCUT_LIST.filter((item) => {
    const matchesCategory = activeCategory === "all" || item.category === activeCategory;
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      item.descriptionKo.toLowerCase().includes(query) ||
      item.descriptionEn.toLowerCase().includes(query) ||
      item.keys.some((k) => k.toLowerCase().includes(query));
    return matchesCategory && matchesSearch;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn select-none"
      onClick={onClose}
    >
      <div
        className="bg-[#0e1118] border border-white/[0.1] rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-slate-200 font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between bg-[#121620]">
          <h2 className="text-sm font-semibold text-white tracking-tight">
            {isKo ? "키보드 단축키 안내" : "Keyboard Shortcuts"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label={isKo ? "닫기" : "Close"}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter bar & Search */}
        <div className="px-6 py-3 bg-[#0e1118] border-b border-white/[0.08] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex items-center space-x-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {CATEGORIES.map((cat) => (
              <button
                type="button"
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                  activeCategory === cat.id
                    ? "bg-white/[0.1] text-white"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.06]"
                }`}
              >
                {isKo ? cat.labelKo : cat.labelEn}
              </button>
            ))}
          </div>

          <div className="relative shrink-0 sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isKo ? "단축키 또는 기능 검색..." : "Search shortcuts..."}
              className="w-full bg-[#090b0f] border border-white/[0.1] focus:border-blue-500 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Flat Shortcuts List */}
        <div className="flex-1 overflow-y-auto px-6 py-3">
          {filteredShortcuts.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <p className="text-xs font-medium text-slate-300">
                {isKo ? "일치하는 단축키가 없습니다." : "No matching shortcuts found."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("all");
                }}
                className="text-blue-400 text-xs hover:underline cursor-pointer"
              >
                {isKo ? "전체 목록 보기" : "Show all shortcuts"}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {filteredShortcuts.map((item, idx) => (
                <div
                  key={idx}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <span className="text-xs text-slate-200">
                    {isKo ? item.descriptionKo : item.descriptionEn}
                  </span>

                  <div className="flex items-center space-x-1 shrink-0">
                    {item.keys.map((k, ki) => (
                      <React.Fragment key={ki}>
                        <kbd className="min-w-[24px] px-2 py-1 rounded-md bg-[#090b0f] border border-white/[0.12] text-[11px] font-mono font-semibold text-slate-200 text-center">
                          {k}
                        </kbd>
                        {ki < item.keys.length - 1 && (
                          <span className="text-slate-500 text-xs">+</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#121620] border-t border-white/[0.08] flex items-center justify-between text-xs text-slate-400">
          <span className="text-[11px]">
            {isKo
              ? "맥 환경에서는 Ctrl 대신 Command 키를 사용할 수 있습니다."
              : "Use Command instead of Ctrl on macOS."}
          </span>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition cursor-pointer"
          >
            {isKo ? "닫기" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
};
