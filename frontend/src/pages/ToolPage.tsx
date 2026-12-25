import React, { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ToolResolver } from "../components/tools/ToolResolver";
import { ToolWorkspaceShell } from "../components/workspace/ToolWorkspaceShell";
import { usePageSeo } from "../lib/seo";
import { CATEGORY_MAP } from "../registry/categories";
import { useCatalogStore } from "../stores/useCatalogStore";

export const ToolPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const toolMap = useCatalogStore((s) => s.toolMap);
  const hydrated = useCatalogStore((s) => s.hydrated);
  const tool = slug ? toolMap[slug] : undefined;

  const structuredData = useMemo(() => {
    if (!tool) return undefined;
    const cat = CATEGORY_MAP[tool.category];
    const origin = typeof window !== "undefined" ? window.location.origin : "https://bop.tools";
    return [
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: `${tool.name} — bop.`,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Web",
        description: tool.description,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
          {
            "@type": "ListItem",
            position: 2,
            name: cat.name,
            item: `${origin}/categories/${cat.slug}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: tool.name,
            item: `${origin}/tools/${tool.slug}`,
          },
        ],
      },
    ];
  }, [tool]);

  usePageSeo({
    title: tool ? tool.seo.title : "Utility Not Found | bop.",
    description: tool ? tool.seo.description : "Explore 30+ local utilities on bop.",
    canonicalPath: tool ? `/tools/${tool.slug}` : "/explore",
    structuredData,
  });

  if (!tool) {
    if (!hydrated) {
      return (
        <div className="max-w-[680px] mx-auto px-6 py-20 text-center text-[#777871]">
          Loading utility catalog from BOP backend...
        </div>
      );
    }
    return (
      <div className="max-w-[680px] mx-auto px-6 py-20 text-center">
        <h1 className="font-editorial text-[36px] text-[#242522]">Utility not found</h1>
        <p className="mt-2 text-[15px] text-[#777871]">
          We couldn&apos;t find a tool at this address. Browse all working utilities instead.
        </p>
        <Link
          to="/explore"
          className="mt-6 inline-flex items-center h-11 px-5 rounded-[12px] bg-[#242522] text-[#FAF9F6] text-[14px] font-medium"
        >
          Explore all tools
        </Link>
      </div>
    );
  }

  return (
    <ToolWorkspaceShell tool={tool}>
      <ToolResolver slug={tool.slug} />
    </ToolWorkspaceShell>
  );
};
