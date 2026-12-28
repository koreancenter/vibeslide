import React, { useEffect, useState } from "react";
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  Palette,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
} from "lucide-react";
import { useAuthContext } from "../context/AuthContext";
import { useModalContext } from "../context/ModalContext";
import { useSlideContext } from "../context/SlideContext";
import { PRESENTATION_THEMES } from "../data/themes";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { Input, SegmentedControl, Select } from "./ui/FormControls";

export const AuthModal: React.FC = () => {
  const modalCtx = useModalContext();
  const {
    user,
    isAuthenticated,
    authModalMode,
    setAuthModalMode,
    isSubmitting,
    authError,
    clearAuthError,
    register,
    login,
    logout,
    updateProfile,
    deleteAccount,
  } = useAuthContext();
  const { currentTheme, setCurrentTheme, triggerToast, language } = useSlideContext();

  const isOpen = modalCtx.isModalOpen("auth");
  const isKo = language === "ko";

  // Register form state
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regDisplayName, setRegDisplayName] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPasswordConfirm, setRegPasswordConfirm] = useState("");
  const [showRegPw, setShowRegPw] = useState(false);

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);

  // My Account form state
  const [editDisplayName, setEditDisplayName] = useState("");
  const [editPreferredThemeId, setEditPreferredThemeId] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [localValidationError, setLocalValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    clearAuthError();
    setLocalValidationError(null);
    if (user) {
      setEditDisplayName(user.displayName);
      setEditPreferredThemeId(user.preferredThemeId || currentTheme.id);
    }
  }, [isOpen, user, currentTheme.id, clearAuthError]);

  const activeMode = isAuthenticated ? "account" : authModalMode === "register" ? "register" : "login";
  const displayError = localValidationError || authError;

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalValidationError(null);
    clearAuthError();

    if (regPassword.length < 8) {
      setLocalValidationError(
        isKo ? "비밀번호는 8자 이상으로 입력해 주세요." : "Password must be at least 8 characters."
      );
      return;
    }
    if (regPassword !== regPasswordConfirm) {
      setLocalValidationError(
        isKo ? "비밀번호 확인이 일치하지 않습니다." : "Passwords do not match."
      );
      return;
    }

    const created = await register({
      username: regUsername.trim(),
      email: regEmail.trim(),
      displayName: regDisplayName.trim() || undefined,
      password: regPassword,
      preferredThemeId: currentTheme.id,
    });

    if (created) {
      setRegPassword("");
      setRegPasswordConfirm("");
      triggerToast(
        isKo
          ? `로컬 계정 "${created.displayName}" 생성 및 로그인 완료`
          : `Created local account "${created.displayName}" and signed in.`
      );
      modalCtx.closeModal("auth");
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalValidationError(null);
    clearAuthError();

    const loggedIn = await login({
      identifier: loginIdentifier.trim(),
      password: loginPassword,
    });

    if (loggedIn) {
      setLoginPassword("");
      if (loggedIn.preferredThemeId) {
        const matchedTheme = PRESENTATION_THEMES.find((t) => t.id === loggedIn.preferredThemeId);
        if (matchedTheme) {
          setCurrentTheme(matchedTheme);
        }
      }
      triggerToast(
        isKo ? `${loggedIn.displayName}님으로 로그인되었습니다.` : `Signed in as ${loggedIn.displayName}.`
      );
      modalCtx.closeModal("auth");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalValidationError(null);
    clearAuthError();

    if (newPassword && newPassword.length < 8) {
      setLocalValidationError(
        isKo ? "새 비밀번호는 8자 이상이어야 합니다." : "New password must be at least 8 characters."
      );
      return;
    }

    const updated = await updateProfile({
      displayName: editDisplayName.trim(),
      preferredThemeId: editPreferredThemeId || null,
      ...(newPassword ? { currentPassword, newPassword } : {}),
    });

    if (updated) {
      if (updated.preferredThemeId) {
        const matched = PRESENTATION_THEMES.find((t) => t.id === updated.preferredThemeId);
        if (matched) setCurrentTheme(matched);
      }
      setCurrentPassword("");
      setNewPassword("");
      triggerToast(isKo ? "내 계정 정보가 저장되었습니다." : "Account settings saved.");
    }
  };

  const handleLogoutClick = async () => {
    await logout();
    triggerToast(isKo ? "로그아웃되었습니다." : "Signed out.");
    modalCtx.closeModal("auth");
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalValidationError(null);
    if (!deletePassword) {
      setLocalValidationError(
        isKo
          ? "계정 삭제를 확인하려면 현재 비밀번호를 입력해 주세요."
          : "Enter your current password to confirm account deletion."
      );
      return;
    }
    const ok = await deleteAccount(deletePassword);
    if (ok) {
      setDeletePassword("");
      setShowDeleteConfirm(false);
      triggerToast(isKo ? "로컬 계정이 삭제되었습니다." : "Local account deleted.");
      modalCtx.closeModal("auth");
    }
  };

  const modalTitle =
    activeMode === "account"
      ? isKo
        ? "내 계정 관리"
        : "My Account"
      : activeMode === "register"
      ? isKo
        ? "로컬 계정 만들기"
        : "Create Local Account"
      : isKo
      ? "로그인"
      : "Sign In";

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => modalCtx.closeModal("auth")}
      size="md"
      height="lg"
      ariaLabel={modalTitle}
    >
        <ModalHeader
          icon={
            activeMode === "account"
              ? User
              : activeMode === "register"
              ? UserPlus
              : LogIn
          }
          title={modalTitle}
          helpText={
            activeMode === "account"
              ? isKo
                ? "표시 이름, 로그인 시 자동 적용될 개인 기본 테마 및 비밀번호를 변경하거나 계정을 관리합니다."
                : "Manage your display name, default login theme, password, and local account settings."
              : activeMode === "register"
              ? isKo
                ? "로컬 워크스페이스 전용 계정을 생성합니다. 비밀번호는 서버에서 암호화 해시(scrypt) 처리되어 안전하게 저장됩니다."
                : "Create a local workspace account. Passwords are securely salted and hashed with scrypt on the server."
              : isKo
              ? "생성한 로컬 아이디 또는 이메일로 로그인하면 개인 기본 테마와 프로필 설정을 바로 불러옵니다."
              : "Sign in with your local username or email to restore your preferred theme and profile settings."
          }
          helpAriaLabel={isKo ? "도움말" : "Help"}
          closeAriaLabel={isKo ? "계정 창 닫기" : "Close Account Dialog"}
          onClose={() => modalCtx.closeModal("auth")}
        />

        {/* Guest Mode Switcher Tabs */}
        {!isAuthenticated && (
          <div className="px-6 pt-4 shrink-0">
            <SegmentedControl
              size="md"
              fullWidth
              value={activeMode === "register" ? "register" : "login"}
              onChange={(mode) => {
                clearAuthError();
                setLocalValidationError(null);
                setAuthModalMode(mode);
              }}
              options={[
                {
                  id: "auth-tab-login",
                  value: "login",
                  label: (
                    <span className="inline-flex items-center justify-center gap-1.5">
                      <LogIn className="w-3.5 h-3.5" />
                      <span>{isKo ? "로그인" : "Sign In"}</span>
                    </span>
                  ),
                },
                {
                  id: "auth-tab-register",
                  value: "register",
                  label: (
                    <span className="inline-flex items-center justify-center gap-1.5">
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{isKo ? "로컬 계정 만들기" : "Create Account"}</span>
                    </span>
                  ),
                },
              ]}
            />
          </div>
        )}

        {/* Body */}
        <ModalBody className="space-y-5">
          {displayError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300 text-xs leading-relaxed"
            >
              {displayError}
            </div>
          )}

          {/* MODE 1: REGISTER */}
          {activeMode === "register" && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label htmlFor="reg-username" className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isKo ? "아이디 (사용자명)" : "Username"}
                  </label>
                  <Input
                    id="reg-username"
                    type="text"
                    required
                    minLength={2}
                    maxLength={32}
                    leadingIcon={<User className="w-3.5 h-3.5" />}
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder={isKo ? "예: kim_seoul" : "e.g. alex_park"}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-display-name" className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isKo ? "표시 이름 (선택)" : "Display Name (Optional)"}
                  </label>
                  <Input
                    id="reg-display-name"
                    type="text"
                    maxLength={48}
                    value={regDisplayName}
                    onChange={(e) => setRegDisplayName(e.target.value)}
                    placeholder={isKo ? "예: 김민준" : "e.g. Alex Park"}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isKo ? "이메일" : "Email"}
                </label>
                <Input
                  id="reg-email"
                  type="email"
                  required
                  leadingIcon={<Mail className="w-3.5 h-3.5" />}
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@company.com"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label htmlFor="reg-password" className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isKo ? "비밀번호 (8자 이상)" : "Password (8+ chars)"}
                  </label>
                  <Input
                    id="reg-password"
                    type={showRegPw ? "text" : "password"}
                    required
                    minLength={8}
                    leadingIcon={<KeyRound className="w-3.5 h-3.5" />}
                    trailingElement={
                      <button
                        type="button"
                        onClick={() => setShowRegPw((v) => !v)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        aria-label={isKo ? "비밀번호 표시 전환" : "Toggle password visibility"}
                      >
                        {showRegPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    }
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder={isKo ? "8자 이상 입력" : "Min. 8 characters"}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-password-confirm" className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isKo ? "비밀번호 확인" : "Confirm Password"}
                  </label>
                  <Input
                    id="reg-password-confirm"
                    type={showRegPw ? "text" : "password"}
                    required
                    minLength={8}
                    value={regPasswordConfirm}
                    onChange={(e) => setRegPasswordConfirm(e.target.value)}
                    placeholder={isKo ? "비밀번호 재입력" : "Re-enter password"}
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-2 border-t border-[var(--border-hairline)]">
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  className="h-8 px-3.5 py-0 text-xs"
                  onClick={() => modalCtx.closeModal("auth")}
                >
                  {isKo ? "취소" : "Cancel"}
                </Button>
                <Button
                  type="submit"
                  id="btn-submit-register"
                  variant="primary"
                  size="md"
                  className="h-8 px-4 py-0 text-xs"
                  disabled={isSubmitting}
                  icon={<UserPlus className="w-3.5 h-3.5" strokeWidth={1.5} />}
                >
                  {isSubmitting
                    ? isKo ? "생성 중..." : "Creating..."
                    : isKo ? "로컬 계정 만들기" : "Create Account"}
                </Button>
              </div>
            </form>
          )}

          {/* MODE 2: LOGIN */}
          {activeMode === "login" && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-identifier" className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isKo ? "아이디 또는 이메일" : "Username or Email"}
                </label>
                <Input
                  id="login-identifier"
                  type="text"
                  required
                  leadingIcon={<User className="w-3.5 h-3.5" />}
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder={isKo ? "아이디 또는 이메일 입력" : "Enter username or email"}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="login-password" className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isKo ? "비밀번호" : "Password"}
                </label>
                <Input
                  id="login-password"
                  type={showLoginPw ? "text" : "password"}
                  required
                  leadingIcon={<KeyRound className="w-3.5 h-3.5" />}
                  trailingElement={
                    <button
                      type="button"
                      onClick={() => setShowLoginPw((v) => !v)}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      aria-label={isKo ? "비밀번호 표시 전환" : "Toggle password visibility"}
                    >
                      {showLoginPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  }
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder={isKo ? "비밀번호 입력" : "Enter password"}
                />
              </div>

              <div className="pt-4 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => setAuthModalMode("register")}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline font-medium cursor-pointer whitespace-nowrap"
                >
                  {isKo ? "계정이 없으신가요? 계정 만들기" : "Need an account? Create one"}
                </button>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    className="h-8 px-3.5 py-0 text-xs"
                    onClick={() => modalCtx.closeModal("auth")}
                  >
                    {isKo ? "닫기" : "Close"}
                  </Button>
                  <Button
                    type="submit"
                    id="btn-submit-login"
                    variant="primary"
                    size="md"
                    className="h-8 px-4 py-0 text-xs"
                    disabled={isSubmitting}
                    icon={<LogIn className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  >
                    {isSubmitting
                      ? isKo ? "로그인 중..." : "Signing in..."
                      : isKo ? "로그인" : "Sign In"}
                  </Button>
                </div>
              </div>
            </form>
          )}

          {/* MODE 3: MY ACCOUNT */}
          {activeMode === "account" && user && (
            <div className="space-y-5">
              {/* Account Summary Header */}
              <div className="flex items-center justify-between pb-4 border-b border-[var(--border-hairline)]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex items-center justify-center text-sm font-semibold text-[var(--text-primary)] shrink-0">
                    {user.displayName.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {user.displayName}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 truncate">
                      <span className="font-mono">@{user.username}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{user.email}</span>
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  id="btn-account-logout"
                  variant="secondary"
                  size="sm"
                  onClick={handleLogoutClick}
                  icon={<LogOut className="w-3.5 h-3.5" />}
                  className="hover:bg-red-50 dark:hover:bg-red-500/10 hover:border-red-200 dark:hover:border-red-500/35 hover:text-red-600 dark:hover:text-red-300"
                >
                  {isKo ? "로그아웃" : "Sign Out"}
                </Button>
              </div>

              {/* Metadata row */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)] tabular-nums">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{isKo ? "로컬 인증 활성" : "Local Auth Active"}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isKo ? "가입일:" : "Created:"}{" "}
                  {new Date(user.createdAt).toLocaleDateString(isKo ? "ko-KR" : "en-US")}
                </span>
              </div>

              {/* Profile & Theme Preferences Form */}
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="acc-display-name" className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isKo ? "표시 이름" : "Display Name"}
                  </label>
                  <Input
                    id="acc-display-name"
                    type="text"
                    required
                    maxLength={48}
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="acc-preferred-theme" className="block text-xs font-medium text-[var(--text-secondary)]">
                      {isKo ? "기본 테마 설정 (로그인 시 자동 적용)" : "Default Theme (Applied on Sign In)"}
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditPreferredThemeId(currentTheme.id)}
                      className="text-[11px] text-[var(--accent-ink)] hover:underline cursor-pointer flex items-center gap-1 whitespace-nowrap"
                    >
                      <Palette className="w-3 h-3" />
                      <span>{isKo ? "현재 테마 가져오기" : "Use Current Theme"}</span>
                    </button>
                  </div>
                  <Select
                    id="acc-preferred-theme"
                    className="w-full"
                    value={editPreferredThemeId}
                    onChange={(e) => setEditPreferredThemeId(e.target.value)}
                  >
                    {PRESENTATION_THEMES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] space-y-3">
                  <div className="text-xs font-medium text-[var(--text-secondary)]">
                    {isKo ? "비밀번호 변경 (선택)" : "Change Password (Optional)"}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder={isKo ? "현재 비밀번호" : "Current password"}
                    />
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={isKo ? "새 비밀번호 (8자 이상)" : "New password (8+ chars)"}
                    />
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm((v) => !v)}
                    className="text-xs text-red-600 dark:text-red-400 hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>{isKo ? "로컬 계정 삭제" : "Delete Account"}</span>
                  </button>

                  <Button
                    type="submit"
                    id="btn-save-account"
                    variant="primary"
                    size="md"
                    className="h-8 px-4 py-0 text-xs"
                    disabled={isSubmitting}
                    icon={<Check className="w-3.5 h-3.5" strokeWidth={1.75} />}
                  >
                    {isSubmitting
                      ? isKo ? "저장 중..." : "Saving..."
                      : isKo ? "계정 설정 저장" : "Save Changes"}
                  </Button>
                </div>
              </form>

              {showDeleteConfirm && (
                <form
                  onSubmit={handleDeleteAccount}
                  className="pt-4 border-t border-red-200 dark:border-red-500/30 space-y-2.5"
                >
                  <div className="text-xs font-medium text-red-600 dark:text-red-400">
                    {isKo
                      ? "계정을 영구 삭제하려면 현재 비밀번호를 입력해 주세요."
                      : "Enter your current password to permanently delete this account."}
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="password"
                      uiSize="sm"
                      required
                      wrapperClassName="flex-1"
                      className="flex-1 border-red-300 dark:border-red-500/40 focus:border-red-500"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      placeholder={isKo ? "현재 비밀번호 확인" : "Current password"}
                    />
                    <Button
                      type="submit"
                      variant="danger"
                      size="sm"
                      disabled={isSubmitting}
                    >
                      {isKo ? "삭제 확인" : "Confirm Delete"}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </ModalBody>
    </ModalShell>
  );
};
