'use client';
import { motion } from 'motion/react';

/** The closing slide's full room: dots fill in a diagonal wave as it scrolls into view. */
export function FullRoom({ cols = 12, rows = 8 }: { cols?: number; rows?: number }) {
  return (
    <motion.div className="grid gap-[clamp(6px,1vw,10px)]" style={{ gridTemplateColumns: `repeat(${cols}, auto)` }}
      initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }} role="img" aria-label="A full room">
      {Array.from({ length: cols * rows }, (_, i) => (
        <motion.span key={i} className="block size-[clamp(12px,1.5vw,18px)] rounded-full border-[1.5px] border-[#111]"
          variants={{ off: { backgroundColor: 'rgba(17,17,17,0)', scale: 0.6 }, on: { backgroundColor: 'rgba(17,17,17,1)', scale: 1 } }}
          transition={{ duration: 0.4, delay: ((i % cols) + Math.floor(i / cols)) * 0.045 }} />
      ))}
    </motion.div>
  );
}
