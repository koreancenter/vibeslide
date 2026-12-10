import React, { useState, useEffect } from "react";
import {
  Cloud,
  FileText,
  RefreshCw,
  AlertCircle,
  Search,
  ExternalLink,
  Sliders,
  History,
  FileCode,
  Link2,
  FileSpreadsheet,
  FolderOpen,
} from "lucide-react";
import {
  DriveFileItem,
  DriveSyncConfig,
  DriveSyncLog,
  Language,
  SlideData,
} from "../types";
import {
  fetchDriveFileContent,
  fetchDriveFileMetadata,
  listDriveFiles,
  parseAndSyncSlideContent,
  requestGoogleDriveAccessToken,
  saveDriveSyncConfig,
  addDriveSyncLog,
  loadDriveSyncLogs,
} from "../utils/googleDriveSync";
import { useModalContext } from "../context/ModalContext";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button, IconButton } from "./ui/Button";
import { Input, Switch, TabBar } from "./ui/FormControls";

interface GoogleDriveSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  syncConfig: DriveSyncConfig;
  onUpdateSyncConfig: (config: DriveSyncConfig) => void;
  currentSlides: SlideData[];
  onApplySyncedSlides: (newSlides: SlideData[], sourceFileName: string) => void;
  language: Language;
  onManualSyncTrigger: () => Promise<void>;
  isSyncingNow: boolean;
}

