import React from "react";

interface BopLogoProps {
  variant?: "wordmark" | "compact" | "monochrome";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const BopLogo: React.FC<BopLogoProps> = ({
  variant = "wordmark",
  size = "md",
  className = "",
}) => {
  if (variant === "compact") {
    const dim = size === "sm" ? "h-7 w-7 text-base" : size === "lg" ? "h-11 w-11 text-2xl" : "h-9 w-9 text-xl";
    return (
      <span
        aria-label="bop."
        className={`inline-flex items-center justify-center rounded-[10px] bg-[#242522] text-[#FAF9F6] font-editorial select-none shrink-0 ${dim} ${className}`}
      >
        b
        <span className="text-[#5579E8] leading-none">.</span>
      </span>
    );
  }

  const textSize =
    size === "sm"
      ? "text-[22px]"
      : size === "lg"
      ? "text-[34px]"
      : "text-[27px]";

  const dotColor = variant === "monochrome" ? "text-[#242522]" : "text-[#5579E8]";

  return (
    <span
      className={`inline-flex items-baseline font-editorial leading-none tracking-[-0.02em] text-[#242522] select-none whitespace-nowrap shrink-0 ${textSize} ${className}`}
    >
      bop
      <span className={`${dotColor} font-sans font-bold text-[0.72em] ml-[0.5px]`}>.</span>
    </span>
  );
};
