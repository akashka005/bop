import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Clock,
  Compass,
  CornerDownLeft,
  FolderOpen,
  Grid2x2,
  Heart,
  Home,
  Search,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { searchEngine } from "../../engines/search";
import { playClick, playHoverTick } from "../../lib/sound";
import { CATEGORY_MAP } from "../../registry/categories";
import { useBopStore } from "../../stores/useBopStore";
import { useCatalogStore } from "../../stores/useCatalogStore";

interface CommandItem {
  id: string;
  title: string;
  categoryLabel: string;
  route: string;
  kind: "nav" | "tool" | "ai-tool" | "category";
  icon: "home" | "explore" | "categories" | "ai" | "saved" | "recent" | "tool";
}

const SPRING_GLIDE = {
  type: "spring" as const,
  stiffness: 520,
  damping: 36,
  mass: 0.65,
};

const MODAL_SPRING = {
  type: "spring" as const,
  stiffness: 440,
  damping: 34,
  mass: 0.75,
};

function renderRowIcon(kind: CommandItem["icon"], active: boolean) {
  const cls = active
    ? "text-[#FC4C01] transition-colors duration-150"
    : "text-neutral-500 dark:text-neutral-500 transition-colors duration-150";
  const props = { size: 17, strokeWidth: 1.75, className: `${cls} shrink-0` };
  switch (kind) {
    case "home":
      return <Home {...props} />;
    case "explore":
      return <Compass {...props} />;
    case "categories":
      return <Grid2x2 {...props} />;
    case "ai":
      return <Sparkles {...props} />;
    case "saved":
      return <Heart {...props} />;
    case "recent":
      return <Clock {...props} />;
    default:
      return <Wrench {...props} />;
  }
}

