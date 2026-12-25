import React, { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Compass,
  Grid2x2,
  Heart,
  Home,
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { isSoundEnabled, playClick, setSoundEnabled } from "../../lib/sound";
import { getTheme, toggleTheme, type BopTheme } from "../../lib/theme";
import { useBopStore } from "../../stores/useBopStore";
import { useCatalogStore } from "../../stores/useCatalogStore";
import { GooeyNav } from "../rareui/GooeyNav";
import { RareFooter } from "../rareui/RareFooter";
import { RarePetalMark } from "../rareui/RarePetalMark";
import { RareScrollProgress } from "../rareui/RareScrollProgress";
import { CommandPalette } from "../search/CommandPalette";

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const setCommandPaletteOpen = useBopStore((s) => s.setCommandPaletteOpen);
  const favoritesCount = useBopStore((s) => s.favorites.length);
  const backendOnline = useCatalogStore((s) => s.backendOnline);
  const toolsCount = useCatalogStore((s) => s.tools.length);
  const aiCount = useCatalogStore((s) => s.aiOperations.length);

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [theme, setTheme] = useState<BopTheme>(() => getTheme());
  const location = useLocation();

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playClick();
  };

  const handleToggleTheme = () => {
    playClick();
    setTheme(toggleTheme());
  };

  const navItems = [
    { label: "Home", href: "/" },
    { label: "Explore", href: "/explore" },
    { label: "Categories", href: "/categories" },
    { label: "AI Studio", href: "/ai-studio" },
    { label: "Saved", href: "/favorites", badge: favoritesCount },
  ];

  const mobileBottomItems = [
    { to: "/", label: "Home", icon: Home },
    { to: "/explore", label: "Explore", icon: Compass },
    { to: "/categories", label: "Folders", icon: Grid2x2 },
    { to: "/ai-studio", label: "AI", icon: Sparkles },
    { to: "/favorites", label: "Saved", icon: Heart },
  ];

  const isNavActive = (to: string) => {
    if (to === "/") return location.pathname === "/";
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-black text-black dark:text-white transition-colors duration-200">
      <RareScrollProgress />
      <header className="sticky top-0 z-30 w-full px-4 sm:px-6 pt-4 pb-2 pointer-events-none">
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto mx-auto max-w-5xl flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open menu"
              className="md:hidden rare-pill h-12 w-12 inline-flex items-center justify-center text-black dark:text-white cursor-pointer"
            >
              <Menu size={19} />
            </button>
            <Link
              to="/"
              onClick={() => playClick()}
              className="rare-pill inline-flex items-center gap-2.5 h-12 px-4 hover:scale-[1.01] transition-transform"
            >
              <RarePetalMark size={20} />
              <span className="font-runde text-[18px] font-bold tracking-tight text-black dark:text-white">
                bop.
              </span>
              <span
                title={backendOnline ? "FastAPI backend connected" : "Local mode"}
                className={`hidden sm:inline-block h-1.5 w-1.5 rounded-full ${backendOnline ? "bg-emerald-500" : "bg-[#FC4C01]"
                  }`}
              />
            </Link>
          </div>
          <div className="hidden md:flex">
            <GooeyNav items={navItems} />
          </div>

          <div className="rare-pill inline-flex items-center h-12 px-2 gap-1">
            <button
              type="button"
              onClick={() => {
                playClick();
                setCommandPaletteOpen(true);
              }}
              aria-label="Search tools (Cmd+K)"
              className="inline-flex items-center gap-2 h-8 px-3 rounded-full text-[13px] font-medium text-neutral-600 dark:text-neutral-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-black dark:hover:text-white transition-colors cursor-pointer"
            >
              <Search size={14} />
              <span className="hidden sm:inline font-mono text-[11.5px] text-neutral-500 dark:text-neutral-400">
                ⌘K
              </span>
            </button>

            <span className="h-4 w-px bg-black/[0.08] dark:bg-white/[0.1]" aria-hidden="true" />

            <button
              type="button"
              onClick={handleToggleSound}
              title={soundOn ? "Mute UI sounds" : "Enable UI sounds"}
              aria-label={soundOn ? "Mute UI sounds" : "Enable UI sounds"}
              className="h-8 w-8 inline-flex items-center justify-center rounded-full text-neutral-600 dark:text-neutral-400 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-black dark:hover:text-white transition-colors cursor-pointer"
            >
              {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="h-8 w-8 inline-flex items-center justify-center rounded-full text-neutral-600 dark:text-neutral-400 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-[#FC4C01] transition-colors cursor-pointer"
            >
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </nav>
      </header>

      <main className="flex-1 w-full">{children}</main>

      <div className="pb-16 md:pb-0">
        <RareFooter />
      </div>
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="relative z-10 w-[280px] max-w-[82vw] h-full bg-white dark:bg-[#121212] border-r border-black/[0.08] dark:border-white/[0.08] flex flex-col p-4"
            >
              <div className="flex items-center justify-between pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <RarePetalMark size={20} />
                  <span className="font-runde text-[18px] font-bold">bop.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close menu"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="mt-4 space-y-1 flex-1">
                {navItems.map((item) => {
                  const active = isNavActive(item.href);
                  return (
                    <NavLink
                      key={item.href}
                      to={item.href}
                      onClick={() => setMobileDrawerOpen(false)}
                      className={`flex items-center justify-between h-11 px-4 rounded-2xl text-[14.5px] font-medium ${active
                        ? "bg-[#FC4C01] text-white"
                        : "text-neutral-600 dark:text-neutral-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]"
                        }`}
                    >
                      <span>{item.label}</span>
                      {typeof item.badge === "number" && item.badge > 0 && (
                        <span className="font-mono text-[12px]">[{item.badge}]</span>
                      )}
                    </NavLink>
                  );
                })}
                <NavLink
                  to="/recent"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center h-11 px-4 rounded-2xl text-[14.5px] font-medium text-neutral-600 dark:text-neutral-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]"
                >
                  Recently Used
                </NavLink>
                <NavLink
                  to="/about"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center h-11 px-4 rounded-2xl text-[14.5px] font-medium text-neutral-600 dark:text-neutral-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]"
                >
                  About &amp; Privacy
                </NavLink>
              </div>
              <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] font-mono text-[11.5px] text-neutral-500">
                {toolsCount + aiCount} working tools · {backendOnline ? "API Online" : "Local Mode"}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-20 h-[62px] bg-white/95 dark:bg-[#121212]/95 backdrop-blur-md border-t border-black/[0.06] dark:border-white/[0.08] px-2 flex items-center justify-around"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => playClick()}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] h-11 rounded-xl text-[11px] font-medium transition-colors ${active ? "text-[#FC4C01]" : "text-neutral-500 dark:text-neutral-400"
                }`}
            >
              <Icon size={18} strokeWidth={active ? 2.2 : 1.75} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <CommandPalette />
    </div>
  );
};