import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Clock, Sparkles, Trash2 } from "lucide-react";
import { CategoryIcon } from "../components/brand/CategoryIcon";
import { Button } from "../components/ui/Button";
import { pageVariants } from "../lib/motion";
import { usePageSeo } from "../lib/seo";
import { CATEGORY_MAP } from "../registry/categories";
import { useBopStore } from "../stores/useBopStore";
import { useCatalogStore } from "../stores/useCatalogStore";

export const RecentPage: React.FC = () => {
  const recentTools = useBopStore((s) => s.recentTools);
  const clearRecentTools = useBopStore((s) => s.clearRecentTools);
  const toolMap = useCatalogStore((s) => s.toolMap);
  const aiOperations = useCatalogStore((s) => s.aiOperations);

  usePageSeo({
    title: "Recently Used Utilities | bop.",
    description: "Reopen tools you recently used in BOP. Only tool IDs are stored locally—never your files.",
    canonicalPath: "/recent",
  });

  const entries = recentTools
    .map((entry) => {
      if (entry.kind === "ai-tool") {
        const aiOp = aiOperations.find((o) => o.operation === entry.slug);
        if (!aiOp) return null;
        return {
          key: `ai-${aiOp.operation}`,
          name: aiOp.name,
          description: aiOp.description,
          categoryName: "AI Studio",
          accent: "violet" as const,
          iconName: "Sparkles",
          route: `/ai-studio/${aiOp.operation}`,
          openedAt: entry.openedAt,
          isAi: true,
        };
      }
      const tool = toolMap[entry.slug];
      if (!tool) return null;
      const cat = CATEGORY_MAP[tool.category];
      return {
        key: `tool-${tool.slug}`,
        name: tool.name,
        description: tool.description,
        categoryName: cat.name,
        accent: cat.accent,
        iconName: tool.iconName,
        route: `/tools/${tool.slug}`,
        openedAt: entry.openedAt,
        isAi: false,
      };
    })
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-16"
    >
      <header className="pb-6 border-b border-[#EAE8E1] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[13px] text-[#777871]">
            Only tool names and timestamps are stored locally—never your uploaded files
          </p>
          <h1 className="mt-1 font-editorial text-[38px] sm:text-[46px] leading-tight text-[#242522]">
            Recently Used
          </h1>
        </div>
        {entries.length > 0 && (
          <Button variant="secondary" size="sm" onClick={clearRecentTools}>
            <Trash2 size={14} />
            Clear history
          </Button>
        )}
      </header>

      {entries.length === 0 ? (
        <div className="mt-8 rounded-[22px] bg-[#FFFFFF] border border-[#EAE8E1] p-12 text-center">
          <div className="mx-auto h-12 w-12 rounded-[14px] bg-[#5579E8]/10 text-[#3B5CC9] flex items-center justify-center">
            <Clock size={22} />
          </div>
          <h2 className="mt-4 font-editorial text-[28px] text-[#242522]">
            Your recent bench is clear
          </h2>
          <p className="mt-1.5 max-w-[46ch] mx-auto text-[14.5px] text-[#777871]">
            Tools you open will appear here automatically so you can jump back in within a second.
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
        <ul className="mt-7 divide-y divide-[#EAE8E1] bg-[#FFFFFF] border border-[#EAE8E1] rounded-[20px] overflow-hidden">
          {entries.map((item) => (
            <li key={item.key}>
              <Link
                to={item.route}
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#FAF9F6] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <CategoryIcon name={item.iconName} accent={item.accent} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[15px] font-semibold text-[#242522] truncate">
                        {item.name}
                      </span>
                      {item.isAi && <Sparkles size={13} className="text-[#9672D9] shrink-0" />}
                    </div>
                    <p className="text-[13px] text-[#777871] truncate">
                      {item.categoryName} · {item.description}
                    </p>
                  </div>
                </div>
                <span className="text-[12px] font-mono tabular-nums text-[#9A9A92] shrink-0">
                  {new Date(item.openedAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  );
};