export const CommandPalette: React.FC = () => {
  const open = useBopStore((s) => s.commandPaletteOpen);
  const setOpen = useBopStore((s) => s.setCommandPaletteOpen);
  const searchHistory = useBopStore((s) => s.searchHistory);
  const addSearchHistory = useBopStore((s) => s.addSearchHistory);
  const clearSearchHistory = useBopStore((s) => s.clearSearchHistory);
  const tools = useCatalogStore((s) => s.tools);
  const aiOperations = useCatalogStore((s) => s.aiOperations);

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        playClick();
        setOpen(!useBopStore.getState().commandPaletteOpen);
      } else if (e.key === "Escape" && useBopStore.getState().commandPaletteOpen) {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setOpen]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      const id = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  const items: CommandItem[] = useMemo(() => {
    if (!query.trim()) {
      const quickNav: CommandItem[] = [
        { id: "nav-home", title: "Workspace Overview", categoryLabel: "Workspace", route: "/", kind: "nav", icon: "home" },
        { id: "nav-explore", title: "Explore All Utilities", categoryLabel: "Workspace", route: "/explore", kind: "nav", icon: "explore" },
        { id: "nav-categories", title: "Category Folders", categoryLabel: "Workspace", route: "/categories", kind: "nav", icon: "categories" },
        { id: "nav-ai", title: "BOP AI Studio", categoryLabel: "AI Studio", route: "/ai-studio", kind: "nav", icon: "ai" },
        { id: "nav-saved", title: "Saved Favorites", categoryLabel: "Personal", route: "/favorites", kind: "nav", icon: "saved" },
        { id: "nav-recent", title: "Recently Used", categoryLabel: "Personal", route: "/recent", kind: "nav", icon: "recent" },
      ];
      const topTools: CommandItem[] = tools
        .filter((t) => t.featured)
        .slice(0, 6)
        .map((t) => ({
          id: `tool-${t.slug}`,
          title: t.name,
          categoryLabel: CATEGORY_MAP[t.category]?.shortName || t.category,
          route: `/tools/${t.slug}`,
          kind: "tool",
          icon: "tool",
        }));
      return [...quickNav, ...topTools];
    }

    const q = query.trim().toLowerCase();
    const seen = new Set<string>();
    const out: CommandItem[] = [];

    for (const h of searchEngine.search(query, 8)) {
      if (seen.has(h.route)) continue;
      seen.add(h.route);
      out.push({
        id: `${h.kind}-${h.id}`,
        title: h.title,
        categoryLabel: h.categoryName,
        route: h.route,
        kind: h.kind,
        icon: h.kind === "ai-tool" ? "ai" : h.kind === "category" ? "categories" : "tool",
      });
    }

    for (const t of tools) {
      const route = `/tools/${t.slug}`;
      if (seen.has(route)) continue;
      if (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.toLowerCase().includes(q))
      ) {
        seen.add(route);
        out.push({
          id: `tool-${t.slug}`,
          title: t.name,
          categoryLabel: CATEGORY_MAP[t.category]?.shortName || t.category,
          route,
          kind: "tool",
          icon: "tool",
        });
      }
    }

    for (const op of aiOperations) {
      const route = `/ai-studio/${op.operation}`;
      if (seen.has(route)) continue;
      if (
        op.name.toLowerCase().includes(q) ||
        op.description.toLowerCase().includes(q) ||
        op.operation.includes(q)
      ) {
        seen.add(route);
        out.push({
          id: `ai-${op.operation}`,
          title: op.name,
          categoryLabel: "AI Studio",
          route,
          kind: "ai-tool",
          icon: "ai",
        });
      }
    }

    return out.slice(0, 14);
  }, [query, tools, aiOperations]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const el = listRef.current?.children[activeIndex] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeIndex]);

  const launch = (item: CommandItem) => {
    playClick();
    if (query.trim().length > 1) {
      addSearchHistory(query.trim());
    }
    setOpen(false);
    navigate(item.route);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (items.length) {
        playHoverTick();
        setActiveIndex((prev) => (prev + 1) % items.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (items.length) {
        playHoverTick();
        setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
      }
    } else if (e.key === "Enter" && items[activeIndex]) {
      e.preventDefault();
      launch(items[activeIndex]);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[11vh] sm:pt-[13vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/65 backdrop-blur-[6px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -10 }}
            transition={MODAL_SPRING}
            onKeyDown={handleKeyDown}
            className="relative z-10 w-full max-w-[650px] rounded-[26px] p-[5px] bg-white/90 dark:bg-[#0B0B0C]/95 border border-black/[0.08] dark:border-white/[0.1] shadow-[0_32px_90px_-16px_rgba(0,0,0,0.75)]"
          >
            <div className="rounded-[21px] bg-white dark:bg-[#111112] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden">
              <div className="flex items-center gap-3.5 px-5 h-[58px] border-b border-black/[0.06] dark:border-white/[0.07]">
                <Search size={18} strokeWidth={2} className="text-[#FC4C01] shrink-0" />
                <input
                  ref={inputRef}
                  id="bop-command-input"
                  name="bop-command-input"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Jump to workspace view, utility tool, or AI operation..."
                  className="w-full bg-transparent text-[15.5px] text-black dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus-visible:outline-none caret-[#FC4C01]"
                  aria-label="Jump to tool or workspace"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="p-1.5 rounded-lg text-neutral-500 hover:text-black dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center justify-center h-7 px-2.5 rounded-lg font-mono text-[11px] font-medium text-neutral-500 dark:text-neutral-400 bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.09] hover:text-black dark:hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  ESC
                </button>
              </div>
              {!query.trim() && searchHistory.length > 0 && (
                <div className="px-4 pt-3 pb-1 flex items-center gap-2 overflow-x-auto">
                  <span className="font-mono text-[11px] text-neutral-500 shrink-0">Recent:</span>
                  {searchHistory.slice(0, 4).map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        playClick();
                        setQuery(term);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/[0.04] dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.08] text-[11.5px] text-neutral-600 dark:text-neutral-300 hover:border-[#FC4C01]/50 hover:text-black dark:hover:text-white transition-colors cursor-pointer shrink-0"
                    >
                      <Clock size={11} className="text-neutral-500" />
                      {term}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={clearSearchHistory}
                    className="ml-auto font-mono text-[11px] text-neutral-500 hover:text-[#FC4C01] transition-colors cursor-pointer shrink-0"
                  >
                    Clear
                  </button>
                </div>
              )}
              <div className="max-h-[52vh] overflow-y-auto p-2.5">
                {items.length === 0 ? (
                  <div className="py-12 text-center px-6">
                    <FolderOpen size={24} className="mx-auto text-neutral-600 mb-2.5" />
                    <p className="text-[14.5px] font-medium text-black dark:text-neutral-200">
                      No matching utility for “{query}”
                    </p>
                    <p className="mt-1 text-[13px] text-neutral-500">
                      Try “gpa”, “citation”, “compress pdf”, “sql”, or “study notes”.
                    </p>
                  </div>
                ) : (
                  <ul ref={listRef} role="listbox" className="relative space-y-1">
                    {items.map((item, idx) => {
                      const active = idx === activeIndex;
                      return (
                        <li key={item.id} role="option" aria-selected={active} className="relative">
                          {active && (
                            <motion.div
                              layoutId="bopCommandActiveRow"
                              transition={SPRING_GLIDE}
                              className="pointer-events-none absolute inset-0 rounded-[14px] bg-[#FC4C01]/[0.14] dark:bg-[#FC4C01]/[0.17] border border-[#FC4C01]/55 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_0_26px_-8px_rgba(252,76,1,0.5)]"
                            />
                          )}
                          <button
                            type="button"
                            onMouseEnter={() => {
                              if (activeIndex !== idx) {
                                setActiveIndex(idx);
                                playHoverTick();
                              }
                            }}
                            onClick={() => launch(item)}
                            className="relative z-10 w-full h-[46px] px-4 rounded-[14px] flex items-center justify-between gap-3 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              {renderRowIcon(item.icon, active)}
                              <span
                                className={`text-[14.5px] truncate transition-colors duration-150 ${active
                                    ? "font-semibold text-black dark:text-white"
                                    : "font-medium text-neutral-700 dark:text-neutral-300"
                                  }`}
                              >
                                {item.title}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 font-mono text-[12.5px]">
                              <span
                                className={`transition-colors duration-150 ${active
                                    ? "text-[#FC4C01] font-medium"
                                    : "text-neutral-400 dark:text-neutral-500"
                                  }`}
                              >
                                {item.categoryLabel}
                              </span>
                              <motion.span
                                initial={false}
                                animate={{
                                  opacity: active ? 1 : 0,
                                  x: active ? 0 : -4,
                                }}
                                transition={{ duration: 0.14 }}
                                className="text-[#FC4C01] inline-flex items-center"
                              >
                                <CornerDownLeft size={13} strokeWidth={2.2} />
                              </motion.span>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              <div className="px-5 py-2.5 bg-black/[0.02] dark:bg-[#0D0D0E] border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-[11.5px] text-neutral-500">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <kbd className="px-1.5 py-0.5 font-mono text-[10.5px] rounded-md bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.08] text-neutral-600 dark:text-neutral-400">
                      ↑↓
                    </kbd>
                    Navigate
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <kbd className="inline-flex items-center px-1.5 py-0.5 font-mono text-[10.5px] rounded-md bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.08] text-neutral-600 dark:text-neutral-400">
                      <CornerDownLeft size={10} />
                    </kbd>
                    Open
                  </span>
                </div>
                <span className="font-mono">
                  {tools.length} utilities · {aiOperations.length} AI ops
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
