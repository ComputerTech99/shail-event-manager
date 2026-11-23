'use client';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import Link from 'next/link';
import { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cx } from '@/lib/cx';
import { ButtonLink, ThemeToggle } from '../ui';

/** Fixed header: transparent over the hero, solid with a hairline once you scroll. */
export function SiteHeader() {
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => setSolid(y > 24));
  return (
    <motion.header initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, delay: 0.2 }}
      className={cx('fixed inset-x-0 top-0 z-40 transition-colors duration-300', solid ? 'bg-paper/90 backdrop-blur rule-b' : 'bg-transparent')}>
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
        <Link href="/" className="text-[22px] font-medium tracking-[-0.02em]">{BRAND.wordmark}</Link>
        <nav className="flex items-center gap-5 text-[14px]">
          <Link href="/#how" className="hidden text-muted hover:text-ink md:inline">How it works</Link>
          <Link href="/#pricing" className="hidden text-muted hover:text-ink md:inline">Pricing</Link>
          <Link href="/demo" className="hidden text-muted hover:text-ink sm:inline">Hear {BRAND.agentName}</Link>
          <ThemeToggle className="hidden md:inline" />
          <ButtonLink href="/login" tone="outline" className="hidden sm:inline-flex">Sign in</ButtonLink>
          <ButtonLink href="/demo">Get a call</ButtonLink>
        </nav>
      </div>
    </motion.header>
  );
}
