import React, { useEffect } from "react";
import { Z_LAYERS } from "../../utils/zLayers";

export type ModalSize = "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl";
export type ModalHeight = "auto" | "compact" | "md" | "lg" | "xl";

const WIDTH_MAP: Record<ModalSize, string> = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-xl",
  xl: "max-w-2xl",
  "2xl": "max-w-3xl",
  "3xl": "max-w-4xl",
  "4xl": "max-w-5xl",
};

const HEIGHT_MAP: Record<ModalHeight, string> = {
  auto: "max-h-[84vh]",
  compact: "h-[min(70vh,460px)]",
  md: "h-[min(78vh,600px)]",
  lg: "h-[min(84vh,690px)]",
  xl: "h-[min(86vh,760px)]",
};

export interface ModalShellProps {
  isOpen?: boolean;
  onClose: () => void;
  size?: ModalSize;
  height?: ModalHeight;
  canClose?: boolean;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  zIndexClass?: string;
  ariaLabel?: string;
  asForm?: boolean;
  onSubmit?: (e: React.FormEvent) => void;
  overlayClassName?: string;
  dialogClassName?: string;
  afterDialog?: React.ReactNode;
  children: React.ReactNode;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  isOpen = true,
  onClose,
  size = "xl",
  height = "lg",
  canClose = true,
  closeOnEscape = true,
  closeOnBackdrop = true,
  zIndexClass = Z_LAYERS.modal,
  ariaLabel,
  asForm = false,
  onSubmit,
  overlayClassName = "",
  dialogClassName = "",
  afterDialog,
  children,
}) => {
  useEffect(() => {
    if (!isOpen || !closeOnEscape || !canClose) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeOnEscape, canClose, onClose]);

  if (!isOpen) return null;

  const dialogClasses = [
    "relative w-full",
    WIDTH_MAP[size],
    HEIGHT_MAP[height],
    "bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-xl shadow-[0_12px_32px_-8px_rgba(17,24,39,0.12)] dark:shadow-[0_20px_48px_-8px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col text-[var(--text-primary)] font-sans antialiased",
    dialogClassName,
  ]
    .filter(Boolean)
    .join(" ");

  const handleBackdropClick = () => {
    if (canClose && closeOnBackdrop) {
      onClose();
    }
  };

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} bg-zinc-950/25 dark:bg-black/60 backdrop-blur-[2px] flex items-start justify-center pt-[6vh] sm:pt-[7vh] p-4 overflow-y-auto animate-fadeIn ${overlayClassName}`.trim()}
      onClick={handleBackdropClick}
    >
      {asForm ? (
        <form
          onSubmit={onSubmit}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          className={dialogClasses}
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </form>
      ) : (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          className={dialogClasses}
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </div>
      )}
      {afterDialog}
    </div>
  );
};

export interface ModalBodyProps {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}

export const ModalBody: React.FC<ModalBodyProps> = ({
  children,
  className = "",
  padded = true,
}) => {
  return (
    <div
      className={`flex-1 min-h-0 overflow-y-auto custom-scrollbar text-xs ${
        padded ? "p-6 sm:p-7" : ""
      } ${className}`.trim()}
    >
      {children}
    </div>
  );
};

export interface ModalFooterProps {
  children?: React.ReactNode;
  left?: React.ReactNode;
  align?: "end" | "between";
  className?: string;
}

export const ModalFooter: React.FC<ModalFooterProps> = ({
  children,
  left,
  align,
  className = "",
}) => {
  const resolvedAlign = align ?? (left ? "between" : "end");
  return (
    <div
      className={`px-6 py-4 bg-[var(--bg-subtle)] border-t border-[var(--border-hairline)] flex flex-wrap items-center ${
        resolvedAlign === "between" ? "justify-between" : "justify-end"
      } gap-3 shrink-0 text-xs ${className}`.trim()}
    >
      {left ? <div className="flex items-center gap-2.5 min-w-0">{left}</div> : null}
      {children ? <div className="flex items-center gap-2.5">{children}</div> : null}
    </div>
  );
};
