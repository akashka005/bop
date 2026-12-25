import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Cpu, Heart, Server } from "lucide-react";
import { playClick } from "../../lib/sound";
import { CATEGORY_MAP } from "../../registry/categories";
import { useBopStore } from "../../stores/useBopStore";
import type { ToolMetadata } from "../../types/tool";
import { CategoryIcon } from "../brand/CategoryIcon";
import { RareSpotlightCard } from "../rareui/RareSpotlightCard";

interface ToolCardProps {
  tool: ToolMetadata;
  compact?: boolean;
}

export const ToolCard: React.FC<ToolCardProps> = ({ tool, compact = false }) => {
  const category = CATEGORY_MAP[tool.category];
  const isFav = useBopStore((s) => s.favorites.includes(tool.slug));
  const toggleFavorite = useBopStore((s) => s.toggleFavorite);

  return (
    <RareSpotlightCard className="group h-full">
      <div className="relative flex flex-col justify-between h-full p-5">
        <Link
          to={`/tools/${tool.slug}`}
          onClick={() => playClick()}
          className="absolute inset-0 rounded-[26px] focus-visible:outline-2 focus-visible:outline-[#FC4C01]"
          aria-label={`Open ${tool.name}`}
        />

        <div>
          <div className="flex items-start justify-between gap-3">
            <CategoryIcon
              name={tool.iconName}
              accent={category.accent}
              size={compact ? "sm" : "md"}
            />

            <div className="flex items-center gap-1.5">
              {!compact && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[10.5px] tracking-tight border ${
                    tool.processingMode === "local"
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                      : "bg-[#FC4C01]/10 text-[#FC4C01] border-[#FC4C01]/25"
                  }`}
                >
                  {tool.processingMode === "local" ? <Cpu size={10} /> : <Server size={10} />}
                  {tool.processingMode === "local" ? "LOCAL" : "SERVER"}
                </span>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.82 }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  playClick();
                  toggleFavorite(tool.slug);
                }}
                aria-label={
                  isFav ? `Remove ${tool.name} from favorites` : `Save ${tool.name} to favorites`
                }
                aria-pressed={isFav}
                className={`relative z-10 inline-flex items-center justify-center h-8 w-8 rounded-full transition-colors cursor-pointer ${
                  isFav
                    ? "text-[#FC4C01] bg-[#FC4C01]/15"
                    : "text-neutral-400 dark:text-neutral-500 hover:text-black dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                }`}
              >
                <Heart size={15} className={isFav ? "fill-current" : ""} strokeWidth={1.75} />
              </motion.button>
            </div>
          </div>

          <div className="mt-4">
            <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-neutral-500 dark:text-neutral-500">
              {category.shortName}
            </div>
            <h3 className="mt-1 font-runde text-[17px] font-bold tracking-tight text-black dark:text-white group-hover:text-[#FC4C01] transition-colors">
              {tool.name}
            </h3>
            {!compact && (
              <p className="mt-1.5 text-[13.5px] leading-[1.55] text-neutral-600 dark:text-neutral-400 line-clamp-2">
                {tool.description}
              </p>
            )}
          </div>
        </div>

        {!compact && (
          <div className="mt-5 pt-3.5 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-[12.5px] font-medium text-neutral-500 dark:text-neutral-400 group-hover:text-black dark:group-hover:text-white transition-colors">
            <span>Open utility</span>
            <ArrowUpRight
              size={15}
              className="group-hover:text-[#FC4C01] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </div>
        )}
      </div>
    </RareSpotlightCard>
  );
};
