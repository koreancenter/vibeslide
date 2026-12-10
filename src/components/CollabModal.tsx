import React, { useState } from "react";
import { Copy, Check, RefreshCw, Edit2, Users } from "lucide-react";
import { useModalContext } from "../context/ModalContext";
import { useCollabContext } from "../context/CollabContext";
import { useSlideContext } from "../context/SlideContext";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button, IconButton } from "./ui/Button";
import { Input } from "./ui/FormControls";

interface CollabModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const CollabModal: React.FC<CollabModalProps> = ({ isOpen: propIsOpen, onClose: propOnClose }) => {
  const modalCtx = useModalContext();
  const collabCtx = useCollabContext();
  const slideCtx = useSlideContext();
  const isKo = slideCtx.language === "ko";

  const isOpen = propIsOpen !== undefined ? propIsOpen : modalCtx.isModalOpen("collab");
  const handleClose = propOnClose || (() => modalCtx.closeModal("collab"));

  const [copiedLink, setCopiedLink] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState(collabCtx.myUser.name);

  if (!isOpen) return null;

  const handleCopyInviteLink = () => {
    const origin = window.location.origin;
    const inviteUrl = `${origin}?room=${encodeURIComponent(collabCtx.roomId)}`;
    navigator.clipboard.writeText(inviteUrl).then(() => {
      setCopiedLink(true);
      slideCtx.triggerToast(isKo ? "실시간 협업 초대 링크가 복사되었습니다." : "Collaboration invite link copied.");
      setTimeout(() => setCopiedLink(false), 2500);
    });
  };

  const handleSaveName = () => {
    if (tempName.trim()) {
      collabCtx.updateMyProfile(tempName.trim());
      setEditingName(false);
      slideCtx.triggerToast(
        isKo
          ? `프로필 이름이 "${tempName.trim()}"으로 변경되었습니다.`
          : `Profile name updated to "${tempName.trim()}".`
      );
    }
  };

  const handleBroadcastCurrentDeck = () => {
    collabCtx.broadcastSlidesReplace(slideCtx.slides, isKo ? "덱 전체 동기화" : "Full deck sync");
    slideCtx.triggerToast(isKo ? "현재 슬라이드 덱을 참여자 전원에게 전송했습니다." : "Synced deck to all participants.");
  };

  const PALETTE_COLORS = [
    "#3b82f6",
    "#2563eb",
    "#60a5fa",
    "#818cf8",
    "#22d3ee",
    "#34d399",
    "#93c5fd",
  ];

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={handleClose}
      size="lg"
      height="md"
      ariaLabel={isKo ? "실시간 멀티유저 협업" : "Live Collaboration"}
    >
      <ModalHeader
        icon={Users}
        title={isKo ? "실시간 멀티유저 협업" : "Live Collaboration"}
        helpText={
          isKo
            ? "초대 링크를 공유해 여러 사용자가 동시에 참여하고, 실시간 커서 색상 설정 및 현재 슬라이드 덱 전체 동기화를 진행할 수 있습니다."
            : "Share the invite link to collaborate live with custom cursor colors, active presence, and full-deck synchronization."
        }
        helpAriaLabel={isKo ? "도움말" : "Help"}
        closeAriaLabel={isKo ? "닫기" : "Close"}
        onClose={handleClose}
      />

