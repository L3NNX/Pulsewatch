import type { Metadata } from 'next';
import './globals.css';
import QueryProvider from '@/components/providers/QueryProvider';

const siteUrl =
  process.env.NODE_ENV === 'production'
    ? 'https://pulsewatchv1.vercel.app'
    : 'http://localhost:3000';

export const metadata: Metadata = {
  title: 'PulseWatch | Know Before Your Users Do',
  description: 'Monitor websites and APIs, review incidents, and share uptime on a public status page.',
  keywords: ['uptime monitoring', 'status page', 'incident management', 'health checks'],
  authors: [{ name: 'PulseWatch' }],
  metadataBase: new URL(siteUrl),
  openGraph: {
    title: 'PulseWatch | Know Before Your Users Do',
    description: 'Monitor websites and APIs, review incidents, and share uptime on a public status page.',
    siteName: 'PulseWatch',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PulseWatch | Know Before Your Users Do',
    description: 'Monitor websites and APIs, review incidents, and share uptime on a public status page.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-[#171e19] font-satoshi antialiased selection:bg-[#ffe17c] selection:text-[#171e19]">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
