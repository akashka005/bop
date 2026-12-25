import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ChevronDown,
  ChevronRight,
  Cpu,
  Heart,
  Lock,
  Server,
  Share2,
  Check,
} from "lucide-react";
import { copyToClipboard } from "../../lib/format";
import { pageVariants } from "../../lib/motion";
import { CATEGORY_MAP } from "../../registry/categories";
import { useBopStore } from "../../stores/useBopStore";
import { useCatalogStore } from "../../stores/useCatalogStore";
import type { ToolMetadata } from "../../types/tool";
import { CategoryIcon } from "../brand/CategoryIcon";
import { ToolCard } from "../tools/ToolCard";

interface ToolWorkspaceShellProps {
  tool: ToolMetadata;
  children: React.ReactNode;
}

export const ToolWorkspaceShell: React.FC<ToolWorkspaceShellProps> = ({
  tool,
  children,
}) => {
  const category = CATEGORY_MAP[tool.category];
  const isFav = useBopStore((s) => s.favorites.includes(tool.slug));
  const toggleFavorite = useBopStore((s) => s.toggleFavorite);
  const recordRecentTool = useBopStore((s) => s.recordRecentTool);
  const [copiedLink, setCopiedLink] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    recordRecentTool(tool.slug, "tool");
  }, [tool.slug, recordRecentTool]);

  const toolMap = useCatalogStore((s) => s.toolMap);
  const relatedTools = tool.relatedSlugs
    .map((slug) => toolMap[slug])
    .filter((t): t is ToolMetadata => Boolean(t));

  const handleShare = async () => {
    const ok = await copyToClipboard(window.location.href);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16"
    >
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-neutral-500 flex-wrap">
        <Link to="/" className="hover:text-black dark:hover:text-white transition-colors">
          Home
        </Link>
        <ChevronRight size={14} />
        <Link
          to={`/categories/${category.slug}`}
          className="hover:text-black dark:hover:text-white transition-colors"
        >
          {category.name}
        </Link>
        <ChevronRight size={14} />
        <span className="text-black dark:text-white font-medium">{tool.name}</span>
      </nav>

      {/* Tool Header */}
      <header className="mt-5 flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-black/[0.06] dark:border-white/[0.08]">
        <div className="flex items-start gap-4">
          <CategoryIcon name={tool.iconName} accent={category.accent} size="lg" />
          <div>
            <div className="flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.04em] text-neutral-500">
              <span className="inline-flex items-center gap-1.5">
                {tool.processingMode === "local" ? (
                  <Cpu size={13} className="text-emerald-500" />
                ) : (
                  <Server size={13} className="text-[#FC4C01]" />
                )}
                {tool.processingMode === "local"
                  ? "Local browser processing"
                  : "FastAPI server engine"}
              </span>
              <span aria-hidden="true">·</span>
              <span>{category.name}</span>
            </div>
            <h1 className="mt-1 font-runde text-[34px] sm:text-[42px] font-bold leading-[1.08] text-black dark:text-white">
              {tool.name}
            </h1>
            <p className="mt-2 max-w-[64ch] text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">
              {tool.longDescription}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => toggleFavorite(tool.slug)}
            aria-pressed={isFav}
            className={`inline-flex items-center gap-2 h-10 px-4 rounded-full text-[13.5px] font-medium transition-colors cursor-pointer ${
              isFav
                ? "bg-[#FC4C01]/15 text-[#FC4C01] border border-[#FC4C01]/30"
                : "bg-[#F5F5F7] dark:bg-[#171717] border-apple text-black dark:text-white hover:bg-neutral-200/70 dark:hover:bg-neutral-800"
            }`}
          >
            <Heart size={15} className={isFav ? "fill-current" : ""} />
            {isFav ? "Saved" : "Save"}
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#F5F5F7] dark:bg-[#171717] border-apple text-[13.5px] font-medium text-black dark:text-white hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            {copiedLink ? <Check size={15} className="text-emerald-500" /> : <Share2 size={15} />}
            {copiedLink ? "Link copied" : "Share"}
          </button>
        </div>
      </header>

      {/* Main Interactive Tool Surface */}
      <section
        aria-label={`${tool.name} workspace`}
        className="mt-7 bg-[#FFFFFF] dark:bg-[#121212] border-apple rounded-[32px] p-5 sm:p-8"
      >
        {children}
      </section>

      {/* Privacy Disclosure Bar */}
      <section className="mt-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#121212] border-apple px-5 py-4 flex items-start gap-3.5">
        <Lock size={17} className="text-[#FC4C01] shrink-0 mt-0.5" />
        <div className="text-[13.5px] leading-relaxed text-neutral-600 dark:text-neutral-400">
          <span className="font-semibold text-black dark:text-white">Where your data goes: </span>
          {tool.privacyNote}
        </div>
      </section>

      {/* Instructions & FAQs Grid */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-5">
          <h2 className="font-editorial text-[26px] text-[#242522]">How to use {tool.name}</h2>
          <ol className="mt-4 space-y-3">
            {tool.instructions.map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-[14px] leading-relaxed text-[#575852]">
                <span className="h-6 w-6 rounded-[8px] bg-[#F4F2ED] border border-[#EAE8E1] text-[12px] font-mono tabular-nums text-[#242522] flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="lg:col-span-7">
          <h2 className="font-editorial text-[26px] text-[#242522]">Common questions</h2>
          <div className="mt-4 divide-y divide-[#EAE8E1] border-y border-[#EAE8E1]">
            {tool.faqs.map((faq, idx) => {
              const expanded = openFaq === idx;
              return (
                <div key={idx} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(expanded ? null : idx)}
                    aria-expanded={expanded}
                    className="w-full flex items-center justify-between gap-4 text-left text-[14.5px] font-medium text-[#242522] cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      size={16}
                      className={`text-[#777871] shrink-0 transition-transform duration-150 ${
                        expanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {expanded && (
                    <p className="mt-2 text-[14px] leading-relaxed text-[#777871]">{faq.answer}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Related Utilities */}
      {relatedTools.length > 0 && (
        <section className="mt-12 pt-10 border-t border-[#EAE8E1]">
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="font-editorial text-[28px] text-[#242522]">Related utilities</h2>
              <p className="text-[14px] text-[#777871]">Continue your workflow without switching apps.</p>
            </div>
            <Link
              to={`/categories/${category.slug}`}
              className="text-[13.5px] font-medium text-[#5579E8] hover:underline"
            >
              View all in {category.shortName}
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {relatedTools.map((rel) => (
              <ToolCard key={rel.slug} tool={rel} />
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
};
