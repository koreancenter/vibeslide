import React from "react";
import {
  ShieldCheck,
  FileText,
  Cookie,
  AlertTriangle,
  Scale,
  ExternalLink,
} from "lucide-react";
import { useModalContext } from "../context/ModalContext";
import { useSlideContext } from "../context/SlideContext";
import {
  APP_LICENSE_INFO,
  LEGAL_DOCUMENTS,
  LegalDocKey,
  OPEN_SOURCE_STACK,
} from "../data/legalPolicies";
import { ModalHeader } from "./ui/ModalHeader";
import { ModalBody, ModalFooter, ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { TabBar } from "./ui/FormControls";
import { Z_LAYERS } from "../utils/zLayers";

const TAB_ORDER: { key: LegalDocKey; icon: React.FC<{ className?: string }> }[] = [
  { key: "privacy", icon: ShieldCheck },
  { key: "terms", icon: FileText },
  { key: "cookies", icon: Cookie },
  { key: "disclaimer", icon: AlertTriangle },
  { key: "licenses", icon: Scale },
];

export const LegalPolicyModal: React.FC = () => {
  const modalCtx = useModalContext();
  const { language } = useSlideContext();
  const isOpen = modalCtx.isModalOpen("legal");
  const isKo = language === "ko";

  const activeKey: LegalDocKey = modalCtx.legalDocTab;
  const activeDoc = LEGAL_DOCUMENTS[activeKey];

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => modalCtx.closeModal("legal")}
      zIndexClass={Z_LAYERS.modalNested}
      size="3xl"
      height="xl"
      ariaLabel={isKo ? activeDoc.titleKo : activeDoc.titleEn}
    >
        <ModalHeader
          icon={Scale}
          title={isKo ? "법적 고지 및 오픈소스 라이선스" : "Policies & Open Source Licenses"}
          helpText={
            isKo
              ? `최종 업데이트 · ${activeDoc.updatedAt} — 개인정보처리방침, 이용약관, 쿠키 정책, 면책 사항 및 본 앱·오픈소스 스택 라이선스를 열람할 수 있습니다.`
              : `Last updated · ${activeDoc.updatedAt} — Review the Privacy Policy, Terms of Service, Cookie Policy, Disclaimer, and MIT / third-party open source licenses.`
          }
          helpAriaLabel={isKo ? "도움말" : "Help"}
          closeAriaLabel={isKo ? "닫기" : "Close"}
          onClose={() => modalCtx.closeModal("legal")}
        />

        {/* Navigation Tabs */}
        <TabBar
          variant="pill"
          value={activeKey}
          onChange={(key) => modalCtx.openLegalDoc(key)}
          className="px-6 py-2.5 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] shrink-0"
          tabs={TAB_ORDER.map(({ key, icon: Icon }) => {
            const doc = LEGAL_DOCUMENTS[key];
            return {
              value: key,
              id: `legal-tab-${key}`,
              label: isKo ? doc.titleKo : doc.titleEn,
              icon: <Icon className="w-3.5 h-3.5 shrink-0" />,
            };
          })}
        />

        {/* Document Content */}
        <ModalBody className="p-6 sm:p-8 space-y-6" padded={false}>
          <div className="pb-5 border-b border-[var(--border-hairline)]">
            <h3 className="font-sans text-xl font-semibold text-[var(--text-primary)] tracking-tight">
              {isKo ? activeDoc.titleKo : activeDoc.titleEn}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed mt-2">
              {isKo ? activeDoc.summaryKo : activeDoc.summaryEn}
            </p>
          </div>

          <div className="space-y-6">
            {activeDoc.sections.map((section, idx) => (
              <section key={idx} className="space-y-2.5">
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                  {isKo ? section.headingKo : section.headingEn}
                </h4>
                <div className="space-y-2">
                  {(isKo ? section.bodyKo : section.bodyEn).map((paragraph, pIdx) => (
                    <p key={pIdx} className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          {/* Open Source Licenses Detailed Section */}
          {activeKey === "licenses" && (
            <div className="space-y-6 pt-4 border-t border-[var(--border-hairline)]">
              {/* Own App License Block */}
              <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {APP_LICENSE_INFO.appName} — {APP_LICENSE_INFO.licenseName}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">{APP_LICENSE_INFO.copyright}</div>
                  </div>
                  <span className="text-xs font-mono text-[var(--accent-ink)]">SPDX: MIT</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {isKo ? APP_LICENSE_INFO.summaryKo : APP_LICENSE_INFO.summaryEn}
                </p>
                <pre className="bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg p-4 text-[11px] font-mono text-[var(--text-secondary)] overflow-x-auto leading-relaxed whitespace-pre-wrap">
                  {APP_LICENSE_INFO.fullText}
                </pre>
              </div>

              {/* Stack Packages Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                    {isKo
                      ? `사용 기술 스택 및 서드파티 라이브러리 (${OPEN_SOURCE_STACK.length}개)`
                      : `Third-Party Technology Stack (${OPEN_SOURCE_STACK.length} Packages)`}
                  </h4>
                  <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
                    package.json
                  </span>
                </div>

                <div className="border border-[var(--border-hairline)] rounded-xl overflow-hidden bg-[var(--bg-surface)]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                          <th className="py-2.5 px-4 font-medium whitespace-nowrap">
                            {isKo ? "패키지 / 기술" : "Package / Tech"}
                          </th>
                          <th className="py-2.5 px-3 font-medium whitespace-nowrap">
                            {isKo ? "버전" : "Version"}
                          </th>
                          <th className="py-2.5 px-3 font-medium whitespace-nowrap">
                            {isKo ? "라이선스" : "License"}
                          </th>
                          <th className="py-2.5 px-4 font-medium">
                            {isKo ? "역할 및 용도" : "Role in App"}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {OPEN_SOURCE_STACK.map((pkg) => (
                          <tr key={pkg.name} className="hover:bg-[var(--hover-surface)] transition-colors">
                            <td className="py-2.5 px-4 font-medium text-[var(--text-primary)] whitespace-nowrap">
                              <a
                                href={pkg.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 hover:text-[var(--accent-ink)] transition-colors"
                              >
                                <span className="font-mono">{pkg.name}</span>
                                <ExternalLink className="w-3 h-3 text-[var(--text-muted)]" />
                              </a>
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                              {pkg.version}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[var(--accent-ink)] whitespace-nowrap">
                              {pkg.license}
                            </td>
                            <td className="py-2.5 px-4 text-[var(--text-secondary)] leading-relaxed">
                              <span className="text-[var(--text-muted)] mr-1.5">
                                {isKo ? pkg.categoryKo : pkg.categoryEn} ·
                              </span>
                              {isKo ? pkg.purposeKo : pkg.purposeEn}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </ModalBody>

        <ModalFooter
          left={
            <span className="text-xs text-[var(--text-muted)]">
              {isKo
                ? "AI Slide Builder · 투명한 로컬 데이터 및 오픈소스 고지"
                : "AI Slide Builder · Transparent Local Data & Open Source Notices"}
            </span>
          }
        >
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={() => modalCtx.closeModal("legal")}
          >
            {isKo ? "확인" : "Close"}
          </Button>
        </ModalFooter>
    </ModalShell>
  );
};
