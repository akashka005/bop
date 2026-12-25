import React from "react";
import {
  FileText,
  Image,
  Film,
  Code2,
  Type,
  Calculator,
  Sparkles,
  ShieldCheck,
  QrCode,
  Palette,
  CheckSquare,
  Share2,
  Layers,
  Scissors,
  Minimize2,
  RotateCw,
  FileOutput,
  FileImage,
  Maximize2,
  Crop,
  RefreshCw,
  Pipette,
  FileCode2,
  Braces,
  CheckCircle2,
  Binary,
  Fingerprint,
  KeyRound,
  Regex,
  AlignLeft,
  Hash,
  CaseSensitive,
  GitCompare,
  Percent,
  Landmark,
  Receipt,
  Calendar,
  TrendingUp,
  ScanLine,
  SwatchBook,
  Languages,
  Mail,
  SpellCheck,
  PenLine,
  BookOpen,
  Mic,
  Heading,
  Lightbulb,
  Terminal,
  ScanText,
  type LucideIcon,
} from "lucide-react";
import type { AccentColorKey } from "../../types/tool";

export const ACCENT_STYLES: Record<
  AccentColorKey,
  {
    hex: string;
    softBg: string;
    border: string;
    text: string;
    dot: string;
  }
> = {
  blue: {
    hex: "#5579E8",
    softBg: "bg-[#5579E8]/[0.09]",
    border: "border-[#5579E8]/20",
    text: "text-[#3B5CC9]",
    dot: "bg-[#5579E8]",
  },
  violet: {
    hex: "#9672D9",
    softBg: "bg-[#9672D9]/[0.09]",
    border: "border-[#9672D9]/20",
    text: "text-[#744EC0]",
    dot: "bg-[#9672D9]",
  },
  coral: {
    hex: "#EB897B",
    softBg: "bg-[#EB897B]/[0.11]",
    border: "border-[#EB897B]/25",
    text: "text-[#C65B4C]",
    dot: "bg-[#EB897B]",
  },
  mint: {
    hex: "#55A98B",
    softBg: "bg-[#55A98B]/[0.10]",
    border: "border-[#55A98B]/20",
    text: "text-[#2E7E63]",
    dot: "bg-[#55A98B]",
  },
  amber: {
    hex: "#DDA64E",
    softBg: "bg-[#DDA64E]/[0.12]",
    border: "border-[#DDA64E]/25",
    text: "text-[#A77423]",
    dot: "bg-[#DDA64E]",
  },
  rose: {
    hex: "#D77DAB",
    softBg: "bg-[#D77DAB]/[0.10]",
    border: "border-[#D77DAB]/20",
    text: "text-[#B35084]",
    dot: "bg-[#D77DAB]",
  },
};

export const ICON_MAP: Record<string, LucideIcon> = {
  FileText,
  Image,
  Film,
  Code2,
  Type,
  Calculator,
  Sparkles,
  ShieldCheck,
  QrCode,
  Palette,
  CheckSquare,
  Share2,
  Layers,
  Scissors,
  Minimize2,
  RotateCw,
  FileOutput,
  FileImage,
  Maximize2,
  Crop,
  RefreshCw,
  Pipette,
  FileCode2,
  Braces,
  CheckCircle2,
  Binary,
  Fingerprint,
  KeyRound,
  Regex,
  AlignLeft,
  Hash,
  CaseSensitive,
  GitCompare,
  Percent,
  Landmark,
  Receipt,
  Calendar,
  TrendingUp,
  ScanLine,
  SwatchBook,
  Languages,
  Mail,
  SpellCheck,
  PenLine,
  BookOpen,
  Mic,
  Heading,
  Lightbulb,
  Terminal,
  ScanText,
};

interface CategoryIconProps {
  name: string;
  accent: AccentColorKey;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name,
  accent,
  size = "md",
  className = "",
}) => {
  const Icon = ICON_MAP[name] ?? FileText;
  const style = ACCENT_STYLES[accent];
  const boxSize =
    size === "sm"
      ? "h-8 w-8 rounded-[10px]"
      : size === "lg"
      ? "h-12 w-12 rounded-[14px]"
      : "h-10 w-10 rounded-[12px]";
  const iconSize = size === "sm" ? 16 : size === "lg" ? 22 : 18;

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 ${boxSize} ${style.softBg} ${style.text} ${className}`}
      aria-hidden="true"
    >
      <Icon size={iconSize} strokeWidth={1.75} />
    </span>
  );
};
