import React from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

interface RareGlowOrbProps {
  active?: boolean;
  size?: "sm" | "md" | "lg";
  label?: string;
}

export const RareGlowOrb: React.FC<RareGlowOrbProps> = ({
  active = false,
  size = "lg",
  label,
}) => {
  const dim = size === "sm" ? 56 : size === "md" ? 110 : 180;

  return (
    <div className="relative inline-flex flex-col items-center justify-center select-none">
      <div
        className="relative flex items-center justify-center"
        style={{ width: dim, height: dim }}
      >
        <motion.div
          aria-hidden="true"
          animate={{
            scale: active ? [1, 1.22, 1.05, 1.18, 1] : [1, 1.09, 1],
            opacity: active ? [0.45, 0.78, 0.5] : [0.28, 0.44, 0.28],
          }}
          transition={{ duration: active ? 2.2 : 5.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 rounded-full blur-2xl"
          style={{
            background:
              "conic-gradient(from 0deg, #9672D9, #5579E8, #EB897B, #D77DAB, #9672D9)",
          }}
        />

        <motion.div
          aria-hidden="true"
          animate={{
            rotate: 360,
            borderRadius: active
              ? ["44% 56% 52% 48%", "56% 44% 46% 54%", "48% 52% 56% 44%", "44% 56% 52% 48%"]
              : ["48% 52% 50% 50%", "52% 48% 54% 46%", "48% 52% 50% 50%"],
          }}
          transition={{
            rotate: { duration: active ? 5 : 14, repeat: Infinity, ease: "linear" },
            borderRadius: { duration: active ? 2.5 : 6, repeat: Infinity, ease: "easeInOut" },
          }}
          className="relative w-[78%] h-[78%] shadow-[inset_0_2px_18px_rgba(255,255,255,0.65),0_16px_40px_-10px_rgba(116,78,192,0.45)]"
          style={{
            background:
              "radial-gradient(circle at 30% 25%, #FFFFFF 0%, #D9C6FA 22%, #9672D9 54%, #5579E8 82%, #3A2C70 100%)",
          }}
        >
          <div className="absolute top-[12%] left-[18%] w-[36%] h-[22%] rounded-full bg-white/55 blur-[4px] -rotate-24" />
        </motion.div>

        <motion.div
          animate={{ scale: active ? [1, 1.15, 1] : 1 }}
          transition={{ duration: 1.4, repeat: Infinity }}
          className="absolute inset-0 flex items-center justify-center text-white drop-shadow-[0_2px_8px_rgba(36,37,34,0.3)]"
        >
          <Sparkles size={size === "sm" ? 18 : size === "md" ? 26 : 34} strokeWidth={1.75} />
        </motion.div>
      </div>

      {label && (
        <span className="mt-3 px-3 py-1 rounded-full bg-[#FFFFFF]/90 border border-[#E6E3DA] font-mono text-[11px] text-[#575852] shadow-xs">
          {label}
        </span>
      )}
    </div>
  );
};