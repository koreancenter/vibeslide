import React, { useEffect, useRef, useState } from "react";
import { HelpCircle, LucideIcon, X } from "lucide-react";
import { IconButton } from "./Button";
import { Z_LAYERS } from "../../utils/zLayers";

export interface ModalHeaderProps {
  icon: LucideIcon;
  title: string;
  helpText?: string;
  actions?: React.ReactNode;
  onClose: () => void;
  closeDisabled?: boolean;
  closeAriaLabel?: string;
  helpAriaLabel?: string;
}

export const ModalHeader: React.FC<ModalHeaderProps> = ({
  icon: Icon,
  title,
  helpText,
  actions,
  onClose,
  closeDisabled = false,
  closeAriaLabel = "Close",
  helpAriaLabel = "Help",
}) => {
  const [helpOpen, setHelpOpen] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const helpContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!helpOpen) return;

    const handleOutsideClick = (e: MouseEvent) => {
      if (
        helpContainerRef.current &&
        !helpContainerRef.current.contains(e.target as Node)
      ) {
        setHelpOpen(false);
        setPinnedOpen(false);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setHelpOpen(false);
        setPinnedOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape, true);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape, true);
    };
  }, [helpOpen]);

  return (
    <div
      ref={helpContainerRef}
      className="px-6 py-4 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-4 shrink-0 relative z-20"
    >
      {/* Left: Clean Icon + Sans-Serif Title + Optional Question Mark Help */}
      <div className="flex items-center gap-2.5 min-w-0">
        <Icon className="w-4 h-4 text-[var(--text-secondary)] shrink-0" strokeWidth={1.5} />

        <h2 className="text-[15px] sm:text-base font-sans font-semibold text-[var(--text-primary)] tracking-tight leading-snug truncate">
          {title}
        </h2>

        {helpText && (
          <div
            className="shrink-0"
            onMouseEnter={() => {
              if (!pinnedOpen) setHelpOpen(true);
            }}
            onMouseLeave={() => {
              if (!pinnedOpen) setHelpOpen(false);
            }}
          >
            <IconButton
              type="button"
              size="xs"
              active={helpOpen}
              onClick={() => {
                const nextPinned = !pinnedOpen;
                setPinnedOpen(nextPinned);
                setHelpOpen(nextPinned);
              }}
              onFocus={() => setHelpOpen(true)}
              onBlur={() => {
                if (!pinnedOpen) setHelpOpen(false);
              }}
              aria-label={helpAriaLabel}
              aria-expanded={helpOpen}
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </IconButton>
          </div>
        )}
      </div>

      {/* Tooltip Popover anchored safely inside modal bounds */}
      {helpText && helpOpen && (
        <div
          role="tooltip"
          onMouseEnter={() => {
            if (!pinnedOpen) setHelpOpen(true);
          }}
          onMouseLeave={() => {
            if (!pinnedOpen) setHelpOpen(false);
          }}
          className={`absolute left-6 top-full mt-1.5 w-[min(22rem,calc(100%-3rem))] p-3.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_8px_24px_-6px_rgba(17,24,39,0.1)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.55)] text-xs text-[var(--text-secondary)] leading-relaxed ${Z_LAYERS.popover}`}
        >
          {helpText}
        </div>
      )}

      {/* Right: Optional Header Actions + Standardized Close Button */}
      <div className="flex items-center gap-2 shrink-0">
        {actions}
        <IconButton
          type="button"
          size="md"
          onClick={onClose}
          disabled={closeDisabled}
          aria-label={closeAriaLabel}
        >
          <X className="w-4 h-4" />
        </IconButton>
      </div>
    </div>
  );
};
