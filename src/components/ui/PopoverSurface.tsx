import React from "react";
import { Z_LAYERS } from "../../utils/zLayers";

export interface PopoverSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  surface?: "surface" | "elevated";
  padding?: "menu" | "panel" | "none";
  zIndexClass?: string;
}

export const PopoverSurface = React.forwardRef<HTMLDivElement, PopoverSurfaceProps>(
  (
    {
      surface = "surface",
      padding = "menu",
      zIndexClass = Z_LAYERS.popover,
      className = "",
      children,
      ...props
    },
    ref
  ) => {
    const bgClass =
      surface === "elevated" ? "bg-[var(--bg-elevated)]" : "bg-[var(--bg-surface)]";
    const padClass =
      padding === "menu" ? "py-1.5" : padding === "panel" ? "p-3" : "";

    return (
      <div
        ref={ref}
        className={`${bgClass} border border-[var(--border-hairline)] rounded-lg shadow-[0_8px_24px_-6px_rgba(17,24,39,0.09)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.55)] ${zIndexClass} text-xs text-[var(--text-primary)] font-sans animate-fadeIn ${padClass} ${className}`.trim()}
        {...props}
      >
        {children}
      </div>
    );
  }
);
PopoverSurface.displayName = "PopoverSurface";

export interface PopoverMenuItemProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: "default" | "accent" | "danger";
  active?: boolean;
  icon?: React.ReactNode;
  trailing?: React.ReactNode;
}

export const PopoverMenuItem: React.FC<PopoverMenuItemProps> = ({
  tone = "default",
  active = false,
  icon,
  trailing,
  className = "",
  children,
  ...props
}) => {
  const toneClass =
    tone === "danger"
      ? "hover:bg-red-50 dark:hover:bg-red-500/10 text-red-600 dark:text-red-400"
      : tone === "accent"
      ? "hover:bg-[var(--hover-surface)] text-[var(--accent-ink)] font-medium"
      : active
      ? "bg-[var(--bg-subtle)] text-[var(--text-primary)] font-medium"
      : "hover:bg-[var(--hover-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]";

  return (
    <button
      type="button"
      className={`w-full text-left px-3.5 py-2 flex items-center justify-between gap-2.5 text-xs transition-colors cursor-pointer disabled:opacity-35 disabled:hover:bg-transparent ${toneClass} ${className}`.trim()}
      {...props}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        {icon && <span className="shrink-0 flex items-center">{icon}</span>}
        <span className="truncate">{children}</span>
      </span>
      {trailing && <span className="shrink-0 flex items-center">{trailing}</span>}
    </button>
  );
};

export const PopoverSectionLabel: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <div
    className={`px-3.5 py-1 text-[10px] font-medium text-[var(--text-muted)] ${className}`.trim()}
  >
    {children}
  </div>
);

export const PopoverDivider: React.FC<{ className?: string }> = ({
  className = "",
}) => (
  <div
    className={`my-1.5 border-t border-[var(--border-hairline)] ${className}`.trim()}
  />
);
