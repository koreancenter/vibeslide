import React, { useState } from "react";
import {
  Globe,
  Share2,
  Code,
  Download,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { useSlideContext } from "../context/SlideContext";
import { generateSelfContainedHtmlBundle } from "../utils/webBundleGenerator";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { Input, Switch, TabBar, Textarea } from "./ui/FormControls";

interface WebPublishModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WebPublishModal: React.FC<WebPublishModalProps> = ({ isOpen, onClose }) => {
  const { slides, currentTheme, language, triggerToast } = useSlideContext();
  const isKo = language === "ko";

  const [activeTab, setActiveTab] = useState<"url" | "embed" | "bundle">("url");
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishedDeck, setPublishedDeck] = useState<{
    id: string;
    shareUrl: string;
    embedUrl: string;
    publishedAt: number;
  } | null>(null);

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [embedWidth, setEmbedWidth] = useState("100%");
  const [embedHeight, setEmbedHeight] = useState("540");
  const [allowFullscreen, setAllowFullscreen] = useState(true);

  if (!isOpen) return null;

  const handlePublish = async () => {
    setIsPublishing(true);
    try {
      const deckTitle =
        slides[0]?.titleKo || slides[0]?.titleId || (isKo ? "프레젠테이션" : "Presentation");
      const res = await fetch("/api/publish-deck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slides,
          theme: currentTheme,
          language,
          title: deckTitle,
        }),
      });

      if (!res.ok) {
        throw new Error(`Publish failed with status ${res.status}`);
      }

      const data = await res.json();
      const publishId = data.publishId || data.deck?.id;
      if (publishId) {
        const origin = window.location.origin;
        setPublishedDeck({
          id: publishId,
          shareUrl: `${origin}/published/${publishId}`,
          embedUrl: `${origin}/embed/${publishId}`,
          publishedAt: data.createdAt || data.deck?.createdAt || Date.now(),
        });
        triggerToast(isKo ? "슬라이드 덱이 웹에 배포되었습니다." : "Deck published to web.");
      } else {
        throw new Error("Invalid publish response");
      }
    } catch (err) {
      console.error("Failed to publish deck:", err);
      triggerToast(
        isKo ? "배포 중 오류가 발생했습니다. 다시 시도해 주세요." : "Publish failed. Please try again."
      );
    } finally {
      setIsPublishing(false);
    }
  };

  const copyToClipboard = (text: string, fieldId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    triggerToast(isKo ? "클립보드에 복사되었습니다." : "Copied to clipboard.");
    setTimeout(() => setCopiedField(null), 2500);
  };

  const handleDownloadOfflineBundle = () => {
    try {
      const deckTitle =
        slides[0]?.titleKo || slides[0]?.titleId || (isKo ? "프레젠테이션" : "Presentation");
      const htmlContent = generateSelfContainedHtmlBundle({
        slides,
        theme: currentTheme,
        defaultLanguage: language,
        title: deckTitle,
      });

      const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${deckTitle.replace(/[\s/\\?%*:|"<>]/g, "_")}_bundle.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      triggerToast(
        isKo ? "오프라인 웹 번들(.html)이 다운로드되었습니다." : "Downloaded offline HTML bundle."
      );
    } catch (err) {
      console.error("Bundle export error:", err);
      triggerToast(
        isKo ? "오프라인 번들 생성에 실패했습니다." : "Failed to generate offline bundle."
      );
    }
  };

  const embedCode = publishedDeck
    ? `<iframe src="${publishedDeck.embedUrl}" width="${embedWidth}" height="${embedHeight}" frameborder="0" ${
        allowFullscreen ? "allowfullscreen" : ""
      } style="border: 1px solid rgba(255,255,255,0.12); border-radius: 12px;" loading="lazy"></iframe>`
    : "";

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      size="2xl"
      height="xl"
      ariaLabel={isKo ? "웹 게시 및 임베드" : "Publish to Web & Embed"}
    >
      <ModalHeader
        icon={Globe}
        title={isKo ? "웹 게시 및 임베드" : "Publish to Web & Embed"}
        helpText={
          isKo
            ? "프레젠테이션의 웹 공유 URL과 반응형 iframe 임베드 코드를 즉시 생성하거나 오프라인에서 바로 열 수 있는 단일 HTML 번들로 다운로드합니다."
            : "Generate a shareable web URL and responsive iframe embed code, or download a self-contained offline HTML bundle."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        onClose={onClose}
      />

        {/* Tab Bar */}
        <TabBar
          value={activeTab}
          onChange={setActiveTab}
          tabs={[
            {
              value: "url",
              label: isKo ? "공유 링크" : "Share Link",
              icon: <Share2 className="w-3.5 h-3.5" />,
            },
            {
              value: "embed",
              label: isKo ? "임베드 코드" : "Embed Code",
              icon: <Code className="w-3.5 h-3.5" />,
            },
            {
              value: "bundle",
              label: isKo ? "오프라인 HTML 번들" : "Offline HTML Bundle",
              icon: <Download className="w-3.5 h-3.5" />,
            },
          ]}
        />

        {/* Body */}
        <ModalBody className="space-y-5 text-[var(--text-secondary)]">
          {/* Flat Publish Status Strip */}
          <div className="pb-5 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {!publishedDeck ? (
              <>
                <div className="text-sm font-medium text-[var(--text-primary)] tabular-nums">
                  {isKo
                    ? `${slides.length}장의 슬라이드 배포 준비 완료`
                    : `${slides.length} slides ready to publish`}
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handlePublish}
                  disabled={isPublishing}
                  icon={
                    isPublishing ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Globe className="w-3.5 h-3.5" />
                    )
                  }
                >
                  {isPublishing
                    ? isKo
                      ? "배포 중..."
                      : "Publishing..."
                    : isKo
                    ? "웹에 게시"
                    : "Publish to Web"}
                </Button>
              </>
            ) : (
              <>
                <div>
                  <div className="text-sm font-medium text-emerald-700 dark:text-emerald-400 font-mono">
                    {isKo ? `배포 완료 · ${publishedDeck.id}` : `Published · ${publishedDeck.id}`}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                    {isKo ? "최근 배포:" : "Last published:"}{" "}
                    {new Date(publishedDeck.publishedAt).toLocaleTimeString()}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="subtle"
                  size="md"
                  onClick={handlePublish}
                  disabled={isPublishing}
                  icon={<RefreshCw className={`w-3.5 h-3.5 ${isPublishing ? "animate-spin" : ""}`} />}
                >
                  {isKo ? "최신 내용 재배포" : "Republish Updates"}
                </Button>
              </>
            )}
          </div>

          {/* Tab 1: Share URL */}
          {activeTab === "url" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-[var(--text-secondary)] block">
                  {isKo ? "독립 실행 웹 링크" : "Standalone Share URL"}
                </label>
                <div className="flex items-center space-x-2">
                  <Input
                    type="text"
                    mono
                    readOnly
                    wrapperClassName="flex-1"
                    className="flex-1"
                    value={
                      publishedDeck
                        ? publishedDeck.shareUrl
                        : isKo
                        ? "상단의 [웹에 게시] 버튼을 눌러 링크를 생성하세요."
                        : "Click Publish to Web above to generate a link."
                    }
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    disabled={!publishedDeck}
                    onClick={() => publishedDeck && copyToClipboard(publishedDeck.shareUrl, "shareUrl")}
                    icon={
                      copiedField === "shareUrl" ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {isKo ? "복사" : "Copy"}
                  </Button>
                  {publishedDeck && (
                    <a
                      href={publishedDeck.shareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 w-8 bg-[var(--bg-canvas)] hover:bg-[var(--hover-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg transition cursor-pointer flex items-center justify-center shrink-0"
                      title={isKo ? "새 탭에서 열기" : "Open in new tab"}
                    >
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </a>
                  )}
                </div>
              </div>

              {publishedDeck && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-medium text-[var(--text-secondary)]">
                    {isKo ? "라이브 미리보기" : "Live Preview"}
                  </div>
                  <div className="w-full aspect-video rounded-lg border border-[var(--border-hairline)] overflow-hidden bg-[var(--bg-subtle)]">
                    <iframe
                      src={publishedDeck.embedUrl}
                      className="w-full h-full border-0"
                      title={isKo ? "게시된 프레젠테이션 미리보기" : "Published presentation preview"}
                      allowFullScreen
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Embed Code */}
          {activeTab === "embed" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-[var(--text-muted)] block mb-1">{isKo ? "너비" : "Width"}</label>
                  <Input
                    type="text"
                    mono
                    value={embedWidth}
                    onChange={(e) => setEmbedWidth(e.target.value)}
                    placeholder={isKo ? "100% 또는 960px" : "100% or 960px"}
                  />
                </div>
                <div>
                  <label className="text-[var(--text-muted)] block mb-1">{isKo ? "높이" : "Height"}</label>
                  <Input
                    type="text"
                    mono
                    value={embedHeight}
                    onChange={(e) => setEmbedHeight(e.target.value)}
                    placeholder="540"
                  />
                </div>
                <div className="flex items-center pt-5">
                  <Switch
                    id="fullscreen-check"
                    checked={allowFullscreen}
                    onChange={setAllowFullscreen}
                    label={isKo ? "전체화면 허용" : "Allow Fullscreen"}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    {isKo ? "반응형 임베드 HTML 코드" : "Responsive Embed HTML"}
                  </label>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={!publishedDeck}
                    onClick={() => publishedDeck && copyToClipboard(embedCode, "embedCode")}
                    icon={
                      copiedField === "embedCode" ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {isKo ? "코드 복사" : "Copy Code"}
                  </Button>
                </div>
                <Textarea
                  readOnly
                  mono
                  rows={4}
                  value={
                    publishedDeck
                      ? embedCode
                      : isKo
                      ? "상단의 [웹에 게시] 버튼을 눌러 임베드 코드를 생성하세요."
                      : "Click Publish to Web above to generate embed code."
                  }
                  className="resize-none"
                />
                <p className="text-[11px] text-[var(--text-muted)]">
                  {isKo
                    ? "노션, 컨플루언스, 사내 위키 및 포털에 이 코드를 붙여넣어 바로 재생할 수 있습니다."
                    : "Paste this iframe snippet into Notion, Confluence, or internal wikis."}
                </p>
              </div>
            </div>
          )}

          {/* Tab 3: Offline Bundle */}
          {activeTab === "bundle" && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium text-[var(--text-primary)] mb-1.5">
                  {isKo ? "단일 파일 오프라인 웹 번들" : "Self-Contained Offline HTML Bundle"}
                </h4>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  {isKo
                    ? "외부 네트워크나 서버 없이 단일 HTML 파일만으로 16:9 프레젠테이션, 레이저 포인터, 단축키, 발표자 노트 기능을 모두 실행할 수 있습니다."
                    : "Run the full 16:9 presentation, laser pointer, shortcuts, and speaker notes offline in a single HTML file."}
                </p>
              </div>

              <ul className="list-disc list-inside space-y-1 text-[var(--text-secondary)] text-xs">
                <li>
                  {isKo
                    ? "외부 스크립트 호출 없이 브라우저에서 독립 렌더링"
                    : "Zero external dependencies or network requests"}
                </li>
                <li>
                  {isKo
                    ? "화면 크기에 맞춘 16:9 반응형 비율 자동 지원"
                    : "Responsive 16:9 viewport scaling"}
                </li>
                <li>
                  {isKo
                    ? "다국어 및 이중 언어 전환 지원"
                    : "Multi-language & bilingual switching"}
                </li>
                <li>
                  {isKo
                    ? "발표자 노트, 타이머, 레이저 포인터 내장"
                    : "Built-in speaker notes, timer, and laser pointer"}
                </li>
              </ul>

              <div className="pt-1">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handleDownloadOfflineBundle}
                  icon={<Download className="w-3.5 h-3.5" />}
                >
                  {isKo ? "오프라인 HTML 파일 다운로드" : "Download Offline HTML"}
                </Button>
              </div>
            </div>
          )}
        </ModalBody>

        <ModalFooter>
          <Button type="button" variant="secondary" size="md" onClick={onClose}>
            {isKo ? "닫기" : "Close"}
          </Button>
        </ModalFooter>
    </ModalShell>
  );
};