export const GoogleDriveSyncModal: React.FC<GoogleDriveSyncModalProps> = ({
  isOpen,
  onClose,
  syncConfig,
  onUpdateSyncConfig,
  currentSlides,
  onApplySyncedSlides,
  language,
  onManualSyncTrigger,
  isSyncingNow,
}) => {
  const modalCtx = useModalContext();
  const isKo = language === "ko";
  const [activeTab, setActiveTab] = useState<"browse" | "settings" | "logs" | "preview">("browse");
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [manualFileIdInput, setManualFileIdInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncLogs, setSyncLogs] = useState<DriveSyncLog[]>([]);
  const [previewContent, setPreviewContent] = useState<string>("");
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [filterType, setFilterType] = useState<"all" | "md" | "txt" | "json" | "doc">("all");

  useEffect(() => {
    if (isOpen) {
      setSyncLogs(loadDriveSyncLogs());
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && syncConfig.isConnected && syncConfig.accessToken) {
      fetchFiles();
    }
  }, [isOpen, syncConfig.isConnected, syncConfig.accessToken]);

  const fetchFiles = async (query = searchQuery) => {
    if (!syncConfig.accessToken) return;
    setLoadingFiles(true);
    setAuthError(null);
    try {
      const files = await listDriveFiles(syncConfig.accessToken, query);
      setDriveFiles(files);
    } catch (err: any) {
      console.error("Failed to list files:", err);
      setAuthError(
        err?.message || (isKo ? "구글 드라이브 파일 목록을 불러오지 못했습니다." : "Failed to load Drive files.")
      );
    } finally {
      setLoadingFiles(false);
    }
  };

  const handleConnectGoogleDrive = async () => {
    setAuthError(null);
    try {
      const { accessToken, expiresIn } = await requestGoogleDriveAccessToken();
      const newConfig: DriveSyncConfig = {
        ...syncConfig,
        isConnected: true,
        accessToken,
        tokenExpiresAt: Date.now() + expiresIn * 1000,
      };
      onUpdateSyncConfig(newConfig);
      saveDriveSyncConfig(newConfig);

      addDriveSyncLog({
        fileName: isKo ? "구글 드라이브 계정" : "Google Drive Account",
        changeDetected: false,
        message: isKo ? "구글 드라이브 계정 연결 성공" : "Google Drive connected",
        status: "success",
      });
      setSyncLogs(loadDriveSyncLogs());
    } catch (err: any) {
      console.error("OAuth connection failed:", err);
      setAuthError(
        err?.message || (isKo ? "구글 드라이브 인증에 실패했습니다." : "Google Drive authentication failed.")
      );
    }
  };

  const handleDisconnect = () => {
    const newConfig: DriveSyncConfig = {
      ...syncConfig,
      isConnected: false,
      accessToken: null,
      tokenExpiresAt: null,
      fileId: null,
      fileName: null,
      fileMimeType: null,
      lastModifiedTime: null,
    };
    onUpdateSyncConfig(newConfig);
    saveDriveSyncConfig(newConfig);
    setDriveFiles([]);

    addDriveSyncLog({
      fileName: "Google Drive",
      changeDetected: false,
      message: isKo ? "구글 드라이브 연결 해제됨" : "Disconnected from Google Drive",
      status: "pending",
    });
    setSyncLogs(loadDriveSyncLogs());
  };

  const handleSelectFile = async (file: DriveFileItem) => {
    try {
      const newConfig: DriveSyncConfig = {
        ...syncConfig,
        fileId: file.id,
        fileName: file.name,
        fileMimeType: file.mimeType,
        lastModifiedTime: file.modifiedTime,
        lastSyncedAt: Date.now(),
      };
      onUpdateSyncConfig(newConfig);
      saveDriveSyncConfig(newConfig);

      if (syncConfig.accessToken) {
        setLoadingPreview(true);
        const content = await fetchDriveFileContent(file.id, syncConfig.accessToken, file.mimeType);
        setPreviewContent(content);

        const { slides, message } = await parseAndSyncSlideContent(content, file.name, currentSlides);
        onApplySyncedSlides(slides, file.name);

        addDriveSyncLog({
          fileName: file.name,
          changeDetected: true,
          message: isKo ? `소스 파일 연동 완료: ${message}` : `Linked file: ${message}`,
          status: "success",
          slidesCount: slides.length,
        });
        setSyncLogs(loadDriveSyncLogs());
      }
    } catch (err: any) {
      console.error("File selection sync error:", err);
      setAuthError(
        err?.message || (isKo ? "파일 연동 및 동기화 중 오류가 발생했습니다." : "Failed to link and sync file.")
      );
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConnectDirectId = async () => {
    if (!manualFileIdInput.trim() || !syncConfig.accessToken) return;

    let fileId = manualFileIdInput.trim();
    const match = fileId.match(/[-\w]{25,}/);
    if (match) {
      fileId = match[0];
    }

    try {
      setLoadingFiles(true);
      const meta = await fetchDriveFileMetadata(fileId, syncConfig.accessToken);
      await handleSelectFile(meta);
      setManualFileIdInput("");
    } catch (err: any) {
      setAuthError(
        err?.message || (isKo ? "입력한 파일 ID 또는 링크를 찾을 수 없습니다." : "Could not find file ID or link.")
      );
    } finally {
      setLoadingFiles(false);
    }
  };

  const handleLoadPreview = async () => {
    if (!syncConfig.fileId || !syncConfig.accessToken) return;
    setLoadingPreview(true);
    try {
      const content = await fetchDriveFileContent(
        syncConfig.fileId,
        syncConfig.accessToken,
        syncConfig.fileMimeType || undefined
      );
      setPreviewContent(content);
    } catch (err) {
      console.error("Preview load failed:", err);
    } finally {
      setLoadingPreview(false);
    }
  };

  if (!isOpen) return null;

  const filteredFiles = driveFiles.filter((f) => {
    if (filterType === "md") return f.name.endsWith(".md") || f.mimeType.includes("markdown");
    if (filterType === "txt") return f.name.endsWith(".txt") || f.mimeType === "text/plain";
    if (filterType === "json") return f.name.endsWith(".json") || f.mimeType === "application/json";
    if (filterType === "doc") return f.mimeType.includes("google-apps.document") || f.mimeType.includes("presentation");
    return true;
  });

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      size="3xl"
      height="xl"
      ariaLabel={isKo ? "구글 드라이브 동기화" : "Google Drive Sync"}
    >
      <ModalHeader
        icon={Cloud}
        title={isKo ? "구글 드라이브 동기화" : "Google Drive Sync"}
        helpText={
          isKo
            ? "구글 드라이브에 저장된 발표 대본, 마크다운 문서(.md), 슬라이드 초안을 연동해 변경 사항을 프레젠테이션에 자동 동기화합니다."
            : "Link scripts, Markdown docs, or drafts stored in Google Drive to automatically sync updates into your slides."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        onClose={onClose}
      />

        {/* Flat Connection Bar */}
        <div className="px-6 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          {syncConfig.isConnected ? (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-2">
                <span className="text-[var(--text-muted)]">{isKo ? "연동 파일" : "Linked"}</span>
                <span className="font-medium text-[var(--accent-ink)]">
                  {syncConfig.fileName || (isKo ? "선택된 파일 없음" : "None selected")}
                </span>
              </div>

              {syncConfig.fileName && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={onManualSyncTrigger}
                  disabled={isSyncingNow}
                  icon={<RefreshCw className={`w-3.5 h-3.5 ${isSyncingNow ? "animate-spin" : ""}`} />}
                >
                  {isSyncingNow
                    ? isKo
                      ? "동기화 중..."
                      : "Syncing..."
                    : isKo
                    ? "지금 동기화"
                    : "Sync Now"}
                </Button>
              )}

              <Button
                type="button"
                variant="subtle"
                size="sm"
                onClick={() => {
                  onClose();
                  modalCtx.openModal("ragDiffReview");
                }}
              >
                {isKo ? "참조 문서 비교 분석" : "Reference Diff"}
              </Button>
            </div>
          ) : (
            <div className="flex items-center space-x-3 text-[var(--text-secondary)]">
              <span className="text-[var(--text-muted)]">
                {isKo ? "연결되지 않음" : "Not connected"}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  modalCtx.openModal("ragDiffReview");
                }}
                className="text-[var(--accent-ink)] hover:underline font-medium cursor-pointer"
              >
                {isKo ? "참조 문서 비교" : "Reference Diff"}
              </button>
            </div>
          )}

          <div className="flex items-center space-x-2">
            {syncConfig.isConnected ? (
              <Button
                type="button"
                variant="subtle"
                size="sm"
                onClick={handleDisconnect}
                className="hover:bg-rose-500/15 hover:text-rose-700 dark:hover:text-rose-200"
              >
                {isKo ? "연결 해제" : "Disconnect"}
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleConnectGoogleDrive}
                icon={<Cloud className="w-3.5 h-3.5" />}
              >
                {isKo ? "구글 드라이브 연결" : "Connect Drive"}
              </Button>
            )}
          </div>
        </div>

        {/* Error Alert */}
        {authError && (
          <div className="px-6 py-2.5 bg-rose-500/10 border-b border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{authError}</span>
            </div>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="text-rose-700 dark:text-rose-300 hover:underline cursor-pointer whitespace-nowrap"
            >
              {isKo ? "닫기" : "Dismiss"}
            </button>
          </div>
        )}

        {/* Tabs Bar */}
        <TabBar
          value={activeTab}
          onChange={(next) => {
            setActiveTab(next);
            if (next === "preview") handleLoadPreview();
            if (next === "logs") setSyncLogs(loadDriveSyncLogs());
          }}
          className="bg-[var(--bg-canvas)]"
          tabs={[
            {
              value: "browse",
              label: isKo ? "파일 탐색" : "Browse Files",
              icon: <FolderOpen className="w-3.5 h-3.5" />,
            },
            {
              value: "settings",
              label: isKo ? "자동 동기화 설정" : "Sync Settings",
              icon: <Sliders className="w-3.5 h-3.5" />,
            },
            {
              value: "preview",
              label: isKo ? "원본 미리보기" : "Source Preview",
              icon: <FileCode className="w-3.5 h-3.5" />,
            },
            {
              value: "logs",
              label: (
                <span className="tabular-nums">
                  {isKo ? `동기화 기록 (${syncLogs.length})` : `Logs (${syncLogs.length})`}
                </span>
              ),
              icon: <History className="w-3.5 h-3.5" />,
            },
          ]}
        />

        {/* Tab Contents */}
        <ModalBody>
          {activeTab === "browse" && (
            <div className="space-y-4">
              {!syncConfig.isConnected ? (
                <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                  <Cloud className="w-8 h-8 text-[var(--accent-ink)]" />
                  <h4 className="font-sans text-base font-semibold text-[var(--text-primary)] tracking-tight">
                    {isKo ? "구글 드라이브 계정을 연결하세요" : "Connect Your Google Drive"}
                  </h4>
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={handleConnectGoogleDrive}
                  >
                    {isKo ? "계정 연결하기" : "Connect Account"}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Direct Link / ID Input */}
                  <div className="flex items-center space-x-2">
                    <Input
                      type="text"
                      leadingIcon={<Link2 className="w-3.5 h-3.5 text-[var(--accent-ink)]" />}
                      wrapperClassName="flex-1"
                      value={manualFileIdInput}
                      onChange={(e) => setManualFileIdInput(e.target.value)}
                      placeholder={
                        isKo
                          ? "구글 드라이브 공유 링크 또는 파일 ID 입력..."
                          : "Paste Google Drive share link or file ID..."
                      }
                    />
                    <Button
                      type="button"
                      variant="subtle"
                      size="md"
                      onClick={handleConnectDirectId}
                      disabled={!manualFileIdInput.trim() || loadingFiles}
                    >
                      {isKo ? "직접 연동" : "Link ID"}
                    </Button>
                  </div>

                  {/* Search & Filter */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
                    <Input
                      type="text"
                      uiSize="sm"
                      leadingIcon={<Search className="w-3.5 h-3.5" />}
                      wrapperClassName="flex-1 min-w-[200px]"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && fetchFiles(searchQuery)}
                      placeholder={isKo ? "파일명 검색..." : "Search files..."}
                    />

                    <TabBar
                      variant="pill"
                      value={filterType}
                      onChange={setFilterType}
                      tabs={[
                        { value: "all", label: isKo ? "전체" : "All" },
                        { value: "md", label: ".md" },
                        { value: "txt", label: ".txt" },
                        { value: "json", label: ".json" },
                        { value: "doc", label: isKo ? "문서" : "Docs" },
                      ]}
                    />

                    <IconButton
                      type="button"
                      variant="subtle"
                      size="md"
                      onClick={() => fetchFiles(searchQuery)}
                      disabled={loadingFiles}
                      title={isKo ? "새로고침" : "Refresh"}
                      aria-label={isKo ? "새로고침" : "Refresh"}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingFiles ? "animate-spin" : ""}`} />
                    </IconButton>
                  </div>

                  {/* Flat File List */}
                  {loadingFiles ? (
                    <div className="py-12 text-center text-xs text-[var(--text-muted)] flex flex-col items-center space-y-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-[var(--accent-ink)]" />
                      <span>{isKo ? "파일 목록을 불러오는 중입니다..." : "Loading files..."}</span>
                    </div>
                  ) : filteredFiles.length === 0 ? (
                    <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                      {isKo
                        ? "일치하는 파일이 없습니다. 상단 입력란에 파일 ID를 직접 입력할 수도 있습니다."
                        : "No matching files. You can also enter a file ID directly above."}
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--border-hairline)]">
                      {filteredFiles.map((file) => {
                        const isSelected = syncConfig.fileId === file.id;

                        return (
                          <div
                            key={file.id}
                            className={`py-3 px-2 flex items-center justify-between gap-3 rounded-lg transition ${
                              isSelected ? "bg-[var(--accent-tint)]" : "hover:bg-[var(--hover-surface)]"
                            }`}
                          >
                            <div className="flex items-center space-x-3 flex-1 min-w-0">
                              {file.mimeType.includes("markdown") || file.name.endsWith(".md") ? (
                                <FileCode className="w-4 h-4 text-[var(--accent-ink)] shrink-0" />
                              ) : file.mimeType.includes("sheet") || file.name.endsWith(".csv") ? (
                                <FileSpreadsheet className="w-4 h-4 text-[var(--accent-ink)] shrink-0" />
                              ) : (
                                <FileText className="w-4 h-4 text-[var(--accent-ink)] shrink-0" />
                              )}

                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-medium text-[var(--text-primary)] truncate" title={file.name}>
                                  {file.name}
                                </div>
                                <div className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                                  {isKo ? "수정" : "Modified"}: {new Date(file.modifiedTime).toLocaleDateString()}{" "}
                                  {new Date(file.modifiedTime).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                  {file.size ? ` · ${(parseInt(file.size, 10) / 1024).toFixed(1)} KB` : ""}
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 flex items-center space-x-2">
                              {file.webViewLink && (
                                <a
                                  href={file.webViewLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 rounded-lg hover:bg-[var(--hover-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                                  title={isKo ? "새 탭에서 열기" : "Open in new tab"}
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}

                              {isSelected ? (
                                <span className="text-xs font-medium text-[var(--accent-ink)] px-2">
                                  {isKo ? "연동 중" : "Linked"}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleSelectFile(file)}
                                  className="px-3 py-1.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--accent-solid)] border border-[var(--border-strong)] hover:border-[var(--accent-solid)] text-[var(--text-primary)] hover:text-white text-xs font-medium transition cursor-pointer whitespace-nowrap"
                                >
                                  {isKo ? "연동하기" : "Link"}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === "settings" && (
            <div className="space-y-6 divide-y divide-[var(--border-hairline)]">
              <div className="pb-5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-[var(--text-primary)]">
                    {isKo ? "실시간 자동 동기화" : "Real-time Auto Sync"}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    {isKo
                      ? "드라이브 문서가 수정되면 변경사항을 감지해 슬라이드에 반영합니다."
                      : "Automatically detects edits in your linked Drive document."}
                  </div>
                </div>
                <Switch
                  checked={syncConfig.autoSync}
                  onChange={(checked) => {
                    const updated = { ...syncConfig, autoSync: checked };
                    onUpdateSyncConfig(updated);
                    saveDriveSyncConfig(updated);
                  }}
                  ariaLabel={isKo ? "실시간 자동 동기화" : "Real-time Auto Sync"}
                />
              </div>

              <div className="pb-5 space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-medium text-[var(--text-primary)]">
                      {isKo ? "변경 감지 주기" : "Polling Interval"}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      {isKo
                        ? "문서 수정 시각을 확인하는 간격입니다."
                        : "How often to check for document updates."}
                    </div>
                  </div>
                  <span className="text-xs font-mono text-[var(--accent-ink)] tabular-nums">
                    {isKo ? `${syncConfig.intervalSeconds}초 간격` : `Every ${syncConfig.intervalSeconds}s`}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[5, 10, 30, 60].map((sec) => (
                    <button
                      type="button"
                      key={sec}
                      onClick={() => {
                        const updated = { ...syncConfig, intervalSeconds: sec };
                        onUpdateSyncConfig(updated);
                        saveDriveSyncConfig(updated);
                      }}
                      className={`py-2 rounded-lg text-xs font-medium border transition cursor-pointer tabular-nums ${
                        syncConfig.intervalSeconds === sec
                          ? "bg-[var(--accent-tint)] text-[var(--accent-ink)] border-[var(--accent-solid)]"
                          : "bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] border-[var(--border-hairline)]"
                      }`}
                    >
                      {isKo ? `${sec}초` : `${sec}s`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <div className="text-xs font-medium text-[var(--text-primary)]">
                    {isKo ? "변경사항 반영 방식" : "Apply Mode"}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    {isKo
                      ? "수정이 감지되었을 때 반영 방법을 선택합니다."
                      : "Choose how updates are applied when detected."}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...syncConfig, syncMode: "auto-apply" as const };
                      onUpdateSyncConfig(updated);
                      saveDriveSyncConfig(updated);
                    }}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      syncConfig.syncMode === "auto-apply"
                        ? "bg-[var(--accent-tint)] border-[var(--accent-solid)] text-[var(--text-primary)]"
                        : "bg-[var(--bg-surface)] hover:border-[var(--border-strong)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <div className="font-medium text-xs text-[var(--text-primary)]">
                      {isKo ? "자동 즉시 반영" : "Auto-Apply"}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-1">
                      {isKo
                        ? "파일 저장 시 즉시 분석하여 슬라이드를 갱신합니다."
                        : "Updates slides automatically whenever the file changes."}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...syncConfig, syncMode: "prompt" as const };
                      onUpdateSyncConfig(updated);
                      saveDriveSyncConfig(updated);
                    }}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      syncConfig.syncMode === "prompt"
                        ? "bg-[var(--accent-tint)] border-[var(--accent-solid)] text-[var(--text-primary)]"
                        : "bg-[var(--bg-surface)] hover:border-[var(--border-strong)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <div className="font-medium text-xs text-[var(--text-primary)]">
                      {isKo ? "알림 후 반영" : "Prompt Before Applying"}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-1">
                      {isKo
                        ? "알림이 표시되면 사용자가 확인 후 반영합니다."
                        : "Shows a notification banner so you can confirm first."}
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "preview" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--text-muted)]">
                  {isKo ? "연동 파일" : "Linked file"}{" "}
                  <strong className="text-[var(--text-primary)] ml-1">
                    {syncConfig.fileName || (isKo ? "없음" : "None")}
                  </strong>
                </span>
                <Button
                  type="button"
                  variant="subtle"
                  size="sm"
                  onClick={handleLoadPreview}
                  disabled={loadingPreview || !syncConfig.fileId}
                  icon={<RefreshCw className={`w-3 h-3 ${loadingPreview ? "animate-spin" : ""}`} />}
                >
                  {isKo ? "다시 불러오기" : "Reload"}
                </Button>
              </div>

              {loadingPreview ? (
                <div className="py-12 text-center text-xs text-[var(--text-muted)] flex flex-col items-center space-y-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-[var(--accent-ink)]" />
                  <span>{isKo ? "최신 내용을 불러오는 중입니다..." : "Loading latest content..."}</span>
                </div>
              ) : (
                <pre className="p-4 bg-[var(--bg-surface)] rounded-xl border border-[var(--border-hairline)] text-xs font-mono text-[var(--text-secondary)] overflow-x-auto max-h-[340px] whitespace-pre-wrap leading-relaxed">
                  {previewContent ||
                    (isKo
                      ? "연동된 파일의 원본 내용이 여기에 표시됩니다."
                      : "Raw contents of the linked file will appear here.")}
                </pre>
              )}
            </div>
          )}

          {activeTab === "logs" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pb-2 border-b border-[var(--border-hairline)]">
                <span>{isKo ? "최근 동기화 기록" : "Recent Sync Activity"}</span>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem("kind_2026_drive_sync_logs");
                    setSyncLogs([]);
                  }}
                  className="text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-300 transition cursor-pointer"
                >
                  {isKo ? "기록 비우기" : "Clear Logs"}
                </button>
              </div>

              {syncLogs.length === 0 ? (
                <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                  {isKo ? "기록된 동기화 내역이 없습니다." : "No sync activity recorded yet."}
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-hairline)] max-h-[340px] overflow-y-auto">
                  {syncLogs.map((log) => (
                    <div key={log.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center space-x-2">
                          <span className="font-medium text-[var(--text-primary)]">{log.fileName}</span>
                          {log.slidesCount !== undefined && (
                            <span className="text-[11px] text-[var(--accent-ink)] tabular-nums">
                              {isKo ? `${log.slidesCount}장 반영` : `${log.slidesCount} slides`}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--text-muted)]">{log.message}</p>
                      </div>

                      <span className="text-[11px] text-[var(--text-muted)] font-mono shrink-0 tabular-nums">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </ModalBody>

        <ModalFooter
          left={
            <span className="text-[var(--text-muted)] tabular-nums">
              {syncConfig.autoSync
                ? isKo
                  ? `자동 감지 활성 · ${syncConfig.intervalSeconds}초 간격`
                  : `Auto-sync on · ${syncConfig.intervalSeconds}s`
                : isKo
                ? "수동 동기화"
                : "Manual sync"}
            </span>
          }
        >
          <Button type="button" variant="subtle" size="lg" onClick={onClose}>
            {isKo ? "닫기" : "Close"}
          </Button>
        </ModalFooter>
    </ModalShell>
  );
};
