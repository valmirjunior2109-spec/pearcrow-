"use client";

import { motion, MotionConfig, type Variants } from "motion/react";
import type { ReactNode } from "react";

/**
 * As linhas do terminal do hero aparecem uma a uma, como num terminal de verdade: o comando, a verificação,
 * o agente editando, a falha, o conserto. Roda uma vez quando o terminal entra na tela (Motion).
 * Com "reduzir movimento" (MotionConfig reducedMotion="user"), as linhas já aparecem paradas.
 * Sem JavaScript, o texto continua no HTML (só a animação some).
 */

const LIST: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.32, delayChildren: 0.25 } },
};

const LINE: Variants = {
  hidden: { opacity: 0, y: 6 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.28, ease: "easeOut" } },
};

export function TerminalPlayback({ lines, className }: { lines: { key: string | number; className?: string; content: ReactNode }[]; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div className={className} variants={LIST} initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.4 }}>
        {lines.map((line) => (
          <motion.p key={line.key} variants={LINE} className={line.className}>
            {line.content}
          </motion.p>
        ))}
      </motion.div>
    </MotionConfig>
  );
}
