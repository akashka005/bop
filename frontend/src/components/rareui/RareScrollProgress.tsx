import React from "react";
import { motion, useScroll, useSpring } from "framer-motion";

export const RareScrollProgress: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2.5px] origin-left z-50 pointer-events-none bg-[#FC4C01] shadow-[0_0_12px_rgba(252,76,1,0.8)]"
    />
  );
};