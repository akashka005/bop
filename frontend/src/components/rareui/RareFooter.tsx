import React from "react";
import { Link } from "react-router-dom";
import { RarePetalMark } from "./RarePetalMark";

export const RareFooter: React.FC = () => {
  return (
    <footer className="relative mt-24 overflow-hidden rounded-t-[36px] bg-[#F5F5F7] dark:bg-[#0A0A0A] border-t border-black/[0.06] dark:border-white/[0.08]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[900px] h-[340px] rounded-full blur-[110px] opacity-40 dark:opacity-55"
        style={{
          background:
            "radial-gradient(ellipse at center, #FC4C01 0%, rgba(252, 76, 1, 0.35) 45%, transparent 75%)",
        }}
      />

      <div className="relative z-10 max-w-[1220px] mx-auto px-6 sm:px-10 pt-14 pb-10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-12 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <RarePetalMark size={24} />
            <span className="font-runde text-[20px] font-bold tracking-tight text-black dark:text-white">
              bop.
            </span>
            <span className="text-neutral-400 dark:text-neutral-600">·</span>
            <span className="text-[13.5px] text-neutral-600 dark:text-neutral-400">
              The internet&apos;s little toolbox.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px] font-medium text-neutral-600 dark:text-neutral-400">
            <Link to="/explore" className="hover:text-black dark:hover:text-white transition-colors">
              Explore
            </Link>
            <Link to="/categories" className="hover:text-black dark:hover:text-white transition-colors">
              Categories
            </Link>
            <Link to="/ai-studio" className="hover:text-black dark:hover:text-white transition-colors">
              AI Studio
            </Link>
            <Link to="/favorites" className="hover:text-black dark:hover:text-white transition-colors">
              Favorites
            </Link>
            <Link to="/about" className="hover:text-black dark:hover:text-white transition-colors">
              Privacy &amp; About
            </Link>
          </div>
        </div>

        <div className="py-12 sm:py-16 text-center select-none">
          <p className="font-runde text-[42px] sm:text-[72px] lg:text-[98px] leading-[0.95] font-bold tracking-[-0.04em] bg-gradient-to-b from-black via-black/85 to-black/35 dark:from-white dark:via-white/90 dark:to-white/30 bg-clip-text text-transparent">
            The Internet&apos;s Toolbox.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 text-[12px] font-mono text-neutral-500 dark:text-neutral-500">
          <span>Privacy-first · Open-source · Local + FastAPI Engine</span>
          <span>
            UI crafted with{" "}
            <a
              href="https://www.rareui.com"
              target="_blank"
              rel="noreferrer"
              className="text-[#FC4C01] hover:underline"
            >
              Rare UI
            </a>{" "}
            patterns
          </span>
        </div>
      </div>
    </footer>
  );
};