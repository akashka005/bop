import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { playClick } from "../../lib/sound";

interface RarePremiumButtonProps extends HTMLMotionProps<"button"> {
  variant?: "primary" | "premium" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export const RarePremiumButton: React.FC<RarePremiumButtonProps> = ({
  variant = "primary",
  size = "md",
  className = "",
  onClick,
  children,
  ...rest
}) => {
  const sizes = {
    sm: "h-9 px-3.5 text-[13px] rounded-[11px] gap-1.5",
    md: "h-11 px-5 text-[14px] rounded-[13px] gap-2",
    lg: "h-12 px-6 text-[15px] rounded-[15px] gap-2",
  };

  const variants = {
    primary:
      "bg-[#242522] text-[#FAF9F6] border border-[#242522] shadow-[0_2px_8px_rgba(36,37,34,0.16),inset_0_1px_0_rgba(255,255,255,0.14)] hover:bg-[#32342F]",
    premium:
      "rare-premium-gradient text-white border border-white/20 shadow-[0_8px_24px_-6px_rgba(85,121,232,0.45),inset_0_1px_0_rgba(255,255,255,0.35)]",
    secondary:
      "bg-[#FFFFFF] text-[#242522] border border-[#DCD9D0] shadow-[0_1px_2px_rgba(36,37,34,0.04)] hover:bg-[#F4F2ED] hover:border-[#CFCBBF]",
    ghost: "bg-transparent text-[#575852] hover:bg-[#F4F2ED] hover:text-[#242522]",
    danger:
      "bg-[#FDF2F0] text-[#B84A3C] border border-[#EB897B]/40 hover:bg-[#FBE6E2]",
  };

  return (
    <motion.button
      whileHover={{ y: -1.5, scale: 1.01 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 460, damping: 26 }}
      onClick={(e) => {
        playClick();
        onClick?.(e);
      }}
      className={`relative overflow-hidden inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${sizes[size]} ${variants[variant]} ${className}`}
      {...rest}
    >
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </motion.button>
  );
};