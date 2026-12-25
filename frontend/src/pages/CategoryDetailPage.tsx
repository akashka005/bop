import React, { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ChevronRight, Search } from "lucide-react";
import { CategoryIcon } from "../components/brand/CategoryIcon";
import { ToolCard } from "../components/tools/ToolCard";
import { pageVariants } from "../lib/motion";
import { usePageSeo } from "../lib/seo";
import { CATEGORY_MAP } from "../registry/categories";
import { useCatalogStore } from "../stores/useCatalogStore";
import type { CategorySlug } from "../types/tool";

export const CategoryDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const category = slug ? CATEGORY_MAP[slug as CategorySlug] : undefined;
  const [filter, setFilter] = useState("");
  const allTools = useCatalogStore((s) => s.tools);

  usePageSeo({
    title: category ? `${category.name} Utilities | bop.` : "Category Not Found | bop.",
    description: category?.description || "Explore digital utilities on BOP.",
    canonicalPath: category ? `/categories/${category.slug}` : "/categories",
  });

  const tools = useMemo(
    () => (category ? allTools.filter((t) => t.category === category.slug) : []),
    [category, allTools]
  );

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return tools;
    return tools.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [tools, filter]);

  if (!category) {
    return (
      <div className="max-w-[780px] mx-auto px-6 py-20 text-center">
        <h1 className="font-editorial text-[36px] text-[#242522]">Category not found</h1>
        <p className="mt-2 text-[#777871]">
          We couldn&apos;t find that collection. Browse all twelve categories below.
        </p>
        <Link
          to="/categories"
          className="mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-[12px] bg-[#242522] text-[#FAF9F6] text-[14px] font-medium"
        >
          View all categories
        </Link>
      </div>
    );
  }

  const related = category.relatedCategories.map((c) => CATEGORY_MAP[c]).filter(Boolean);

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-16"
    >
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#777871]">
        <Link to="/" className="hover:text-[#242522]">
          Home
        </Link>
        <ChevronRight size={14} className="text-[#9A9A92]" />
        <Link to="/categories" className="hover:text-[#242522]">
          Categories
        </Link>
        <ChevronRight size={14} className="text-[#9A9A92]" />
        <span className="text-[#242522] font-medium">{category.name}</span>
      </nav>

      <header className="mt-5 pb-7 border-b border-[#EAE8E1] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="flex items-start gap-4">
          <CategoryIcon name={category.iconName} accent={category.accent} size="lg" />
          <div>
            <p className="text-[12.5px] text-[#777871] tabular-nums">
              {tools.length > 0
                ? `${tools.length} working ${tools.length === 1 ? "utility" : "utilities"}`
                : "Upcoming category"}
            </p>
            <h1 className="mt-1 font-editorial text-[38px] sm:text-[46px] leading-tight text-[#242522]">
              {category.name}
            </h1>
            <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-[#777871]">
              {category.editorialLead}
            </p>
          </div>
        </div>

        {tools.length > 1 && (
          <div className="relative w-full lg:w-[290px] shrink-0">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A9A92] pointer-events-none"
            />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={`Search within ${category.shortName}...`}
              aria-label={`Search within ${category.name}`}
              className="w-full h-10 pl-9 pr-3.5 rounded-[12px] bg-[#FFFFFF] border border-[#DCD9D0] text-[13.5px] text-[#242522] focus:border-[#5579E8] focus:outline-none"
            />
          </div>
        )}
      </header>

      {tools.length === 0 ? (
        <section className="mt-8 rounded-[22px] bg-[#FFFFFF] border border-[#EAE8E1] p-10 text-center">
          <h2 className="font-editorial text-[30px] text-[#242522]">
            {category.name} utilities are coming in the next release
          </h2>
          <p className="mt-2 max-w-[54ch] mx-auto text-[14.5px] leading-relaxed text-[#777871]">
            We never publish stub forms or fake buttons. Every utility launches only once it works
            genuinely end-to-end. In the meantime, explore our 30 active local utilities or AI Studio.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/explore"
              className="h-11 px-5 inline-flex items-center gap-2 rounded-[12px] bg-[#242522] text-[#FAF9F6] text-[14px] font-medium"
            >
              Browse active tools
              <ArrowRight size={15} />
            </Link>
            <Link
              to="/ai-studio"
              className="h-11 px-5 inline-flex items-center gap-2 rounded-[12px] bg-[#FFFFFF] border border-[#DCD9D0] text-[#242522] text-[14px] font-medium hover:bg-[#F4F2ED]"
            >
              Visit AI Studio
            </Link>
          </div>
        </section>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-[18px] bg-[#FFFFFF] border border-[#EAE8E1] p-10 text-center">
          <p className="text-[15px] font-medium text-[#242522]">
            No tools in {category.name} match “{filter}”.
          </p>
          <button
            type="button"
            onClick={() => setFilter("")}
            className="mt-3 text-[13.5px] font-medium text-[#5579E8] hover:underline cursor-pointer"
          >
            Show all {tools.length} tools
          </button>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      )}

      {related.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#EAE8E1]">
          <h2 className="font-editorial text-[28px] text-[#242522]">Related categories</h2>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {related.map((cat) => (
              <Link
                key={cat.slug}
                to={cat.slug === "ai-studio" ? "/ai-studio" : `/categories/${cat.slug}`}
                className="flex items-center gap-3.5 p-4 rounded-[16px] bg-[#FFFFFF] border border-[#EAE8E1] hover:border-[#DCD9D0] transition-colors"
              >
                <CategoryIcon name={cat.iconName} accent={cat.accent} size="md" />
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[#242522] truncate">{cat.name}</p>
                  <p className="text-[12.5px] text-[#777871] truncate">{cat.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
};
