import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Cpu,
  GraduationCap,
  Lock,
  Search,
  Server,
  Sparkles,
} from "lucide-react";
import { CategoryIcon } from "../components/brand/CategoryIcon";
import { FluidOrb } from "../components/rareui/FluidOrb";
import { RareFolderCard } from "../components/rareui/RareFolderCard";
import { RarePetalMark } from "../components/rareui/RarePetalMark";
import { ToolCard } from "../components/tools/ToolCard";
import { searchEngine, SUGGESTED_SEARCHES } from "../engines/search";
import { pageVariants, staggerContainer, staggerItem } from "../lib/motion";
import { usePageSeo } from "../lib/seo";
import { playClick } from "../lib/sound";
import { CATEGORIES, CATEGORY_MAP } from "../registry/categories";
import { useBopStore } from "../stores/useBopStore";
import { useCatalogStore } from "../stores/useCatalogStore";

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [heroQuery, setHeroQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const recentTools = useBopStore((s) => s.recentTools);
  const addSearchHistory = useBopStore((s) => s.addSearchHistory);
  const setCommandPaletteOpen = useBopStore((s) => s.setCommandPaletteOpen);

  const tools = useCatalogStore((s) => s.tools);
  const toolMap = useCatalogStore((s) => s.toolMap);
  const aiOperations = useCatalogStore((s) => s.aiOperations);
  const backendOnline = useCatalogStore((s) => s.backendOnline);

  const totalWorking = tools.length + aiOperations.length;

  usePageSeo({
    title: "bop. — The internet's little toolbox",
    description:
      "Free, open-source, privacy-first digital utility platform. Local browser tools, FastAPI server processors, and AI Studio workflows in one RareUI-crafted workbench.",
    canonicalPath: "/",
  });

  const liveHits = useMemo(() => {
    if (!heroQuery.trim()) return [];
    const q = heroQuery.trim().toLowerCase();
    const local = searchEngine.search(heroQuery, 6);
    if (local.length >= 4) return local;
    const extra = tools
      .filter(
        (t) =>
          !local.some((h) => h.slug === t.slug) &&
          (t.name.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            t.keywords.some((k) => k.toLowerCase().includes(q)))
      )
      .slice(0, 6 - local.length)
      .map((t) => ({
        kind: "tool" as const,
        id: t.id,
        slug: t.slug,
        title: t.name,
        description: t.description,
        route: `/tools/${t.slug}`,
        categoryName: CATEGORY_MAP[t.category].name,
        accent: CATEGORY_MAP[t.category].accent,
        iconName: t.iconName,
        processingLabel: t.processingMode === "local" ? "Runs locally" : "Server engine",
        score: 50,
        tool: t,
      }));
    return [...local, ...extra].slice(0, 6);
  }, [heroQuery, tools]);

  const popularTools = useMemo(() => tools.filter((t) => t.featured).slice(0, 8), [tools]);
  const resolvedRecent = useMemo(() => {
    return recentTools
      .filter((r) => r.kind === "tool" && toolMap[r.slug])
      .slice(0, 4)
      .map((r) => toolMap[r.slug]);
  }, [recentTools, toolMap]);

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playClick();
    if (!heroQuery.trim()) {
      navigate("/explore");
      return;
    }
    addSearchHistory(heroQuery.trim());
    if (liveHits.length > 0) {
      navigate(liveHits[0].route);
    } else {
      navigate(`/explore?q=${encodeURIComponent(heroQuery.trim())}`);
    }
  };

  const pdfTools = useMemo(() => tools.filter((t) => t.category === "pdf-documents"), [tools]);

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8 space-y-20"
    >
      <section className="relative rounded-[32px] bg-[#F5F5F7] dark:bg-[#121212] border-apple px-6 py-16 sm:px-12 sm:py-24 lg:py-28 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.045] dark:opacity-[0.055]"
        >
          <RarePetalMark size={520} color="#FC4C01" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white dark:bg-[#171717] border-apple text-[11.5px] font-mono uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-300">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${backendOnline ? "bg-emerald-500 animate-pulse" : "bg-[#FC4C01]"
                  }`}
              />
              OPEN-SOURCE TOOLBOX
            </span>
            <span className="h-3 w-px bg-black/10 dark:bg-white/15" />
            <span className="text-[#FC4C01] font-semibold">[{totalWorking} LIVE TOOLS]</span>
          </div>
          <h1
            className="mt-7 font-runde text-4xl sm:text-5xl md:text-6xl lg:text-[72px] font-bold leading-[1.01] tracking-[-0.03em] text-black dark:text-white"
            style={{ textWrap: "balance" }}
          >
            Tasteful Utilities,
            <br />
            Made to Stand Out.
          </h1>

          <p className="mt-5 text-[15.5px] sm:text-[17.5px] leading-[1.6] text-neutral-600 dark:text-neutral-400 max-w-[58ch] mx-auto">
            A free, privacy-first collection of local browser utilities, hardened FastAPI server
            processors, student tools, and AI Studio workflows — zero sign-ups, zero clutter.
          </p>
          <div className="relative mt-9 max-w-[660px] mx-auto">
            <form
              onSubmit={handleHeroSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
            >
              <div className="relative flex-1">
                <Search
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={heroQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder='bop search "gpa", "citation", "compress pdf"...'
                  aria-label="Search BOP utilities"
                  className="w-full h-12 pl-11 pr-14 rounded-2xl bg-white dark:bg-[#171717] border-apple font-mono text-[13.5px] text-black dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#FC4C01]/60"
                />
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setCommandPaletteOpen(true);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 font-mono text-[11px] text-neutral-500 dark:text-neutral-400 cursor-pointer"
                >
                  ⌘K
                </button>
              </div>

              <button
                type="submit"
                className="rare-orange-btn h-12 px-6 rounded-2xl text-[14px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                Quick Start
                <ArrowRight size={15} />
              </button>
            </form>

            {searchFocused && heroQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-[60px] z-30 rounded-[22px] bg-white dark:bg-[#171717] border-apple shadow-2xl p-2 text-left">
                {liveHits.length === 0 ? (
                  <div className="py-6 text-center text-[13.5px] text-neutral-500">
                    No exact match for “{heroQuery}”. Press Enter to browse Explore.
                  </div>
                ) : (
                  <ul className="space-y-0.5">
                    {liveHits.map((hit) => (
                      <li key={`${hit.kind}-${hit.id}`}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            addSearchHistory(heroQuery.trim());
                            navigate(hit.route);
                          }}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <CategoryIcon name={hit.iconName} accent={hit.accent} size="sm" />
                            <div className="min-w-0">
                              <p className="text-[14px] font-semibold text-black dark:text-white truncate">
                                {hit.title}
                              </p>
                              <p className="text-[12px] text-neutral-500 dark:text-neutral-400 truncate">
                                {hit.categoryName} · {hit.description}
                              </p>
                            </div>
                          </div>
                          <ArrowRight size={15} className="text-[#FC4C01] shrink-0" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {SUGGESTED_SEARCHES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  playClick();
                  const hits = searchEngine.search(s.query, 1);
                  addSearchHistory(s.query);
                  if (hits[0]) navigate(hits[0].route);
                }}
                className="px-3 py-1.5 rounded-full bg-white dark:bg-[#171717] border-apple text-[12px] text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white transition-colors cursor-pointer"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section aria-labelledby="bento-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#FC4C01]">
              [{totalWorking}+ rare and useful utilities]
            </p>
            <h2
              id="bento-heading"
              className="mt-1 font-runde text-[32px] sm:text-[42px] font-bold tracking-tight text-black dark:text-white"
            >
              Built like a precision instrument.
            </h2>
          </div>
          <Link
            to="/explore"
            onClick={() => playClick()}
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-neutral-600 dark:text-neutral-400 hover:text-[#FC4C01] transition-colors whitespace-nowrap"
          >
            View full catalog
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <RareFolderCard
            to="/categories/pdf-documents"
            name="PDF & Document Suite"
            description="Merge, split, compress, rotate, extract text, compile phone photos of handwritten notes to PDF, or lock documents with AES-256."
            iconName="FileText"
            accent="coral"
            count={pdfTools.length}
            previewItems={pdfTools.map((t) => t.name)}
            featured
            className="md:col-span-2 lg:row-span-2 min-h-[340px]"
          />
          <Link
            to="/ai-studio"
            onClick={() => playClick()}
            className="group relative rounded-[32px] bg-[#F5F5F7] dark:bg-[#121212] border-apple p-6 flex flex-col justify-between overflow-hidden hover:bg-[#EFEFF2] dark:hover:bg-[#171717] transition-colors min-h-[260px]"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-[#FC4C01]">
                [AI STUDIO · {aiOperations.length || 12}]
              </span>
              <ArrowUpRight
                size={18}
                className="text-neutral-400 group-hover:text-[#FC4C01] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </div>

            <div className="my-3 flex items-center justify-center">
              <FluidOrb size={132} color="#FC4C01" />
            </div>

            <div>
              <h3 className="font-runde text-[19px] font-bold text-black dark:text-white">
                WebGL Fluid AI Studio
              </h3>
              <p className="mt-1 text-[13px] text-neutral-600 dark:text-neutral-400">
                Study notes, quizzes, ELI5, summarizer &amp; code explainer.
              </p>
            </div>
          </Link>
          <Link
            to="/tools/citation-generator"
            onClick={() => playClick()}
            className="group relative rounded-[32px] bg-[#F5F5F7] dark:bg-[#121212] border-apple p-6 flex flex-col justify-between hover:bg-[#EFEFF2] dark:hover:bg-[#171717] transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] uppercase tracking-[0.06em] text-neutral-500">
                <GraduationCap size={14} className="text-[#FC4C01]" />
                STUDENT SUITE
              </span>
              <ArrowUpRight
                size={18}
                className="text-neutral-400 group-hover:text-[#FC4C01] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </div>
            <div className="my-4 space-y-2 font-mono text-[12px]">
              <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#1A1A1A] border-apple flex justify-between">
                <span className="text-neutral-500">APA / IEEE / BibTeX</span>
                <span className="text-[#FC4C01]">Ready</span>
              </div>
              <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#1A1A1A] border-apple flex justify-between">
                <span className="text-neutral-500">GPA &amp; Final Grade Needed</span>
                <span className="text-emerald-500">4.0 / 10.0</span>
              </div>
            </div>
            <div>
              <h3 className="font-runde text-[19px] font-bold text-black dark:text-white">
                Built for Uni Students
              </h3>
              <p className="mt-1 text-[13px] text-neutral-600 dark:text-neutral-400">
                Citations, GPA, Anki flashcards, readability &amp; study schedules.
              </p>
            </div>
          </Link>

          <div className="rounded-[32px] bg-[#F5F5F7] dark:bg-[#121212] border-apple p-6 flex flex-col justify-between">
            <div className="flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.06em] text-neutral-500">
              <Lock size={13} className="text-emerald-500" />
              PRIVACY ARCHITECTURE
            </div>
            <div className="my-5 space-y-2.5">
              <div className="flex items-center gap-2.5 text-[13.5px] text-neutral-700 dark:text-neutral-300">
                <Cpu size={15} className="text-emerald-500 shrink-0" />
                30 local tools run 100% in-browser
              </div>
              <div className="flex items-center gap-2.5 text-[13.5px] text-neutral-700 dark:text-neutral-300">
                <Server size={15} className="text-[#FC4C01] shrink-0" />
                49 FastAPI processors w/ auto-TTL purge
              </div>
            </div>
            <Link
              to="/about"
              className="text-[13px] font-semibold text-black dark:text-white hover:text-[#FC4C01] inline-flex items-center gap-1"
            >
              Read security guarantees <ArrowRight size={14} />
            </Link>
          </div>

          <Link
            to="/categories/developer-tools"
            onClick={() => playClick()}
            className="group rounded-[32px] bg-[#F5F5F7] dark:bg-[#121212] border-apple p-6 flex flex-col justify-between hover:bg-[#EFEFF2] dark:hover:bg-[#171717] transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-neutral-500">
                [DEV &amp; DATA]
              </span>
              <ArrowUpRight size={18} className="text-neutral-400 group-hover:text-[#FC4C01]" />
            </div>
            <div className="my-4 rounded-xl bg-white dark:bg-[#0D0D0D] border-apple p-3 font-mono text-[11.5px] text-neutral-600 dark:text-neutral-300">
              <span className="text-[#FC4C01]">$</span> csv-to-json · sql-format · jwt · regex · xml
            </div>
            <div>
              <h3 className="font-runde text-[19px] font-bold text-black dark:text-white">
                Developer Workbench
              </h3>
              <p className="mt-1 text-[13px] text-neutral-600 dark:text-neutral-400">
                JSON, SQL, CSV, XML, JWT, Base64, UUID &amp; Regex tools.
              </p>
            </div>
          </Link>
          <Link
            to="/explore"
            onClick={() => playClick()}
            className="group relative rounded-[32px] bg-[#FC4C01] hover:bg-[#E04300] p-7 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28),0_20px_50px_-18px_rgba(252,76,1,0.7)] flex flex-col justify-between overflow-hidden transition-colors min-h-[210px]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -bottom-10 opacity-20 group-hover:scale-110 transition-transform duration-500"
            >
              <RarePetalMark size={190} color="#FFFFFF" />
            </div>
            <div className="relative z-10 flex items-center justify-between">
              <span className="h-10 w-10 rounded-full bg-white/15 backdrop-blur-xs flex items-center justify-center">
                <ArrowUpRight
                  size={20}
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </span>
              <span className="font-mono text-[12px] text-white/85">[{totalWorking}]</span>
            </div>
            <div className="relative z-10 mt-8">
              <p className="font-runde text-[26px] font-bold leading-tight tracking-tight">
                View all {totalWorking} working tools
              </p>
              <p className="mt-1 text-[13.5px] text-white/85">
                Every utility tested end-to-end. Zero paywalls.
              </p>
            </div>
          </Link>
        </div>
      </section>

      {resolvedRecent.length > 0 && (
        <section>
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="font-runde text-[28px] font-bold text-black dark:text-white">
                Pick up where you left off
              </h2>
              <p className="text-[13.5px] text-neutral-500">Stored locally in this browser only.</p>
            </div>
            <Link
              to="/recent"
              className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#FC4C01] hover:underline"
            >
              <Clock size={14} />
              Full history
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {resolvedRecent.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} compact />
            ))}
          </div>
        </section>
      )}
      <section aria-labelledby="popular-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#FC4C01]">
              [ESSENTIALS]
            </p>
            <h2
              id="popular-heading"
              className="mt-1 font-runde text-[32px] font-bold text-black dark:text-white"
            >
              Everyday favorites
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-neutral-600 dark:text-neutral-400 hover:text-[#FC4C01]"
          >
            Explore all {tools.length} tools
            <ArrowRight size={15} />
          </Link>
        </div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {popularTools.map((tool) => (
            <motion.div key={tool.slug} variants={staggerItem}>
              <ToolCard tool={tool} />
            </motion.div>
          ))}
        </motion.div>
      </section>

      <section aria-labelledby="categories-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#FC4C01]">
              [12 COLLECTIONS]
            </p>
            <h2
              id="categories-heading"
              className="mt-1 font-runde text-[32px] font-bold text-black dark:text-white"
            >
              Hover any folder to peek inside.
            </h2>
          </div>
          <Link
            to="/categories"
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-neutral-600 dark:text-neutral-400 hover:text-[#FC4C01]"
          >
            All 12 categories
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((cat) => {
            const catTools =
              cat.slug === "ai-studio"
                ? aiOperations.map((o) => ({ slug: o.operation, name: o.name }))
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
                count={catTools.length}
                previewItems={catTools.map((t) => t.name)}
              />
            );
          })}
        </div>
      </section>
    </motion.div>
  );
};