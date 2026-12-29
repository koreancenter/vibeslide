import React from "react";
import { Tooltip } from "./Tooltip";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "subtle" | "accent" | "danger" | "ghost";
  size?: "xs" | "sm" | "md" | "lg" | "full";
  icon?: React.ReactNode;
  tooltip?: React.ReactNode;
  shortcut?: string;
  tooltipSide?: "top" | "bottom";
}

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  icon,
  tooltip,
  shortcut,
  tooltipSide = "top",
  title,
  className = "",
  children,
  ...props
}) => {
  const baseStyles =
    "inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0";

  const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary:
      "bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-white font-medium",
    secondary:
      "bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-[var(--text-primary)]",
    subtle:
      "bg-[var(--bg-subtle)] hover:bg-[var(--hover-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)]",
    accent:
      "bg-[var(--accent-tint)] hover:bg-[var(--accent-solid)] text-[var(--accent-ink)] hover:text-white border border-transparent",
    danger: "bg-[#dc2626] hover:bg-[#b91c1c] text-white font-medium",
    ghost:
      "bg-transparent hover:bg-[var(--hover-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
  };

  const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
    xs: "px-2.5 py-1 text-[11px]",
    sm: "px-3 py-1.5 text-[11px]",
    md: "px-4 py-2 text-xs",
    lg: "px-4 py-2.5 text-xs",
    full: "w-full py-2.5 px-4 text-xs",
  };

  const combinedClassName = `${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`;

  const buttonEl = (
    <button
      className={combinedClassName.trim()}
      title={tooltip ? undefined : title}
      {...props}
    >
      {icon && <span className="shrink-0 flex items-center">{icon}</span>}
      {children && <span>{children}</span>}
    </button>
  );

  if (tooltip) {
    return (
      <Tooltip label={tooltip} shortcut={shortcut} side={tooltipSide}>
        {buttonEl}
      </Tooltip>
    );
  }

  return buttonEl;
};

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "ghost" | "subtle" | "secondary" | "accent" | "danger";
  size?: "xs" | "sm" | "md";
  active?: boolean;
  hasDropdown?: boolean;
  tooltip?: React.ReactNode;
  shortcut?: string;
  tooltipSide?: "top" | "bottom";
}

export const IconButton: React.FC<IconButtonProps> = ({
  variant = "ghost",
  size = "sm",
  active = false,
  hasDropdown = false,
  tooltip,
  shortcut,
  tooltipSide = "top",
  title,
  className = "",
  children,
  ...props
}) => {
  const baseStyles =
    "relative inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:pointer-events-none shrink-0";

  const sizes: Record<NonNullable<IconButtonProps["size"]>, string> = {
    xs: "min-w-8 min-h-8 sm:min-w-0 sm:min-h-0 w-6 h-6 rounded-md",
    sm: "min-w-9 min-h-9 sm:min-w-0 sm:min-h-0 w-7 h-7 rounded-md",
    md: "min-w-9 min-h-9 sm:min-w-0 sm:min-h-0 w-8 h-8 rounded-lg",
  };

  const variants: Record<NonNullable<IconButtonProps["variant"]>, string> = {
    ghost: active
      ? "bg-[var(--accent-tint)] text-[var(--accent-ink)]"
      : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]",
    subtle: active
      ? "bg-[var(--accent-tint)] text-[var(--accent-ink)] border border-[var(--accent-solid)]/30"
      : "bg-[var(--bg-subtle)] hover:bg-[var(--hover-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
    secondary: active
      ? "bg-[var(--accent-tint)] text-[var(--accent-ink)] border border-[var(--accent-solid)]/35"
      : "bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
    accent: active
      ? "bg-[var(--accent-solid)] text-white"
      : "bg-[var(--accent-tint)] hover:bg-[var(--accent-solid)] text-[var(--accent-ink)] hover:text-white",
    danger:
      "text-[var(--text-muted)] hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400",
  };

  const buttonEl = (
    <button
      className={`${baseStyles} ${sizes[size]} ${variants[variant]} ${className}`.trim()}
      title={tooltip ? undefined : title}
      {...props}
    >
      {children}
      {hasDropdown && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[3px] bottom-[3px] w-0 h-0 border-l-[3.5px] border-l-transparent border-b-[3.5px] border-b-current opacity-55"
        />
      )}
    </button>
  );

  if (tooltip) {
    return (
      <Tooltip label={tooltip} shortcut={shortcut} side={tooltipSide}>
        {buttonEl}
      </Tooltip>
    );
  }

  return buttonEl;
};
