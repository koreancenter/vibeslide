import React from "react";
import { SlideData, PresentationTheme, Language } from "../../types";

interface SlideFrameFooterProps {
  slide: SlideData;
  theme: PresentationTheme;
  language?: Language;
}

export const SlideFrameFooter: React.FC<SlideFrameFooterProps> = ({
  slide,
  theme,
  language = "ko",
}) => {
  const isKo = language === "ko";
  return (
    <div
      className="shrink-0 flex items-center justify-between pt-1.5 border-t text-[11px]"
      style={{ borderColor: theme.borderColor, color: theme.textMuted }}
    >
      <span>{slide.docCode || "KIND-2026"}</span>
      <span>{isKo ? "공식 전략 프레젠테이션" : "Official Strategic Presentation"}</span>
    </div>
  );
};
