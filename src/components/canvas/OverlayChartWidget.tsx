import React from "react";
import { CanvasChartData, PresentationTheme } from "../../types";
import { isLightBackground } from "../../utils/luminosity";

interface OverlayChartWidgetProps {
  data: CanvasChartData;
  theme: PresentationTheme;
  backgroundColor?: string;
}

const DEFAULT_LIGHT_SERIES = ["#2563eb", "#0ea5e9", "#6366f1", "#14b8a6", "#f59e0b", "#64748b"];
const DEFAULT_DARK_SERIES = ["#60a5fa", "#38bdf8", "#818cf8", "#2dd4bf", "#fbbf24", "#94a3b8"];

export const OverlayChartWidget: React.FC<OverlayChartWidgetProps> = ({
  data,
  theme,
  backgroundColor,
}) => {
  const effectiveBg =
    backgroundColor && backgroundColor !== "transparent"
      ? backgroundColor
      : theme.canvasBg || theme.bgColor || "#ffffff";
  const light = isLightBackground(effectiveBg);

  const primary = data.accentColor || theme.accentColor || (light ? "#2563eb" : "#60a5fa");
  const secondary = data.accentSecondary || theme.accentSecondary || (light ? "#0f172a" : "#e2e8f0");
  const textMain = light ? "#18181b" : "#f4f4f5";
  const textMuted = light ? "#71717a" : "#a1a1aa";
  const gridLine = light ? "rgba(24, 24, 27, 0.08)" : "rgba(244, 244, 245, 0.12)";
  const trackBg = light ? "rgba(24, 24, 27, 0.06)" : "rgba(255, 255, 255, 0.08)";
  const seriesPalette = [primary, ...(light ? DEFAULT_LIGHT_SERIES : DEFAULT_DARK_SERIES).filter((c) => c.toLowerCase() !== primary.toLowerCase())];

  const labels = Array.isArray(data.labels) ? data.labels : [];
  const rawValues = Array.isArray(data.values) ? data.values : [];
  const count = Math.min(labels.length, rawValues.length);
  const values = rawValues.slice(0, count).map((v) => (Number.isFinite(v) ? v : 0));
  const displayValues = labels.slice(0, count).map((_, i) =>
    data.displayValues && data.displayValues[i] != null
      ? String(data.displayValues[i])
      : `${values[i]}${data.unit || ""}`
  );
  const showValues = data.showValues !== false;

  if (count === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center p-4 text-xs" style={{ color: textMuted }}>
        차트 데이터가 없습니다
      </div>
    );
  }

  const maxAbs = Math.max(...values.map((v) => Math.abs(v)), 1);
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);

  const renderBarChart = () => (
    <div className="flex-1 min-h-0 flex flex-col justify-end gap-1.5 pt-2">
      <div className="relative flex-1 min-h-0 flex items-end gap-2 sm:gap-3 px-1 pb-1">
        {/* Subtle horizontal hairline guides */}
        <div className="absolute inset-x-0 top-0 border-t border-dashed" style={{ borderColor: gridLine }} />
        <div className="absolute inset-x-0 top-1/2 border-t border-dashed" style={{ borderColor: gridLine }} />
        <div className="absolute inset-x-0 bottom-0 border-t" style={{ borderColor: gridLine }} />

        {values.map((val, idx) => {
          const pct = Math.max(4, Math.min(100, (Math.max(val, 0) / maxVal) * 100));
          const isPeak = val === maxVal;
          const barColor = isPeak ? primary : `${primary}${light ? "85" : "75"}`;
          return (
            <div key={idx} className="relative z-10 flex-1 h-full flex flex-col items-center justify-end gap-1 min-w-0">
              {showValues && (
                <span
                  className="text-[10px] sm:text-[11px] font-semibold tabular-nums truncate max-w-full"
                  style={{ color: isPeak ? textMain : textMuted }}
                >
                  {displayValues[idx]}
                </span>
              )}
              <div
                className="w-full max-w-[44px] rounded-t-sm transition-all duration-300"
                style={{
                  height: `${pct}%`,
                  backgroundColor: barColor,
                }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2 sm:gap-3 px-1">
        {labels.slice(0, count).map((lbl, idx) => (
          <div
            key={idx}
            className="flex-1 text-center text-[10px] sm:text-[11px] font-medium truncate min-w-0"
            style={{ color: textMuted }}
          >
            {lbl}
          </div>
        ))}
      </div>
    </div>
  );

  const renderLineChart = () => {
    const svgW = 320;
    const svgH = 140;
    const padX = 24;
    const padTop = 26;
    const padBottom = 16;
    const plotW = svgW - padX * 2;
    const plotH = svgH - padTop - padBottom;
    const span = Math.max(maxVal - minVal, 1);

    const points = values.map((val, idx) => {
      const x = count === 1 ? svgW / 2 : padX + (idx / (count - 1)) * plotW;
      const y = padTop + (1 - (val - minVal) / span) * plotH;
      return { x, y, val, label: labels[idx], display: displayValues[idx] };
    });

    const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;
    const gradId = `overlay-line-grad-${Math.abs(primary.split("").reduce((a, c) => a + c.charCodeAt(0), 0))}`;

    return (
      <div className="flex-1 min-h-0 flex flex-col justify-between pt-1">
        <div className="relative flex-1 min-h-0 w-full">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full overflow-visible"
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={primary} stopOpacity={light ? 0.18 : 0.28} />
                <stop offset="100%" stopColor={primary} stopOpacity={0} />
              </linearGradient>
            </defs>

            <line x1={padX} y1={padTop} x2={svgW - padX} y2={padTop} stroke={gridLine} strokeDasharray="3 3" />
            <line
              x1={padX}
              y1={padTop + plotH / 2}
              x2={svgW - padX}
              y2={padTop + plotH / 2}
              stroke={gridLine}
              strokeDasharray="3 3"
            />
            <line x1={padX} y1={padTop + plotH} x2={svgW - padX} y2={padTop + plotH} stroke={gridLine} />

            <path d={areaPath} fill={`url(#${gradId})`} />
            <path d={linePath} fill="none" stroke={primary} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />

            {points.map((p, idx) => (
              <g key={idx}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={4}
                  fill={effectiveBg}
                  stroke={primary}
                  strokeWidth={2.2}
                />
                {showValues && (
                  <text
                    x={p.x}
                    y={Math.max(12, p.y - 9)}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill={textMain}
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {p.display}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
        <div className="flex items-center justify-between px-3 pt-1">
          {labels.slice(0, count).map((lbl, idx) => (
            <span
              key={idx}
              className="text-[10px] sm:text-[11px] font-medium truncate text-center flex-1 min-w-0"
              style={{ color: textMuted }}
            >
              {lbl}
            </span>
          ))}
        </div>
      </div>
    );
  };

  const renderDonutChart = () => {
    const positiveVals = values.map((v) => Math.max(0, v));
    const total = positiveVals.reduce((acc, v) => acc + v, 0) || 1;
    const size = 120;
    const strokeW = 18;
    const radius = (size - strokeW) / 2;
    const circumference = 2 * Math.PI * radius;

    let offsetAcc = 0;
    const segments = positiveVals.map((val, idx) => {
      const frac = val / total;
      const dash = frac * circumference;
      const seg = {
        idx,
        dash,
        gap: Math.max(0, circumference - dash),
        offset: -offsetAcc,
        pct: Math.round(frac * 100),
        color: seriesPalette[idx % seriesPalette.length],
        label: labels[idx],
        display: displayValues[idx],
      };
      offsetAcc += dash;
      return seg;
    });

    const lead = segments.reduce((best, cur) => (cur.pct > best.pct ? cur : best), segments[0]);

    return (
      <div className="flex-1 min-h-0 flex items-center gap-3 sm:gap-4 pt-1">
        <div className="relative h-full max-h-[140px] aspect-square shrink-0 flex items-center justify-center">
          <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={trackBg} strokeWidth={strokeW} />
            {segments.map((seg) => (
              <circle
                key={seg.idx}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeW}
                strokeDasharray={`${Math.max(0, seg.dash - 1.5)} ${seg.gap + 1.5}`}
                strokeDashoffset={seg.offset}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
            <span className="text-sm sm:text-base font-bold tabular-nums leading-none" style={{ color: textMain }}>
              {lead.pct}%
            </span>
            <span className="text-[9px] truncate max-w-full mt-0.5" style={{ color: textMuted }}>
              {lead.label}
            </span>
          </div>
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-center gap-1.5 overflow-hidden">
          {segments.slice(0, 6).map((seg) => (
            <div key={seg.idx} className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-2 h-2 rounded-[2px] shrink-0" style={{ backgroundColor: seg.color }} />
                <span className="truncate font-medium" style={{ color: textMain }}>
                  {seg.label}
                </span>
              </div>
              <span className="shrink-0 font-semibold tabular-nums" style={{ color: textMuted }}>
                {showValues ? seg.display : `${seg.pct}%`}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderWaterfallChart = () => {
    let running = 0;
    const bars = values.map((val, idx) => {
      const isLast = idx === count - 1;
      const start = idx === 0 || isLast ? 0 : running;
      const end = idx === 0 ? val : isLast ? running : running + val;
      if (!isLast) running = end;
      return {
        idx,
        label: labels[idx],
        display: displayValues[idx],
        delta: isLast ? end : val,
        low: Math.min(start, end),
        high: Math.max(start, end),
        isTotal: idx === 0 || isLast,
      };
    });

    const ceil = Math.max(...bars.map((b) => b.high), maxAbs, 1);
    const floor = Math.min(...bars.map((b) => b.low), 0);
    const range = Math.max(ceil - floor, 1);

    return (
      <div className="flex-1 min-h-0 flex flex-col justify-end gap-1.5 pt-2">
        <div className="relative flex-1 min-h-0 flex items-end gap-2 px-1 pb-1">
          <div className="absolute inset-x-0 bottom-0 border-t" style={{ borderColor: gridLine }} />
          {bars.map((b) => {
            const bottomPct = ((b.low - floor) / range) * 100;
            const heightPct = Math.max(4, ((b.high - b.low) / range) * 100);
            const barColor = b.isTotal
              ? secondary
              : b.delta >= 0
              ? primary
              : light
              ? "#dc2626"
              : "#f87171";
            return (
              <div key={b.idx} className="relative flex-1 h-full min-w-0">
                <div
                  className="absolute inset-x-0 mx-auto w-full max-w-[42px] flex flex-col items-center"
                  style={{ bottom: `${bottomPct}%`, height: `${heightPct}%` }}
                >
                  {showValues && (
                    <span
                      className="absolute -top-4 text-[10px] font-semibold tabular-nums whitespace-nowrap"
                      style={{ color: textMain }}
                    >
                      {b.display}
                    </span>
                  )}
                  <div className="w-full h-full rounded-[2px]" style={{ backgroundColor: barColor }} />
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-2 px-1">
          {bars.map((b) => (
            <div
              key={b.idx}
              className="flex-1 text-center text-[10px] font-medium truncate min-w-0"
              style={{ color: textMuted }}
            >
              {b.label}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div
      className="w-full h-full flex flex-col p-3.5 sm:p-4 select-none pointer-events-none"
      style={{ color: textMain }}
    >
      {/* Header */}
      {(data.title || data.unit) && (
        <div className="flex items-baseline justify-between gap-2 pb-2 shrink-0 border-b" style={{ borderColor: gridLine }}>
          <span className="text-xs sm:text-sm font-semibold tracking-tight truncate" style={{ color: textMain }}>
            {data.title || "차트"}
          </span>
          {data.unit && (
            <span className="text-[10px] font-medium shrink-0" style={{ color: textMuted }}>
              단위: {data.unit}
            </span>
          )}
        </div>
      )}

      {/* Plot area */}
      {data.chartType === "donut"
        ? renderDonutChart()
        : data.chartType === "line"
        ? renderLineChart()
        : data.chartType === "waterfall"
        ? renderWaterfallChart()
        : renderBarChart()}

      {/* Insight footer */}
      {data.insight && (
        <div
          className="pt-2 mt-1.5 border-t text-[10px] sm:text-[11px] leading-snug truncate shrink-0"
          style={{ borderColor: gridLine, color: textMuted }}
        >
          {data.insight}
        </div>
      )}
    </div>
  );
};
