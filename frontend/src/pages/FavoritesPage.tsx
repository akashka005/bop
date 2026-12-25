import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Heart } from "lucide-react";
import { ToolCard } from "../components/tools/ToolCard";
import { pageVariants } from "../lib/motion";
import { usePageSeo } from "../lib/seo";
import { useBopStore } from "../stores/useBopStore";
import { useCatalogStore } from "../stores/useCatalogStore";
import type { ToolMetadata } from "../types/tool";

export const FavoritesPage: React.FC = () => {
  const favorites = useBopStore((s) => s.favorites);
  const toolMap = useCatalogStore((s) => s.toolMap);

  usePageSeo({
    title: "Saved Favorites | bop.",
    description: "Quick access to your bookmarked BOP utilities, stored locally in your browser.",
    canonicalPath: "/favorites",
  });

  const savedTools = favorites
    .map((slug) => toolMap[slug])
    .filter((t): t is ToolMetadata => Boolean(t));

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-16"
    >
      <header className="pb-6 border-b border-[#EAE8E1]">
        <p className="text-[13px] text-[#777871]">
          Stored locally in your browser · No account needed
        </p>
        <h1 className="mt-1 font-editorial text-[38px] sm:text-[46px] leading-tight text-[#242522]">
          Favorites
        </h1>
      </header>

      {savedTools.length === 0 ? (
        <div className="mt-8 rounded-[22px] bg-[#FFFFFF] border border-[#EAE8E1] p-12 text-center">
          <div className="mx-auto h-12 w-12 rounded-[14px] bg-[#D77DAB]/10 text-[#B35084] flex items-center justify-center">
            <Heart size={22} />
          </div>
          <h2 className="mt-4 font-editorial text-[28px] text-[#242522]">
            No favorites saved yet
          </h2>
          <p className="mt-1.5 max-w-[46ch] mx-auto text-[14.5px] text-[#777871]">
            Tap the heart icon on any utility card or workspace to keep your everyday tools one
            click away.
          </p>
          <Link
            to="/explore"
            className="mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-[12px] bg-[#242522] text-[#FAF9F6] text-[14px] font-medium"
          >
            Explore utilities
            <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedTools.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      )}
    </motion.div>
  );
};