      {/* Body */}
      <ModalBody className="space-y-5 divide-y divide-[var(--border-hairline)]">
          {/* Room Invite Row */}
          <div className="flex items-center justify-between gap-4 pb-5">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[var(--text-muted)] mb-1">
                {isKo ? "현재 협업 방" : "Active Room"}
              </div>
              <div className="font-mono text-sm text-[var(--text-primary)] font-semibold truncate">
                {collabCtx.roomId}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                {isKo
                  ? `버전 ${collabCtx.roomVersion} · ${collabCtx.users.length + 1}명 참여 중`
                  : `v${collabCtx.roomVersion} · ${collabCtx.users.length + 1} active`}
              </div>
            </div>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleCopyInviteLink}
              icon={copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            >
              {copiedLink ? (isKo ? "복사됨" : "Copied") : isKo ? "초대 링크 복사" : "Copy Invite"}
            </Button>
          </div>

          {/* My Profile Section */}
          <div className="pb-5 space-y-3">
            <div className="text-xs font-medium text-[var(--text-muted)]">
              {isKo ? "내 협업 프로필" : "My Profile"}
            </div>

            <div className="flex items-center space-x-3">
              {editingName ? (
                <div className="flex items-center space-x-2 flex-1">
                  <Input
                    uiSize="sm"
                    type="text"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveName();
                    }}
                    className="flex-1 border-[var(--accent-solid)]"
                    autoFocus
                  />
                  <Button type="button" variant="primary" size="sm" onClick={handleSaveName}>
                    {isKo ? "저장" : "Save"}
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between flex-1">
                  <div className="flex items-center space-x-2.5">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: collabCtx.myUser.color }}
                    />
                    <span className="font-semibold text-[var(--text-primary)] text-xs">{collabCtx.myUser.name}</span>
                    <span className="text-[11px] text-[var(--accent-ink)]">{isKo ? "나" : "You"}</span>
                  </div>
                  <IconButton
                    type="button"
                    variant="ghost"
                    size="md"
                    onClick={() => {
                      setTempName(collabCtx.myUser.name);
                      setEditingName(true);
                    }}
                    title={isKo ? "이름 수정" : "Edit name"}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </IconButton>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-2 pt-1">
              <span className="text-[11px] text-[var(--text-muted)] mr-1">
                {isKo ? "커서 색상" : "Cursor Color"}
              </span>
              {PALETTE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => collabCtx.updateMyProfile(collabCtx.myUser.name, c)}
                  className={`w-4 h-4 rounded-sm transition cursor-pointer ${
                    collabCtx.myUser.color === c ? "ring-2 ring-[var(--text-primary)] scale-110" : "opacity-75 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Active Participants Flat List */}
          <div className="pb-5 space-y-2.5">
            <div className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
              {isKo
                ? `접속 중인 참여자 (${collabCtx.users.length + 1}명)`
                : `Participants (${collabCtx.users.length + 1})`}
            </div>

            <div className="divide-y divide-[var(--border-hairline)]">
              <div className="py-2.5 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div
                    className="w-6 h-6 rounded-lg flex items-center justify-center font-bold text-[11px] text-white shrink-0"
                    style={{ backgroundColor: collabCtx.myUser.color }}
                  >
                    {collabCtx.myUser.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-medium text-[var(--text-primary)] text-xs">{collabCtx.myUser.name}</div>
                    <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {isKo
                        ? `슬라이드 ${slideCtx.activeSlideIndex + 1} 편집 중`
                        : `Editing slide ${slideCtx.activeSlideIndex + 1}`}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] text-[var(--accent-ink)]">{isKo ? "본인" : "You"}</span>
              </div>

              {collabCtx.users.length === 0 ? (
                <div className="py-4 text-center text-[var(--text-muted)] text-xs">
                  {isKo
                    ? "다른 참여자가 없습니다. 초대 링크를 복사해 동료를 초대하세요."
                    : "No other participants yet. Copy the invite link to collaborate."}
                </div>
              ) : (
                collabCtx.users.map((peer) => (
                  <div key={peer.id} className="py-2.5 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div
                        className="w-6 h-6 rounded-lg flex items-center justify-center font-bold text-[11px] text-white shrink-0"
                        style={{ backgroundColor: peer.color }}
                      >
                        {peer.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium text-[var(--text-primary)] text-xs">{peer.name}</div>
                        <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {isKo
                            ? `슬라이드 ${peer.activeSlideIndex + 1} 열람 중`
                            : `Viewing slide ${peer.activeSlideIndex + 1}`}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] text-[var(--accent-ink)]">{isKo ? "접속 중" : "Online"}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Full Deck Broadcast Action */}
          <div className="pt-1">
            <Button
              type="button"
              variant="subtle"
              size="full"
              onClick={handleBroadcastCurrentDeck}
              icon={<RefreshCw className="w-3.5 h-3.5 text-[var(--accent-ink)]" />}
            >
              {isKo ? "현재 슬라이드 덱 전체 동기화 전송" : "Sync Current Deck to All"}
            </Button>
          </div>
      </ModalBody>

      <ModalFooter>
        <Button type="button" variant="subtle" size="lg" onClick={handleClose}>
          {isKo ? "닫기" : "Close"}
        </Button>
      </ModalFooter>
    </ModalShell>
  );
};
