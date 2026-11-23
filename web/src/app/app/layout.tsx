import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = { title: 'Dashboard' };

// Client-rendered data area (mock now, server-polled later): opt out of instant-navigation prerender checks.
export const instant = false;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="mono p-6 text-[13px] text-muted">Loading the dashboard…</p>}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
