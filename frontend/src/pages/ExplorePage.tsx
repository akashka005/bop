import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, Sparkles, X } from "lucide-react";
import { ToolCard } from "../components/tools/ToolCard";
import { searchEngine } from "../engines/search";
import { pageVariants } from "../lib/motion";
import { usePageSeo } from "../lib/seo";
import { CATEGORIES, CATEGORY_MAP } from "../registry/categories";
import { useCatalogStore } from "../stores/useCatalogStore";
import type { CategorySlug, ToolMetadata } from "../types/tool";

type SortMode = "featured" | "name-asc" | "name-desc" | "category";

export const ExplorePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQ);
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | "all">("all");
  const [sortBy, setSortBy] = useState<SortMode>("featured");
  const tools = useCatalogStore((s) => s.tools);

  usePageSeo({
    title: "Explore All Utilities | bop.",
    description:
      "Browse and search all local browser and server-backed utilities across all 12 BOP categories.",
    canonicalPath: "/explore",
  });

  const activeCategories = useMemo(
    () => CATEGORIES.filter((c) => tools.some((t) => t.category === c.slug)),
    [tools]
  );

  const filteredTools = useMemo(() => {
    let list: ToolMetadata[];
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = tools.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.keywords.some((k) => k.toLowerCase().includes(q)) ||
          t.synonyms.some((s) => s.toLowerCase().includes(q)) ||
          t.naturalQueries.some((n) => n.toLowerCase().includes(q))
      );
    } else {
      list = [...tools];
    }

    if (selectedCategory !== "all") {
      list = list.filter((t) => t.category === selectedCategory);
    }

    if (sortBy === "name-asc") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "name-desc") {
      list.sort((a, b) => b.name.localeCompare(a.name));
    } else if (sortBy === "category") {
      list.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
    } else if (!query.trim()) {
      list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }

    return list;
  }, [query, selectedCategory, sortBy, tools]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    if (val.trim()) setSearchParams({ q: val });
    else setSearchParams({});
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-16"
    >
      <header className="pb-6 border-b border-black/[0.06] dark:border-white/[0.08] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#FC4C01]">
            [{tools.length} WORKING UTILITIES · LOCAL + FASTAPI]
          </p>
          <h1 className="mt-1.5 font-runde text-[38px] sm:text-[48px] font-bold leading-tight text-black dark:text-white">
            Explore the toolbox
          </h1>
        </div>
        <Link
          to="/ai-studio"
          className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[#FC4C01] hover:underline whitespace-nowrap"
        >
          <Sparkles size={15} />
          Looking for AI assistants? Visit AI Studio
        </Link>
      </header>

      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder='Filter by name or intent, e.g. "gpa", "citation", "split pdf", "jwt"...'
            aria-label="Filter utilities"
            className="w-full h-11 pl-10 pr-10 rounded-2xl bg-[#F5F5F7] dark:bg-[#121212] border-apple text-[14.5px] text-black dark:text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#FC4C01]/50"
          />
          {query && (
            <button
              type="button"
              onClick={() => handleQueryChange("")}
              aria-label="Clear filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-neutral-400 hover:text-black dark:hover:text-white cursor-pointer"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <label className="inline-flex items-center gap-2 text-[13.5px] text-neutral-500 shrink-0">
          <span className="sr-only">Sort tools</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
            className="h-11 px-3.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#121212] border-apple text-[14px] text-black dark:text-white focus:outline-none cursor-pointer"
          >
            <option value="featured">Sort: Recommended</option>
            <option value="name-asc">Sort: A to Z</option>
            <option value="name-desc">Sort: Z to A</option>
            <option value="category">Sort: Category</option>
          </select>
        </label>
      </div>
      <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={`h-9 px-4 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${selectedCategory === "all"
              ? "bg-[#FC4C01] text-white shadow-sm"
              : "bg-[#F5F5F7] dark:bg-[#121212] border-apple text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white"
            }`}
        >
          All ({tools.length})
        </button>
        {activeCategories.map((cat) => {
          const count = tools.filter((t) => t.category === cat.slug).length;
          const active = selectedCategory === cat.slug;
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`h-9 px-4 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${active
                  ? "bg-[#FC4C01] text-white shadow-sm"
                  : "bg-[#F5F5F7] dark:bg-[#121212] border-apple text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white"
                }`}
            >
              {cat.shortName} ({count})
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-[13px] text-[#777871] tabular-nums">
        Showing {filteredTools.length} of {tools.length} utilities
        {selectedCategory !== "all" ? ` in ${CATEGORY_MAP[selectedCategory].name}` : ""}
        {query.trim() ? ` matching “${query.trim()}”` : ""}
      </p>

      {filteredTools.length === 0 ? (
        <div className="mt-8 rounded-[20px] bg-[#FFFFFF] border border-[#EAE8E1] p-12 text-center">
          <h2 className="font-editorial text-[28px] text-[#242522]">No matching tools found</h2>
          <p className="mt-2 text-[14.5px] text-[#777871] max-w-[46ch] mx-auto">
            Try clearing your category filter or searching with simpler terms like “pdf”, “image”,
            “json”, or “calculator”.
          </p>
          <button
            type="button"
            onClick={() => {
              handleQueryChange("");
              setSelectedCategory("all");
            }}
            className="mt-5 h-10 px-4 rounded-[10px] bg-[#242522] text-[#FAF9F6] text-[13.5px] font-medium hover:bg-[#353732] cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTools.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      )}
    </motion.div>
  );
};