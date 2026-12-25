import React from "react";
import { motion } from "framer-motion";
import { RareFolderCard } from "../components/rareui/RareFolderCard";
import { pageVariants } from "../lib/motion";
import { usePageSeo } from "../lib/seo";
import { CATEGORIES } from "../registry/categories";
import { useCatalogStore } from "../stores/useCatalogStore";

export const CategoriesPage: React.FC = () => {
  const tools = useCatalogStore((s) => s.tools);
  const aiOperations = useCatalogStore((s) => s.aiOperations);

  usePageSeo({
    title: "All 12 Utility Categories | bop.",
    description:
      "Explore BOP's 12 organized utility categories across PDF, Image Studio, Developer Tools, Text, Calculators, QR, Design, Productivity, and AI Studio.",
    canonicalPath: "/categories",
  });

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-16"
    >
      <header className="pb-6 border-b border-black/[0.06] dark:border-white/[0.08]">
        <p className="text-[12px] font-mono uppercase tracking-[0.06em] text-[#FC4C01]">
          [12 INTERACTIVE FOLDERS · HOVER TO PEEK INSIDE]
        </p>
        <h1 className="mt-1.5 font-runde text-[38px] sm:text-[48px] font-bold leading-tight text-black dark:text-white">
          Categories
        </h1>
        <p className="mt-2 max-w-[60ch] text-[15px] text-neutral-600 dark:text-neutral-400">
          Every utility in BOP belongs to a tactile 3D folder. Hover to preview tools inside, or
          click to open the full collection.
        </p>
      </header>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {CATEGORIES.map((cat) => {
          const items =
            cat.slug === "ai-studio"
              ? aiOperations.map((o) => ({ name: o.name }))
              : tools.filter((t) => t.category === cat.slug);
          const href = cat.slug === "ai-studio" ? "/ai-studio" : `/categories/${cat.slug}`;

          return (
            <RareFolderCard
              key={cat.slug}
              to={href}
              name={cat.name}
              description={cat.description}
              iconName={cat.iconName}
              accent={cat.accent}
              count={items.length}
              previewItems={items.map((i) => i.name)}
              featured={cat.featured}
            />
          );
        })}
      </div>
    </motion.div>
  );
};
