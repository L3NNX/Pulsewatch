'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { AbstractUIMockup } from '@/components/ui/AbstractUIMockup';
import { BrutalistTestimonials } from '@/components/ui/BrutalistTestimonials';
import { Marquee } from '@/components/ui/marquee';
import { useRouter } from 'next/navigation';

export default function LandingPage() {
  const [heroEmail, setHeroEmail] = useState('');
  const [ctaEmail, setCtaEmail] = useState('');
  const router = useRouter();

  function startSignup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get('email');
    try {
      sessionStorage.setItem('signupEmail', String(email).trim());
    } catch {
      // Registration still works when browser storage is disabled.
    }
    router.push('/register');
  }

  const tickerItems = [
    { service: 'Homepage', method: 'GET', path: '/' },
    { service: 'Sign in', method: 'GET', path: '/login' },
    { service: 'Product catalog', method: 'GET', path: '/products' },
    { service: 'Checkout', method: 'GET', path: '/checkout' },
    { service: 'API health', method: 'HEAD', path: '/health' },
  ];

  return (
    <div className="landing min-h-screen bg-white text-[#171e19] font-satoshi selection:bg-[#ffe17c] selection:text-[#171e19] overflow-x-hidden">
      {/* 1. FIXED NAVIGATION */}
      <Navbar />

      <main className="pt-20">
        {/* 2. HERO SECTION */}
        <section className="relative px-6 lg:px-8 pt-20 pb-24 bg-grid-pattern overflow-hidden">
          <div className="max-w-5xl mx-auto text-center space-y-8">
            {/* Badge with yellow dot indicator */}
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-[#171e19]/10 bg-white/80 backdrop-blur-xs shadow-xs">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ffe17c] animate-pulse" />
              <span className="font-satoshi text-xs font-bold uppercase tracking-widest text-[#171e19]">
                Website &amp; API monitoring
              </span>
            </div>

            {/* Headline: 'Anton' (text-6xl to 9xl) with a yellow highlight bar behind final word */}
            <h1 className="font-anton text-6xl sm:text-7xl md:text-8xl lg:text-9xl uppercase tracking-normal text-[#171e19] leading-[0.9]">
              KNOW BEFORE YOUR <span className="yellow-highlight">USERS DO.</span>
            </h1>

            {/* Subheadline: 'Satoshi' (text-lg, text-charcoal/70%, max-w-xl) */}
            <p className="font-satoshi text-lg sm:text-xl text-[#171e19]/70 max-w-xl mx-auto leading-relaxed">
              Find out when your site goes down, see which requests failed, and share updates on a public status page.
            </p>

            {/* Registration */}
            <div className="max-w-lg mx-auto pt-2">
              <form onSubmit={startSignup} className="flex flex-col sm:flex-row gap-3 items-stretch">
                <input
                  type="email" name="email" autoComplete="email" aria-label="Email address"
                  placeholder="you@company.com"
                  value={heroEmail}
                  onChange={(e) => setHeroEmail(e.target.value)}
                  required
                  className="min-w-0 flex-1 px-6 py-4 rounded-lg border border-[#171e19]/20 bg-white text-base font-satoshi text-[#171e19] placeholder:text-[#171e19]/40 focus:outline-none focus:border-[#171e19] shadow-xs"
                />
                <button
                  type="submit"
                  className="group inline-flex items-center justify-center gap-2 font-anton text-xl uppercase tracking-wider px-8 py-4 bg-[#ffe17c] text-[#171e19] rounded-lg border-2 border-[#171e19] hover:bg-[#ffd850] hover:scale-105 active:scale-95 transition-all duration-200 shadow-md cursor-pointer"
                >
                  Get started <ArrowRight aria-hidden size={19} className="transition-transform group-hover:translate-x-1" />
                </button>
              </form>
              <div className="mt-3 flex items-center justify-center gap-6 text-xs text-[#171e19]/60 font-medium">
                <span>✓ 10 monitors</span>
                <span>✓ 1-minute checks</span>
                <span>✓ No card needed</span>
              </div>
            </div>

            {/* Abstract UI Mockup */}
            <div className="pt-12">
              <AbstractUIMockup />
            </div>
          </div>
        </section>

        {/* 3. MARQUEE TELEMETRY TICKER */}
        <section className="border-y border-[#171e19]/10 bg-[#171e19] text-white py-3.5 overflow-hidden">
          <Marquee aria-label="Example endpoints" className="py-0 font-satoshi text-xs font-semibold" pauseOnHover={true} repeat={3}>
            {tickerItems.map((item, idx) => (
              <div key={idx} className="flex items-center gap-4 px-8 border-r border-white/10">
                <span className="h-2 w-2 rounded-full bg-[#ffe17c]" />
                <span className="font-anton text-sm tracking-wide text-white uppercase">{item.service}</span>
                <span className="text-[#ffe17c] font-mono">{item.method}</span>
                <span className="text-[#b7c6c2] font-mono">{item.path}</span>
              </div>
            ))}
          </Marquee>
        </section>

        {/* 4. PROBLEM-SOLUTION CONTRAST SECTION */}
        <section id="problem-solution" className="w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            {/* Left Half (Problem): bg-#charcoal, text-white, 'THE OLD WAY' in Anton with muted sage text and red X icons */}
            <div className="bg-[#171e19] text-white p-12 lg:p-20 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10">
              <div className="space-y-8 max-w-xl">
                <div className="inline-block px-3.5 py-1 rounded-full bg-red-500/20 text-red-400 font-anton text-xs uppercase tracking-widest">
                  Without monitoring
                </div>

                <h2 className="font-anton text-5xl sm:text-6xl lg:text-7xl text-white uppercase leading-[0.9]">
                  WHEN A SITE GOES DOWN<span className="text-red-500">.</span>
                </h2>

                <p className="font-satoshi text-base sm:text-lg text-[#b7c6c2] leading-relaxed">
                  A customer says checkout is broken. It works on your laptop. Was it a brief timeout, or has the payment service been down for ten minutes?
                </p>

                <div className="space-y-5 pt-4">
                  <div className="flex items-start gap-4">
                    <XCircle className="h-6 w-6 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-anton text-lg tracking-wide uppercase text-white">
                        A single request tells you little
                      </h4>
                      <p className="font-satoshi text-sm text-[#b7c6c2] mt-0.5">
                        One timeout could be a dropped connection. You need to know whether the next request failed too.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <XCircle className="h-6 w-6 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-anton text-lg tracking-wide uppercase text-white">
                        The timing is unclear
                      </h4>
                      <p className="font-satoshi text-sm text-[#b7c6c2] mt-0.5">
                        By the time you open the logs, the service is back. When did the problem start?
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <XCircle className="h-6 w-6 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-anton text-lg tracking-wide uppercase text-white">
                        Customers keep asking
                      </h4>
                      <p className="font-satoshi text-sm text-[#b7c6c2] mt-0.5">
                        Every support ticket brings the same question. Is checkout working again?
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Half (Solution): bg-#272727 with yellow accent border, 'THE FLUX WAY' in Anton with yellow check-circle icons and crisp white text */}
            <div className="bg-[#272727] text-white p-12 lg:p-20 flex flex-col justify-between border-t-4 lg:border-t-0 border-[#ffe17c]">
              <div className="space-y-8 max-w-xl">
                <div className="inline-block px-3.5 py-1 rounded-full bg-[#ffe17c]/20 text-[#ffe17c] font-anton text-xs uppercase tracking-widest border border-[#ffe17c]/30">
                  With PulseWatch
                </div>

                <h2 className="font-anton text-5xl sm:text-6xl lg:text-7xl text-white uppercase leading-[0.9]">
                  WHAT YOU CAN SEE<span className="text-[#ffe17c]">.</span>
                </h2>

                <p className="font-satoshi text-base sm:text-lg text-white/80 leading-relaxed">
                  Follow the same checkout endpoint from its first failed check through recovery. Your team gets the details and customers can follow the status.
                </p>

                <div className="space-y-5 pt-4">
                  <div className="flex items-start gap-4">
                    <CheckCircle2 className="h-6 w-6 text-[#ffe17c] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-anton text-lg tracking-wide uppercase text-[#ffe17c]">
                        Repeated failures
                      </h4>
                      <p className="font-satoshi text-sm text-white/80 mt-0.5">
                        Three failed checks in a row open an incident. Two successful checks close it.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <CheckCircle2 className="h-6 w-6 text-[#ffe17c] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-anton text-lg tracking-wide uppercase text-[#ffe17c]">
                        An incident timeline
                      </h4>
                      <p className="font-satoshi text-sm text-white/80 mt-0.5">
                        See when the incident opened, which error came back, and when the endpoint recovered.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <CheckCircle2 className="h-6 w-6 text-[#ffe17c] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-anton text-lg tracking-wide uppercase text-[#ffe17c]">
                        A page you can share
                      </h4>
                      <p className="font-satoshi text-sm text-white/80 mt-0.5">
                        Publish the services you choose. Customers see availability and incident times while endpoint URLs stay private.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. BENTO FEATURE GRID */}
        <section id="features" className="py-24 px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <div className="inline-block px-3.5 py-1 rounded-full border border-[#171e19]/10 bg-[#f8f9fa] font-anton text-xs uppercase tracking-widest text-[#171e19]">
              Monitor settings
            </div>
            <h2 className="font-anton text-5xl sm:text-6xl lg:text-7xl uppercase leading-[0.9] text-[#171e19]">
              WHAT COUNTS AS <span className="yellow-highlight">UP?</span>
            </h2>
            <p className="font-satoshi text-lg text-[#171e19]/70">
              Choose what counts as a successful response, then see how often your service meets it.
            </p>
          </div>

          {/* 3-column Grid with auto-rows (Feature 1 & 4 span 2 columns) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Feature 1 (Spans 2 columns) */}
            <div className="lg:col-span-2 rounded-2xl p-8 lg:p-10 bg-[#f8f9fa] border border-[#171e19]/10 brutalist-card flex flex-col justify-between min-h-[380px]">
              <div className="space-y-4">
                <span className="px-3 py-1 rounded-full bg-[#171e19] text-[#ffe17c] font-anton text-xs uppercase">
                  HTTP checks
                </span>
                <h3 className="font-anton text-3xl sm:text-4xl uppercase text-[#171e19]">
                  What should your API return?
                </h3>
                <p className="font-satoshi text-base text-[#171e19]/70 max-w-lg leading-relaxed">
                  Choose GET or HEAD, set a timeout, and define the HTTP status codes you expect. A redirect can be fine for your homepage and a failure for your API.
                </p>
              </div>

              {/* Abstract pulse blocks */}
              <div className="mt-6 pt-6 border-t border-[#171e19]/10 grid grid-cols-3 gap-4 font-satoshi text-xs">
                <div className="p-4 rounded-xl bg-white border border-[#171e19]/10">
                  <div className="text-[#171e19]/60 font-medium">GET /api</div>
                  <div className="font-anton text-2xl text-[#171e19] mt-1">12ms</div>
                  <div className="flex items-center gap-1.5 text-xs text-green-600 font-bold mt-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                    200 OK
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-white border border-[#171e19]/10">
                  <div className="text-[#171e19]/60 font-medium">GET /login</div>
                  <div className="font-anton text-2xl text-[#171e19] mt-1">18ms</div>
                  <div className="flex items-center gap-1.5 text-xs text-green-600 font-bold mt-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                    200 OK
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-white border border-[#171e19]/10">
                  <div className="text-[#171e19]/60 font-medium">HEAD /health</div>
                  <div className="font-anton text-2xl text-[#171e19] mt-1">45ms</div>
                  <div className="flex items-center gap-1.5 text-xs text-green-600 font-bold mt-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                    204 No Content
                  </div>
                </div>
              </div>
            </div>

            {/* Feature 2 (1 col - Dark Contrast) */}
            <div className="rounded-2xl p-8 lg:p-10 bg-[#171e19] text-white border border-white/10 brutalist-card flex flex-col justify-between min-h-[380px]">
              <div className="space-y-4">
                <span className="px-3 py-1 rounded-full bg-[#ffe17c] text-[#171e19] font-anton text-xs uppercase">
                  URL validation
                </span>
                <h3 className="font-anton text-3xl uppercase text-white">
                  Public endpoints only
                </h3>
                <p className="font-satoshi text-sm text-[#b7c6c2] leading-relaxed">
                  PulseWatch checks where a hostname resolves before sending a request. Local and private addresses are blocked.
                </p>
              </div>

              {/* Code snippet in bg-dark */}
              <div className="mt-6 p-4 rounded-xl bg-[#272727] border border-white/10 font-mono text-xs text-[#ffe17c] space-y-1.5">
                <div className="text-white/40">// Example target</div>
                127.0.0.1 &rarr; localhost
                <div className="text-red-400">Request blocked</div>
              </div>
            </div>

            {/* Feature 3 (1 col) */}
            <div className="rounded-2xl p-8 lg:p-10 bg-[#f8f9fa] border border-[#171e19]/10 brutalist-card flex flex-col justify-between min-h-[380px]">
              <div className="space-y-4">
                <span className="px-3 py-1 rounded-full bg-[#171e19] text-[#ffe17c] font-anton text-xs uppercase">
                  Status pages
                </span>
                <h3 className="font-anton text-3xl uppercase text-[#171e19]">
                  Choose what to share
                </h3>
                <p className="font-satoshi text-sm text-[#171e19]/70 leading-relaxed">
                  Put the API, login, and checkout on one public page. Keep internal service names and debugging details in your dashboard.
                </p>
              </div>

              {/* Avatar / Channel Stacks */}
              <div className="mt-6 p-4 rounded-xl bg-white border border-[#171e19]/10 flex items-center justify-between">
                <div className="flex -space-x-2">
                  <div className="h-9 w-9 rounded-full bg-[#5865F2] text-white flex items-center justify-center font-anton text-xs border-2 border-white">
                    API
                  </div>
                  <div className="h-9 w-9 rounded-full bg-[#4A154B] text-white flex items-center justify-center font-anton text-xs border-2 border-white">
                    ID
                  </div>
                  <div className="h-9 w-9 rounded-full bg-[#171e19] text-[#ffe17c] flex items-center justify-center font-anton text-xs border-2 border-white">
                    PAY
                  </div>
                </div>
                <Link href="/status/demo" className="font-anton text-xs text-[#171e19] uppercase hover:underline">
                  View the demo &rarr;
                </Link>
              </div>
            </div>

            {/* Feature 4 (Spans 2 columns) */}
            <div className="lg:col-span-2 rounded-2xl p-8 lg:p-10 bg-[#f8f9fa] border border-[#171e19]/10 brutalist-card flex flex-col justify-between min-h-[380px]">
              <div className="space-y-4">
                <span className="px-3 py-1 rounded-full bg-[#171e19] text-[#ffe17c] font-anton text-xs uppercase">
                  Incident history
                </span>
                <h3 className="font-anton text-3xl sm:text-4xl uppercase text-[#171e19]">
                  What happened at checkout?
                </h3>
                <p className="font-satoshi text-base text-[#171e19]/70 max-w-lg leading-relaxed">
                  Review the error, the failed checks, and the recovery time before you write a customer update.
                </p>
              </div>

              <div className="mt-6 p-5 rounded-xl bg-white border border-[#171e19]/10 space-y-2">
                <div className="flex items-center justify-between font-satoshi text-xs font-bold text-[#171e19]">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-[#ffe17c] fill-[#ffe17c]" />
                    Example incident
                  </span>
                  <span className="text-[#171e19]/50 font-mono">Resolved</span>
                </div>
                <p className="font-satoshi text-sm text-[#171e19]/80 leading-snug">
                  Checkout returned HTTP 504 three times in a row. The next two checks succeeded, and the incident closed at 14:12 UTC.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. HOW IT WORKS (1:2 RATIO LAYOUT) */}
        <section id="how-it-works" className="py-24 bg-[#171e19] text-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              {/* Left Column: Sticky 'Anton' title (text-7xl to 8xl) */}
              <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-4">
                <div className="inline-block px-3.5 py-1 rounded-full bg-[#ffe17c]/20 text-[#ffe17c] font-anton text-xs uppercase tracking-widest border border-[#ffe17c]/30">
                  From setup to recovery
                </div>
                <h2 className="font-anton text-6xl sm:text-7xl lg:text-8xl uppercase leading-[0.9] text-white">
                  HOW IT <span className="text-[#ffe17c]">WORKS.</span>
                </h2>
                <p className="font-satoshi text-base text-[#b7c6c2] leading-relaxed">
                  Follow a checkout endpoint through a typical outage.
                </p>
              </div>

              {/* Right Column: Vertical stack of three steps */}
              <div className="lg:col-span-8 space-y-6">
                {/* Step 1 */}
                <div className="group p-8 lg:p-10 rounded-2xl bg-[#272727] border border-white/10 brutalist-card hover:border-[#ffe17c]/60 transition-all">
                  <div className="flex items-start justify-between">
                    <span className="font-anton text-7xl sm:text-8xl leading-none text-[#ffe17c]/20 group-hover:text-[#ffe17c] transition-colors duration-300">
                      01
                    </span>
                    <span className="px-3 py-1 rounded-full bg-white/10 text-white font-satoshi text-xs font-bold uppercase">
                      Setup
                    </span>
                  </div>
                  <h3 className="font-anton text-3xl uppercase text-white mt-4 mb-2">
                    Add the checkout URL
                  </h3>
                  <p className="font-satoshi text-base text-[#b7c6c2] leading-relaxed">
                    Set a five-minute interval and choose the success codes your checkout endpoint normally returns.
                  </p>
                </div>

                {/* Step 2 */}
                <div className="group p-8 lg:p-10 rounded-2xl bg-[#272727] border border-white/10 brutalist-card hover:border-[#ffe17c]/60 transition-all">
                  <div className="flex items-start justify-between">
                    <span className="font-anton text-7xl sm:text-8xl leading-none text-[#ffe17c]/20 group-hover:text-[#ffe17c] transition-colors duration-300">
                      02
                    </span>
                    <span className="px-3 py-1 rounded-full bg-white/10 text-white font-satoshi text-xs font-bold uppercase">
                      Detection
                    </span>
                  </div>
                  <h3 className="font-anton text-3xl uppercase text-white mt-4 mb-2">
                    Spot a persistent failure
                  </h3>
                  <p className="font-satoshi text-base text-[#b7c6c2] leading-relaxed">
                    The first timeout appears in your check history. If the next two checks also fail, PulseWatch opens an incident.
                  </p>
                </div>

                {/* Step 3 */}
                <div className="group p-8 lg:p-10 rounded-2xl bg-[#272727] border border-white/10 brutalist-card hover:border-[#ffe17c]/60 transition-all">
                  <div className="flex items-start justify-between">
                    <span className="font-anton text-7xl sm:text-8xl leading-none text-[#ffe17c]/20 group-hover:text-[#ffe17c] transition-colors duration-300">
                      03
                    </span>
                    <span className="px-3 py-1 rounded-full bg-white/10 text-white font-satoshi text-xs font-bold uppercase">
                      Recovery
                    </span>
                  </div>
                  <h3 className="font-anton text-3xl uppercase text-white mt-4 mb-2">
                    Confirm checkout is back
                  </h3>
                  <p className="font-satoshi text-base text-[#b7c6c2] leading-relaxed">
                    After two successful checks, the incident closes. Anyone following your public page can see when service returned.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. MONITOR EXAMPLES */}
        <section id="examples" className="py-24 bg-white">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3 px-6">
            <div className="inline-block px-3.5 py-1 rounded-full border border-[#171e19]/10 bg-[#f8f9fa] font-anton text-xs uppercase tracking-widest text-[#171e19]">
              Examples
            </div>
            <h2 className="font-anton text-5xl sm:text-6xl lg:text-7xl uppercase leading-[0.9] text-[#171e19]">
              WHAT TO <span className="yellow-highlight">MONITOR.</span>
            </h2>
            <p className="font-satoshi text-lg text-[#171e19]/70">
              Start with a request that matters to someone using your product.
            </p>
          </div>

          <BrutalistTestimonials />
        </section>

        {/* 8. FINAL HIGH-IMPACT CTA SECTION (BG-#FFE17C) */}
        <section className="relative py-28 bg-[#ffe17c] text-[#171e19] overflow-hidden">
          {/* Background decorative elements: massive 'Anton' text overlays with 10% opacity */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-10 overflow-hidden">
            <span className="font-anton text-[18vw] leading-none text-[#171e19] whitespace-nowrap">
              PULSEWATCH
            </span>
          </div>

          <div className="relative max-w-5xl mx-auto px-6 lg:px-8 text-center space-y-8 z-10">
            <h2 className="font-anton text-6xl sm:text-7xl lg:text-8xl uppercase tracking-tight leading-[0.9] text-[#171e19]">
              WHICH URL WILL YOU CHECK FIRST?
            </h2>

            <p className="font-satoshi text-xl sm:text-2xl text-[#171e19]/80 max-w-2xl mx-auto font-medium leading-relaxed">
              Create a free account, add a public URL, and choose how often to check it.
            </p>

            {/* Centralized Form with input and button */}
            <div className="max-w-md mx-auto pt-4">
              <form onSubmit={startSignup} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="email" name="email" autoComplete="email" aria-label="Email address"
                  placeholder="you@company.com"
                  value={ctaEmail}
                  onChange={(e) => setCtaEmail(e.target.value)}
                  required
                  className="min-w-0 flex-1 px-6 py-4 rounded-full bg-white text-[#171e19] font-satoshi placeholder:text-[#171e19]/40 border-2 border-[#171e19] focus:outline-none shadow-md"
                />
                <button
                  type="submit"
                  className="group inline-flex items-center justify-center gap-2 font-anton text-lg uppercase tracking-wider px-8 py-4 bg-[#171e19] text-white rounded-full hover:bg-[#272727] hover:scale-105 active:scale-95 transition-transform duration-200 shadow-xl cursor-pointer"
                >
                  Get started <ArrowRight aria-hidden size={19} className="transition-transform group-hover:translate-x-1" />
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* 9. BRUTALIST FOOTER */}
      <footer className="bg-[#171e19] text-white py-16 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-white/10">
            <div className="space-y-4">
              <span className="font-anton text-3xl uppercase tracking-normal text-white">
                PULSEWATCH<span className="text-[#ffe17c]">.</span>
              </span>
              <p className="font-satoshi text-sm text-[#b7c6c2] leading-relaxed">
                Uptime monitoring, incident history, and public status pages for websites and APIs.
              </p>
            </div>

            <div>
              <h4 className="font-anton text-base uppercase text-[#ffe17c] mb-3">PLATFORM</h4>
              <ul className="space-y-2 text-sm text-[#b7c6c2] font-satoshi">
                <li><Link href="/dashboard" className="hover:text-white">Dashboard</Link></li>
                <li><Link href="/status/demo" className="hover:text-white">Public status demo</Link></li>
                <li><Link href="/login" className="hover:text-white">Log in</Link></li>
                <li><Link href="/register" className="hover:text-white">Create account</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-anton text-base uppercase text-[#ffe17c] mb-3">INFRASTRUCTURE</h4>
              <ul className="space-y-2 text-sm text-[#b7c6c2] font-satoshi">
                <li>Scheduler runs every minute</li>
                <li>Public URLs only</li>
                <li>PostgreSQL and Prisma</li>
                <li>30 days of uptime history</li>
              </ul>
            </div>

            <div>
              <h4 className="font-anton text-base uppercase text-[#ffe17c] mb-3">SELF-HOST</h4>
              <p className="font-satoshi text-xs text-[#b7c6c2] mb-3">
                Start the local services with Docker Compose.
              </p>
              <div className="p-3 rounded-lg bg-[#272727] font-mono text-xs text-[#ffe17c]">
                docker compose up -d
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#b7c6c2] font-satoshi gap-4">
            <div>&copy; 2026 PulseWatch</div>
            <div className="flex gap-6">
              <Link href="#features" className="hover:text-white">Features</Link>
              <Link href="#how-it-works" className="hover:text-white">How it works</Link>
              <Link href="/status/demo" className="hover:text-white">Demo</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
