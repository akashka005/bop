import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { playClick, playHoverTick } from "../../lib/sound";
import type { AccentColorKey } from "../../types/tool";
import { CategoryIcon } from "../brand/CategoryIcon";

interface RareFolderCardProps {
  to: string;
  name: string;
  description: string;
  iconName: string;
  accent: AccentColorKey;
  count: number;
  previewItems: string[];
  featured?: boolean;
  className?: string;
}

export const RareFolderCard: React.FC<RareFolderCardProps> = ({
  to,
  name,
  description,
  iconName,
  accent,
  count,
  previewItems,
  featured = false,
  className = "",
}) => {
  const [hovered, setHovered] = useState(false);
  const sheets = previewItems.slice(0, 3);

  return (
    <Link
      to={to}
      onClick={() => playClick()}
      onMouseEnter={() => {
        setHovered(true);
        playHoverTick();
      }}
      onMouseLeave={() => setHovered(false)}
      className={`group relative flex flex-col justify-between rounded-[32px] bg-[#F5F5F7] dark:bg-[#121212] border-apple p-6 sm:p-7 overflow-hidden transition-colors duration-200 hover:bg-[#EFEFF2] dark:hover:bg-[#171717] ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: hovered ? 1 : 0,
          background:
            "radial-gradient(360px circle at 85% 15%, rgba(252,76,1,0.12), transparent 65%)",
        }}
      />

      <div className="relative z-10">
        <div className="flex items-start justify-between gap-4">
          <div className="relative h-[68px] w-[86px] pt-2.5 select-none" style={{ perspective: 520 }}>
            <div className="absolute left-0 top-0 h-[15px] w-[34px] rounded-t-[7px] bg-[#FC4C01]/90" />
            <div className="absolute inset-x-0 bottom-0 top-[10px] rounded-[12px] rounded-tl-none bg-neutral-200/90 dark:bg-neutral-800/90 border border-black/[0.06] dark:border-white/[0.08]" />

            {sheets.map((label, i) => {
              const rot = i === 0 ? -12 : i === 1 ? 0 : 12;
              const tx = i === 0 ? -10 : i === 1 ? 0 : 10;
              const ty = hovered ? -(18 + (i === 1 ? 6 : 0)) : -2;
              return (
                <motion.div
                  key={label}
                  animate={{
                    y: ty,
                    x: hovered ? tx : 0,
                    rotate: hovered ? rot : 0,
                    scale: hovered ? 1 : 0.94,
                  }}
                  transition={{ type: "spring", stiffness: 360, damping: 22 }}
                  className="absolute left-[10px] right-[10px] bottom-[9px] h-[38px] rounded-[8px] bg-white dark:bg-neutral-900 border border-black/[0.08] dark:border-white/[0.12] shadow-md px-2 py-1.5 flex flex-col justify-between"
                >
                  <div className="h-[3px] w-7 rounded-full bg-[#FC4C01]/70" />
                  <span className="text-[7.5px] font-mono text-neutral-600 dark:text-neutral-300 truncate leading-none">
                    {label}
                  </span>
                </motion.div>
              );
            })}

            <motion.div
              animate={{ rotateX: hovered ? -30 : 0 }}
              transition={{ type: "spring", stiffness: 340, damping: 24 }}
              style={{ transformOrigin: "bottom center" }}
              className="absolute inset-x-0 bottom-0 h-[44px] rounded-[12px] bg-white/80 dark:bg-neutral-900/85 border border-black/[0.08] dark:border-white/[0.12] backdrop-blur-md shadow-sm flex items-center justify-center"
            >
              <CategoryIcon name={iconName} accent={accent} size="sm" />
            </motion.div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-[12px] tabular-nums text-[#FC4C01]">[{count}]</span>
            <ArrowUpRight
              size={18}
              className="text-neutral-400 dark:text-neutral-500 group-hover:text-[#FC4C01] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </div>
        </div>

        <div className="mt-5">
          <h3
            className={`font-runde font-bold tracking-tight text-black dark:text-white ${featured ? "text-[22px]" : "text-[18px]"
              }`}
          >
            {name}
          </h3>
          <p className="mt-1.5 text-[13.5px] leading-[1.55] text-neutral-600 dark:text-neutral-400">
            {description}
          </p>
        </div>
      </div>

      {previewItems.length > 0 && (
        <div className="relative z-10 mt-5 pt-4 border-t border-black/[0.06] dark:border-white/[0.07] flex flex-wrap gap-1.5">
          {previewItems.slice(0, featured ? 4 : 2).map((item) => (
            <span
              key={item}
              className="px-2.5 py-0.5 rounded-full bg-white dark:bg-neutral-900 border border-black/[0.06] dark:border-white/[0.08] text-[11.5px] text-neutral-700 dark:text-neutral-300 truncate max-w-[165px]"
            >
              {item}
            </span>
          ))}
          {count > (featured ? 4 : 2) && (
            <span className="px-2 py-0.5 text-[11.5px] font-mono text-[#FC4C01]">
              +{count - (featured ? 4 : 2)}
            </span>
          )}
        </div>
      )}
    </Link>
  );
};