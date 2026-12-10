import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Z_LAYERS } from "../../utils/zLayers";

export interface TooltipProps {
  label: React.ReactNode;
  shortcut?: string;
  side?: "top" | "bottom";
  delayMs?: number;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({
  label,
  shortcut,
  side = "top",
  delayMs = 130,
  disabled = false,
  className = "",
  children,
}) => {
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    resolvedSide: "top" | "bottom";
  } | null>(null);

  const clearPendingTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const hide = () => {
    clearPendingTimer();
    setCoords(null);
  };

  const computeAndShow = () => {
    if (disabled || !label) return;
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    const margin = 8;
    const estimatedHeight = 30;
    let resolvedSide = side;
    if (side === "top" && rect.top < estimatedHeight + margin + 8) {
      resolvedSide = "bottom";
    } else if (
      side === "bottom" &&
      window.innerHeight - rect.bottom < estimatedHeight + margin + 8
    ) {
      resolvedSide = "top";
    }

    const top = resolvedSide === "top" ? rect.top - margin : rect.bottom + margin;
    const left = Math.max(
      72,
      Math.min(window.innerWidth - 72, rect.left + rect.width / 2)
    );

    setCoords({ top, left, resolvedSide });
  };

  const scheduleShow = () => {
    if (disabled || !label) return;
    clearPendingTimer();
    timerRef.current = setTimeout(computeAndShow, delayMs);
  };

  useEffect(() => {
    return () => {
      clearPendingTimer();
    };
  }, []);

  useEffect(() => {
    if (!coords) return;
    const handleDismiss = () => hide();
    window.addEventListener("scroll", handleDismiss, true);
    window.addEventListener("resize", handleDismiss);
    return () => {
      window.removeEventListener("scroll", handleDismiss, true);
      window.removeEventListener("resize", handleDismiss);
    };
  }, [coords]);

  return (
    <>
      <span
        ref={triggerRef}
        className={`inline-flex shrink-0 ${className}`.trim()}
        onMouseEnter={scheduleShow}
        onMouseLeave={hide}
        onFocus={scheduleShow}
        onBlur={hide}
        onPointerDown={hide}
      >
        {children}
      </span>

      {coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="tooltip"
            className={`fixed ${Z_LAYERS.toast} pointer-events-none select-none px-2.5 py-1 rounded-md bg-[#111827] text-white dark:bg-[#27272a] dark:text-[#f4f4f5] border border-transparent dark:border-[var(--border-hairline)] shadow-[0_4px_12px_rgba(17,24,39,0.16)] text-[11px] font-medium font-sans leading-tight whitespace-nowrap flex items-center gap-1.5 animate-fadeIn`}
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              transform:
                coords.resolvedSide === "top"
                  ? "translate(-50%, -100%)"
                  : "translate(-50%, 0)",
            }}
          >
            <span>{label}</span>
            {shortcut && (
              <kbd className="text-[10px] font-mono px-1 py-px rounded bg-white/15 text-current opacity-90">
                {shortcut}
              </kbd>
            )}
          </div>,
          document.body
        )}
    </>
  );
};
