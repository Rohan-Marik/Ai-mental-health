import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';
import './globals.css';

export const metadata: Metadata = {
  title: 'MindWell — Privacy-First Mental Wellbeing Support (18+)',
  description:
    'Self-guided mental wellbeing check-ins, deterministic percentage balance, basic everyday remedies, breathing & yoga timers, and verified Indian helplines.',
  manifest: '/manifest.json',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
