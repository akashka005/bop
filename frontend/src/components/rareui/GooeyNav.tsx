import React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { playClick } from "../../lib/sound";

export interface GooeyNavItem {
  label: string;
  href: string;
  badge?: number;
}

interface GooeyNavProps {
  items: GooeyNavItem[];
}

export const GooeyNav: React.FC<GooeyNavProps> = ({ items }) => {
  const location = useLocation();

  const isActive = (href: string) => {
    if (href === "/") return location.pathname === "/";
    return location.pathname === href || location.pathname.startsWith(`${href}/`);
  };

  return (
    <div className="rare-pill inline-flex items-center h-12 p-1.5 gap-0.5">
      {items.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            to={item.href}
            onClick={() => playClick()}
            className={`relative inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13.5px] font-medium transition-colors whitespace-nowrap ${active
              ? "text-white"
              : "text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white"
              }`}
          >
            {active && (
              <motion.span
                layoutId="rareGooeyNavPill"
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
                className="absolute inset-0 rounded-full bg-[#FC4C01] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28),0_4px_14px_-4px_rgba(252,76,1,0.7)]"
              />
            )}
            <span className="relative z-10">{item.label}</span>
            {typeof item.badge === "number" && item.badge > 0 && (
              <span
                className={`relative z-10 font-mono text-[10.5px] tabular-nums ${active ? "text-white/85" : "text-[#FC4C01]"
                  }`}
              >
                [{item.badge}]
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
};