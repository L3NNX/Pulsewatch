import { cache } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { StatusReport } from '@/lib/api';
import LiveStatus from './LiveStatus';
import deployment from '../../../../vercel.json';

type Props = { params: Promise<{ slug: string }> };

const load = cache(async (slug: string): Promise<StatusReport | null> => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 64) notFound();
  const origin = process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.VERCEL ? new URL(deployment.rewrites[0].destination).origin : 'http://localhost:5000');
  const response = await fetch(`${origin.replace(/\/+$/, '')}/api/public/status/${slug}`, {
    cache: 'no-store', signal: AbortSignal.timeout(12000),
  }).catch(() => null);
  if (response?.status === 404) notFound();
  if (!response?.ok) return null;
  return response.json().catch(() => null);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const report = await load((await params).slug);
  if (!report) return { title: 'Status unavailable', robots: { index: false } };
  const title = report.title + ' | PulseWatch Status';
  const description = report.description || 'Service availability and recent incidents for ' + report.title;
  return { title, description, openGraph: { title, description }, twitter: { title, description } };
}

export default async function PublicStatusPage({ params }: Props) {
  const { slug } = await params;
  const report = await load(slug);
  return (
    <div className="min-h-screen bg-white font-satoshi text-[#171e19] selection:bg-[#ffe17c]">
      <header className="border-b border-black/10">
        <div className="max-w-4xl mx-auto px-6 h-20 flex justify-between items-center gap-4">
          <Link href="/" className="font-anton text-2xl uppercase">PulseWatch<span className="text-[#ffe17c]">.</span></Link>
          <span className="text-xs font-bold uppercase tracking-wider">Service status</span>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-10">
        <LiveStatus slug={slug} initial={report} />
      </main>
      <footer className="border-t border-black/10 py-8 text-center text-xs">
        Powered by <Link className="font-bold" href="/">PulseWatch</Link> · Refreshes every 30 seconds
      </footer>
    </div>
  );
}
