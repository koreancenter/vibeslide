import React from "react";

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  uiSize?: "sm" | "md";
  surface?: "surface" | "canvas";
  mono?: boolean;
  leadingIcon?: React.ReactNode;
  trailingElement?: React.ReactNode;
  wrapperClassName?: string;
}

const SURFACE_BG = {
  surface: "bg-[var(--bg-surface)]",
  canvas: "bg-[var(--bg-canvas)]",
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      uiSize = "md",
      surface = "surface",
      mono = false,
      leadingIcon,
      trailingElement,
      wrapperClassName = "",
      className = "",
      ...props
    },
    ref
  ) => {
    const sizeClass = uiSize === "sm" ? "py-1.5 text-xs" : "py-2 text-xs";
    const leftPad = leadingIcon ? "pl-9" : "pl-3";
    const rightPad = trailingElement ? "pr-9" : "pr-3";
    const baseInputClass = [
      "w-full",
      SURFACE_BG[surface],
      "border border-[var(--border-hairline)] hover:border-[var(--border-strong)] focus:border-[var(--accent-solid)] focus:ring-2 focus:ring-[var(--accent-solid)]/15",
      "rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)]",
      "outline-none transition-[border-color,box-shadow,background-color] disabled:opacity-50",
      mono ? "font-mono" : "font-sans",
      sizeClass,
      leftPad,
      rightPad,
      className,
    ]
      .filter(Boolean)
      .join(" ");

    if (!leadingIcon && !trailingElement) {
      return <input ref={ref} className={baseInputClass} {...props} />;
    }

    return (
      <div className={`relative ${wrapperClassName}`.trim()}>
        {leadingIcon && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] flex items-center">
            {leadingIcon}
          </span>
        )}
        <input ref={ref} className={baseInputClass} {...props} />
        {trailingElement && (
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center">
            {trailingElement}
          </span>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  surface?: "surface" | "canvas";
  mono?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ surface = "surface", mono = false, className = "", ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={`w-full ${SURFACE_BG[surface]} border border-[var(--border-hairline)] hover:border-[var(--border-strong)] focus:border-[var(--accent-solid)] focus:ring-2 focus:ring-[var(--accent-solid)]/15 rounded-lg px-3 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-[border-color,box-shadow,background-color] leading-relaxed disabled:opacity-50 ${
          mono ? "font-mono" : "font-sans"
        } ${className}`.trim()}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  uiSize?: "xs" | "sm" | "md";
  surface?: "surface" | "canvas";
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ uiSize = "md", surface = "surface", className = "", children, ...props }, ref) => {
    const sizeClasses = {
      xs: "px-1.5 py-0.5 text-[10px] rounded",
      sm: "px-2 py-1 text-[11px] rounded-md",
      md: "px-3 py-2 text-xs rounded-lg",
    };

    return (
      <select
        ref={ref}
        className={`${SURFACE_BG[surface]} border border-[var(--border-hairline)] hover:border-[var(--border-strong)] focus:border-[var(--accent-solid)] focus:ring-2 focus:ring-[var(--accent-solid)]/15 text-[var(--text-primary)] outline-none transition-[border-color,box-shadow,background-color] cursor-pointer disabled:opacity-50 ${sizeClasses[uiSize]} ${className}`.trim()}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = "Select";

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: React.ReactNode;
  ariaLabel?: string;
  id?: string;
  title?: string;
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  label,
  ariaLabel,
  id,
  title,
  className = "",
}) => {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      title={title}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus:outline-none group ${className}`.trim()}
    >
      {label !== undefined && <span>{label}</span>}
      <span
        className={`relative inline-flex h-5 w-9 items-center rounded-full border transition-colors group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent-solid)]/25 ${
          checked
            ? "bg-[var(--accent-solid)] border-[var(--accent-solid)]"
            : "bg-[var(--bg-subtle)] border-[var(--border-strong)]"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full border transition-transform ${
            checked
              ? "translate-x-4 bg-white border-transparent"
              : "translate-x-0.5 bg-white border-[var(--border-strong)]"
          }`}
        />
      </span>
    </button>
  );
};

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
  title?: string;
  id?: string;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: "xs" | "sm" | "md";
  fullWidth?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = "sm",
  fullWidth = false,
  className = "",
}: SegmentedControlProps<T>) {
  const itemSizes = {
    xs: "px-2 py-0.5 text-[10px] rounded",
    sm: "px-2.5 py-1 text-[11px] rounded-md",
    md: "px-3 py-1.5 text-xs rounded-md",
  };

  return (
    <div
      className={`${
        fullWidth ? "flex w-full" : "inline-flex"
      } items-center gap-0.5 p-0.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] shrink-0 ${className}`.trim()}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            id={opt.id}
            type="button"
            disabled={opt.disabled}
            title={opt.title}
            onClick={() => onChange(opt.value)}
            className={`${fullWidth ? "flex-1 text-center" : ""} ${
              itemSizes[size]
            } font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-35 disabled:cursor-not-allowed ${
              active
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export interface TabItem<T extends string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  id?: string;
}

export interface TabBarProps<T extends string> {
  tabs: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: "underline" | "pill";
  className?: string;
}

export function TabBar<T extends string>({
  tabs,
  value,
  onChange,
  variant = "underline",
  className = "",
}: TabBarProps<T>) {
  if (variant === "pill") {
    return (
      <div
        className={`flex items-center gap-1 overflow-x-auto ${className}`.trim()}
      >
        {tabs.map((tab) => {
          const active = value === tab.value;
          return (
            <button
              key={tab.value}
              id={tab.id}
              type="button"
              onClick={() => onChange(tab.value)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? "bg-[var(--accent-tint)] text-[var(--accent-ink)] font-semibold"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={`px-6 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center gap-5 overflow-x-auto shrink-0 ${className}`.trim()}
    >
      {tabs.map((tab) => {
        const active = value === tab.value;
        return (
          <button
            key={tab.value}
            id={tab.id}
            type="button"
            onClick={() => onChange(tab.value)}
            className={`py-2.5 text-xs border-b-2 -mb-px transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              active
                ? "border-[var(--accent-solid)] text-[var(--text-primary)] font-semibold"
                : "border-transparent text-[var(--text-secondary)] font-medium hover:text-[var(--text-primary)]"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
