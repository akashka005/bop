import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Cpu,
  KeyRound,
  Lock,
  Server,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { RarePetalMark } from "../components/rareui/RarePetalMark";
import { RareSpotlightCard } from "../components/rareui/RareSpotlightCard";
import { pageVariants } from "../lib/motion";
import { usePageSeo } from "../lib/seo";
import { playClick } from "../lib/sound";
import { useBopStore } from "../stores/useBopStore";
import { useCatalogStore } from "../stores/useCatalogStore";

const PROMISES = [
  "No mandatory account or login wall for everyday utilities.",
  "No deceptive download buttons or workflow-interrupting ads.",
  "No hidden file uploads — processing location is always disclosed up front.",
  "Magic-byte file signature checks, ZIP bomb & XXE guards on every server job.",
  "HMAC-signed anonymous sessions prevent cross-user artifact access (zero IDOR).",
  "Temporary server files and job results purge automatically after expiration.",
];

export const AboutPage: React.FC = () => {
  const tools = useCatalogStore((s) => s.tools);
  const aiOperations = useCatalogStore((s) => s.aiOperations);
  const backendOnline = useCatalogStore((s) => s.backendOnline);
  const setCommandPaletteOpen = useBopStore((s) => s.setCommandPaletteOpen);

  const localCount = tools.filter((t) => t.processingMode === "local").length;
  const serverCount = tools.filter((t) => t.processingMode === "server").length;
  const totalWorking = tools.length + aiOperations.length;

  usePageSeo({
    title: "About & Privacy Architecture | bop.",
    description:
      "Learn how BOP keeps everyday digital utilities fast, open-source, transparent, and privacy-first.",
    canonicalPath: "/about",
  });

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-12"
    >
      <section className="relative rounded-[32px] bg-[#F5F5F7] dark:bg-[#121212] border-apple px-7 py-12 sm:px-12 sm:py-16 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 opacity-[0.05] dark:opacity-[0.06]"
        >
          <RarePetalMark size={360} color="#FC4C01" />
        </div>

        <div className="relative z-10 max-w-[740px]">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#171717] border-apple font-mono text-[11.5px] uppercase tracking-[0.06em] text-[#FC4C01]">
            <ShieldCheck size={13} />
            <span>[PRIVACY &amp; ARCHITECTURE]</span>
          </div>

          <h1 className="mt-5 font-runde text-[36px] sm:text-[52px] font-bold leading-[1.03] tracking-tight text-black dark:text-white">
            Private by architecture.
            <br />
            Built without bloat.
          </h1>

          <p className="mt-4 text-[15.5px] sm:text-[16.5px] leading-[1.68] text-neutral-600 dark:text-neutral-400 max-w-[62ch]">
            Every day, people visit dozens of ad-heavy converter sites just to merge a PDF, resize
            an image, format JSON, or calculate a GPA. BOP replaces all of that with one fast,
            open-source workbench that runs locally whenever possible and isolates every server job.
          </p>
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white dark:bg-[#171717] border-apple p-4">
              <div className="font-runde text-[26px] font-bold text-black dark:text-white tabular-nums">
                {totalWorking}
              </div>
              <div className="font-mono text-[11px] uppercase tracking-[0.04em] text-neutral-500">
                Working tools
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#171717] border-apple p-4">
              <div className="font-runde text-[26px] font-bold text-emerald-500 tabular-nums">
                {localCount}
              </div>
              <div className="font-mono text-[11px] uppercase tracking-[0.04em] text-neutral-500">
                On-device local
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#171717] border-apple p-4">
              <div className="font-runde text-[26px] font-bold text-[#FC4C01] tabular-nums">
                {serverCount + aiOperations.length}
              </div>
              <div className="font-mono text-[11px] uppercase tracking-[0.04em] text-neutral-500">
                Server &amp; AI ops
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#171717] border-apple p-4">
              <div className="font-runde text-[26px] font-bold text-black dark:text-white tabular-nums">
                {backendOnline ? "Live" : "Local"}
              </div>
              <div className="font-mono text-[11px] uppercase tracking-[0.04em] text-neutral-500">
                FastAPI status
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <RareSpotlightCard>
          <div className="p-6 sm:p-7 space-y-3">
            <div className="flex items-center justify-between">
              <span className="h-10 w-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center">
                <Cpu size={19} />
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-emerald-500">
                [MODE A · LOCAL]
              </span>
            </div>
            <h2 className="font-runde text-[20px] font-bold text-black dark:text-white">
              Local-first by default
            </h2>
            <p className="text-[14px] leading-relaxed text-neutral-600 dark:text-neutral-400">
              PDF assembly, image resizing &amp; cropping, JSON/JWT/Regex dev tools, QR decoding,
              and financial calculators execute directly inside your browser. Your files never touch
              the network.
            </p>
          </div>
        </RareSpotlightCard>

        <RareSpotlightCard>
          <div className="p-6 sm:p-7 space-y-3">
            <div className="flex items-center justify-between">
              <span className="h-10 w-10 rounded-2xl bg-[#FC4C01]/10 border border-[#FC4C01]/25 text-[#FC4C01] flex items-center justify-center">
                <Server size={19} />
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#FC4C01]">
                [MODE B · SERVER]
              </span>
            </div>
            <h2 className="font-runde text-[20px] font-bold text-black dark:text-white">
              Hardened FastAPI Engine
            </h2>
            <p className="text-[14px] leading-relaxed text-neutral-600 dark:text-neutral-400">
              Heavier document, image, archive, and student processors run through an allowlisted
              FastAPI job engine with magic-byte verification, isolated temp directories, signed
              download tokens, and automatic TTL cleanup.
            </p>
          </div>
        </RareSpotlightCard>

        <RareSpotlightCard>
          <div className="p-6 sm:p-7 space-y-3">
            <div className="flex items-center justify-between">
              <span className="h-10 w-10 rounded-2xl bg-[#FC4C01]/10 border border-[#FC4C01]/25 text-[#FC4C01] flex items-center justify-center">
                <Sparkles size={19} />
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#FC4C01]">
                [MODE C · AI STUDIO]
              </span>
            </div>
            <h2 className="font-runde text-[20px] font-bold text-black dark:text-white">
              Transparent AI Studio
            </h2>
            <p className="text-[14px] leading-relaxed text-neutral-600 dark:text-neutral-400">
              All {aiOperations.length || 12} AI operations route through server-side provider
              adapters with zero prompt logging, explicit daily quotas, and clear disclosure
              whenever external inference runs.
            </p>
          </div>
        </RareSpotlightCard>

        <RareSpotlightCard>
          <div className="p-6 sm:p-7 space-y-3">
            <div className="flex items-center justify-between">
              <span className="h-10 w-10 rounded-2xl bg-neutral-500/10 border border-neutral-500/20 text-black dark:text-white flex items-center justify-center">
                <KeyRound size={19} />
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-neutral-500">
                [ZERO ACCOUNTS]
              </span>
            </div>
            <h2 className="font-runde text-[20px] font-bold text-black dark:text-white">
              Anonymous Owner Isolation
            </h2>
            <p className="text-[14px] leading-relaxed text-neutral-600 dark:text-neutral-400">
              No sign-up required. BOP mints an HMAC-SHA256 signed anonymous session token so only
              your browser can poll or download your server jobs. Local storage keeps only
              favorites, recents, and UI preferences.
            </p>
          </div>
        </RareSpotlightCard>
      </section>

      <section className="rounded-[32px] bg-[#F5F5F7] dark:bg-[#121212] border-apple p-7 sm:p-9">
        <div className="flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.06em] text-[#FC4C01]">
          <Lock size={13} />
          <span>[NON-NEGOTIABLE GUARANTEES]</span>
        </div>
        <h2 className="mt-2 font-runde text-[26px] sm:text-[32px] font-bold text-black dark:text-white">
          What BOP will never compromise on.
        </h2>
        <ul className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {PROMISES.map((item) => (
            <li
              key={item}
              className="flex items-start gap-3 rounded-2xl bg-white dark:bg-[#171717] border-apple p-4 text-[13.5px] leading-relaxed text-neutral-700 dark:text-neutral-300"
            >
              <span className="mt-0.5 h-5 w-5 rounded-full bg-[#FC4C01]/15 text-[#FC4C01] flex items-center justify-center shrink-0">
                <Check size={12} strokeWidth={2.5} />
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="relative rounded-[32px] bg-[#FC4C01] p-8 sm:p-10 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28),0_20px_50px_-18px_rgba(252,76,1,0.65)] overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -bottom-12 opacity-20"
        >
          <RarePetalMark size={200} color="#FFFFFF" />
        </div>
        <div className="relative z-10">
          <h2 className="font-runde text-[28px] sm:text-[34px] font-bold leading-tight">
            Ready to get something done?
          </h2>
          <p className="mt-1.5 text-[14.5px] text-white/85">
            Jump into any of our {totalWorking} working tools or press{" "}
            <kbd className="px-1.5 py-0.5 font-mono text-[12px] bg-white/15 border border-white/25 rounded-md">
              ⌘K
            </kbd>{" "}
            anywhere.
          </p>
        </div>
        <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              playClick();
              setCommandPaletteOpen(true);
            }}
            className="h-11 px-4 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
          >
            Open ⌘K
          </button>
          <Link
            to="/explore"
            onClick={() => playClick()}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-2xl bg-black text-white hover:bg-neutral-900 text-[13.5px] font-semibold transition-colors whitespace-nowrap"
          >
            Explore tools
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </motion.div>
  );
};
