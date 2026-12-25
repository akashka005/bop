import React from "react";
import { motion } from "framer-motion";
import { playClick } from "../../lib/sound";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "premium";
  size?: "sm" | "md" | "lg";
}

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  className = "",
  onClick,
  children,
  disabled,
  type = "button",
  ...rest
}) => {
  const sizes = {
    sm: "h-9 px-3.5 text-[13px] rounded-xl gap-1.5",
    md: "h-11 px-5 text-[14px] rounded-2xl gap-2",
    lg: "h-12 px-6 text-[15px] rounded-2xl gap-2",
  };

  const variants = {
    primary: "rare-orange-btn font-semibold",
    premium: "rare-orange-btn font-semibold",
    secondary:
      "bg-white dark:bg-neutral-900 text-black dark:text-white border-apple hover:bg-neutral-100 dark:hover:bg-neutral-800",
    ghost:
      "bg-transparent text-neutral-600 dark:text-neutral-400 hover:bg-black/[0.05] dark:hover:bg-white/[0.07] hover:text-black dark:hover:text-white",
    danger:
      "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25 hover:bg-red-500/15",
  };

  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 460, damping: 28 }}
      onClick={(e) => {
        if (!disabled) playClick();
        onClick?.(e);
      }}
      className={`inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${sizes[size]} ${variants[variant]} ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
};
