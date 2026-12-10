import React, { useState } from "react";
import { Keyboard, Search } from "lucide-react";
import { useSlideContext } from "../context/SlideContext";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { Input, TabBar } from "./ui/FormControls";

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
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      height="lg"
      overlayClassName="select-none"
      ariaLabel={isKo ? "키보드 단축키 안내" : "Keyboard Shortcuts"}
    >
        <ModalHeader
          icon={Keyboard}
          title={isKo ? "키보드 단축키 안내" : "Keyboard Shortcuts"}
          helpText={
            isKo
              ? "발표·편집·캔버스 단축키를 검색하거나 카테고리별로 확인하세요. macOS 환경에서는 Ctrl 대신 Command 키를 사용할 수 있습니다."
              : "Search or filter presentation, editing, and canvas shortcuts. On macOS, use Command instead of Ctrl."
          }
          helpAriaLabel={isKo ? "도움말" : "Help"}
          closeAriaLabel={isKo ? "닫기" : "Close"}
          onClose={onClose}
        />

        {/* Filter bar & Search */}
        <div className="px-6 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          <TabBar
            variant="pill"
            value={activeCategory}
            onChange={setActiveCategory}
            className="pb-1 sm:pb-0 scrollbar-none"
            tabs={CATEGORIES.map((cat) => ({
              value: cat.id,
              label: isKo ? cat.labelKo : cat.labelEn,
            }))}
          />

          <Input
            uiSize="sm"
            surface="canvas"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isKo ? "단축키 또는 기능 검색..." : "Search shortcuts..."}
            leadingIcon={<Search className="w-3.5 h-3.5" />}
            wrapperClassName="shrink-0 sm:w-52"
          />
        </div>

        {/* Flat Shortcuts List */}
        <ModalBody className="px-6 py-3" padded={false}>
          {filteredShortcuts.length === 0 ? (
            <div className="py-12 text-center text-[var(--text-muted)] space-y-2">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {isKo ? "일치하는 단축키가 없습니다." : "No matching shortcuts found."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("all");
                }}
                className="text-[var(--accent-ink)] text-xs hover:underline cursor-pointer"
              >
                {isKo ? "전체 목록 보기" : "Show all shortcuts"}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {filteredShortcuts.map((item, idx) => (
                <div
                  key={idx}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <span className="text-xs text-[var(--text-primary)]">
                    {isKo ? item.descriptionKo : item.descriptionEn}
                  </span>

                  <div className="flex items-center space-x-1 shrink-0">
                    {item.keys.map((k, ki) => (
                      <React.Fragment key={ki}>
                        <kbd className="min-w-[24px] px-2 py-1 rounded-md bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[11px] font-mono font-semibold text-[var(--text-primary)] text-center shadow-2xs">
                          {k}
                        </kbd>
                        {ki < item.keys.length - 1 && (
                          <span className="text-[var(--text-muted)] text-xs">+</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ModalBody>

        <ModalFooter>
          <Button type="button" variant="primary" size="lg" onClick={onClose}>
            {isKo ? "닫기" : "Close"}
          </Button>
        </ModalFooter>
    </ModalShell>
  );
};
