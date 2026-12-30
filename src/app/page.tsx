'use client';

import Image from 'next/image';
import Link from 'next/link';
import React, { useState } from 'react';
import { ArrowRight, Download, Menu, Plus, ShieldCheck, Xmark } from 'iconoir-react';
import { useAdminAuth } from '@/components/AdminAuthProvider';
import { FudBikeMark } from '@/components/AdminShell';

type ShowcaseKey = 'student' | 'biker' | 'gate';

interface ShowcaseItem {
  key: ShowcaseKey;
  index: string;
  label: string;
  audience: string;
  title: string;
  summary: string;
  apkHref: string;
  apkFileName: string;
  apkSize: string;
  highlights: string[];
  screenTitle: string;
  screenSubtitle: string;
  screenRows: Array<{ label: string; value: string; accent?: boolean }>;
}

const SHOWCASE_APPS: ShowcaseItem[] = [
  {
    key: 'student',
    index: '01',
    label: 'Student App',
    audience: 'For Students & Campus Staff',
    title: 'Book verified rides with fixed fares.',
    summary:
      'Pick any FUD campus landmark or off-campus lodge, compare motorcycle and tricycle fixed fares, choose from the 5 closest verified riders, and confirm pickup with a 4-digit Trip PIN.',
    apkHref: '/downloads/fud-bike-student.apk',
    apkFileName: 'FUD-Bike-Student-v1.0.0.apk',
    apkSize: '20 MB',
    highlights: [
      'Upfront fixed zone-to-zone fares',
      'Live Map ETA & route tracking',
      'PalmPay virtual account wallet',
      'One-tap SOS to FUD Security',
    ],
    screenTitle: 'Request a Campus Ride',
    screenSubtitle: 'FUD Gate 2 → Yalwawa Lodge',
    screenRows: [
      { label: 'Vehicle', value: 'Motorcycle · 4 min ETA' },
      { label: 'Fixed Fare', value: '₦200', accent: true },
      { label: 'Trip PIN', value: '4829' },
      { label: 'Payment', value: 'Campus Wallet' },
    ],
  },
  {
    key: 'biker',
    index: '02',
    label: 'Biker App',
    audience: 'For FUD-Verified Riders',
    title: 'Stay online, earn daily, keep full control.',
    summary:
      'Receive instant ride requests across campus and off-campus zones, pause for prayer or breaks anytime, verify passenger Trip PINs, and track 7-day net earnings in real time.',
    apkHref: '/downloads/fud-bike-biker.apk',
    apkFileName: 'FUD-Bike-Biker-v1.0.0.apk',
    apkSize: '20 MB',
    highlights: [
      'Instant ride dispatch with ringtone',
      'Break, Prayer & End-of-Day modes',
      'Automatic PalmPay Fee Wallet top-up',
      'Shareable trip & ledger receipts',
    ],
    screenTitle: 'Online · Dispatch Ready',
    screenSubtitle: 'Verified Motorcycle · FUD-104',
    screenRows: [
      { label: 'Today Net Earnings', value: '₦4,850', accent: true },
      { label: 'Completed Trips', value: '14 rides' },
      { label: 'Fee Wallet', value: '₦1,200' },
      { label: 'Rider Rating', value: '4.9 ★' },
    ],
  },
  {
    key: 'gate',
    index: '03',
    label: 'Gate Security',
    audience: 'Authorized FUD Security Officers',
    title: 'Scan QR passes and log every gate entry.',
    summary:
      'Lightweight invite-only scanner for FUD Gate Security officers to verify rider identity, plate number, and clearance status, link QR stickers on-site, and log campus entries and exits.',
    apkHref: '/downloads/fud-bike-gate.apk',
    apkFileName: 'FUD-Gate-Security-v1.0.0.apk',
    apkSize: '25 MB',
    highlights: [
      'Instant Gate Pass QR camera scan',
      'On-site QR sticker linking to bikers',
      'Real-time Entry / Exit audit trail',
      'Invite-only OTP & PIN officer login',
    ],
    screenTitle: 'FUD Main Gate · Verified',
    screenSubtitle: 'QR Tag FUD-QR-0042',
    screenRows: [
      { label: 'Clearance', value: 'APPROVED', accent: true },
      { label: 'Plate Number', value: 'JGW-412-QA' },
      { label: 'Vehicle Type', value: 'Motorcycle' },
      { label: 'Next Action', value: 'Log Campus ENTRY' },
    ],
  },
];

const HOW_IT_WORKS = [
  {
    index: '01',
    title: 'Fixed Zone-to-Zone Fares',
    body: 'Motorcycle and tricycle fares between every FUD campus zone and surrounding off-campus student area are displayed before you book — zero haggling, zero surge surprises.',
    tag: 'Transparent Pricing',
  },
  {
    index: '02',
    title: 'Security-Verified Campus Fleet',
    body: 'Every rider completes FUD Security Division verification with valid ID, vehicle papers, and an official scannable Gate Pass QR sticker before going online.',
    tag: 'FUD Security Cleared',
  },
  {
    index: '03',
    title: '4-Digit Trip PIN & Live Route',
    body: 'Track your rider approaching in real time with live Map ETA. Trips only start after your rider enters your unique 4-digit Trip PIN at pickup.',
    tag: 'Verified Pickup',
  },
  {
    index: '04',
    title: 'Instant PalmPay Wallet or Cash',
    body: 'Fund your Campus Wallet anytime by transferring from any Nigerian bank to your dedicated PalmPay virtual account, or pay exact cash at drop-off.',
    tag: 'Flexible Settlement',
  },
];

const SAFETY_COMMITMENTS = [
  {
    title: 'Official Gate Pass QR Stickers',
    body: 'Every verified bike carries a tamper-evident FUD QR pass scanned at campus gates to log entry and exit.',
  },
  {
    title: 'One-Tap Emergency SOS',
    body: 'Trigger an immediate alert to FUD Security Division with live GPS coordinates during any active trip.',
  },
  {
    title: 'Two-Way Ratings & Reports',
    body: 'Both passengers and riders rate completed trips and flag misconduct directly to campus security.',
  },
  {
    title: 'Campus & Off-Campus Coverage',
    body: 'Seamless movement linking faculties, hostels, gates, and off-campus student residences across Dutse.',
  },
];

const FAQ_ITEMS = [
  {
    question: 'How are ride fares calculated on FUD Bike?',
    answer:
      'All fares use fixed zone-to-zone pricing approved for Federal University Dutse campus and off-campus student areas. You see the exact Motorcycle or Tricycle fare before confirming your ride.',
  },
  {
    question: 'How do I fund my Campus Wallet or Biker Fee Wallet?',
    answer:
      'Open the Wallet tab and generate your dedicated PalmPay virtual account number. Any transfer from a Nigerian bank app credits your wallet automatically within seconds.',
  },
  {
    question: 'How does FUD Bike verify riders for student safety?',
    answer:
      'Riders submit identity documents, vehicle plate details, and security clearance for manual approval by FUD Security Division, and are issued an official Gate Pass QR sticker.',
  },
  {
    question: 'Can I use FUD Bike for off-campus student lodges?',
    answer:
      'Yes. Verified FUD Bike riders operate across both in-campus academic/hostel zones and mapped off-campus student residential areas around Dutse.',
  },
  {
    question: 'Who can sign in to the Gate Security app?',
    answer:
      'The Gate Security app is strictly invite-only. Officer emails must be authorized by FUD Super Admin or Security Division before they can sign in with OTP and set a Login PIN.',
  },
];

export default function PublicLandingPage() {
  const { user } = useAdminAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeShowcase, setActiveShowcase] = useState<ShowcaseKey>('student');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const currentIndex = SHOWCASE_APPS.findIndex((item) => item.key === activeShowcase);
  const activeApp = SHOWCASE_APPS[currentIndex] ?? SHOWCASE_APPS[0];

  return (
    <div id="top" className="min-h-screen bg-background text-on-background selection:bg-accent selection:text-on-accent">
      {/* Sticky Swiss 3-Column Navbar */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-outline-variant">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-10 h-16 grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-4">
          <Link href="#top" className="inline-flex items-center gap-2.5 w-fit focus:outline-none">
            <div className="w-8 h-8 rounded-sm bg-primary-dark overflow-hidden flex items-center justify-center shrink-0">
              <FudBikeMark />
            </div>
            <div className="leading-tight">
              <span className="block font-headline text-sm font-bold tracking-tight text-on-background">
                FUD BIKE
              </span>
              <span className="block text-[11px] font-medium text-on-surface-variant">
                Federal University Dutse
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-xs font-semibold uppercase tracking-[0.06em] text-on-surface-variant"
          >
            <a href="#apps" className="hover:text-primary transition-colors">
              Apps
            </a>
            <a href="#how-it-works" className="hover:text-primary transition-colors">
              How It Works
            </a>
            <a href="#safety" className="hover:text-primary transition-colors">
              Safety
            </a>
            <a href="#faq" className="hover:text-primary transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center justify-end gap-2.5">
            <Link
              href={user ? '/dashboard' : '/login'}
              className="hidden sm:inline-flex items-center h-9 px-3.5 text-xs font-semibold text-on-surface border border-outline-variant rounded-md hover:border-primary hover:text-primary transition-colors"
            >
              {user ? 'Open Console' : 'Staff Portal'}
            </Link>
            <a
              href="#get-started"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold bg-primary text-on-primary rounded-md hover:bg-primary-dark transition-colors"
            >
              Download APK
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-2 rounded-md border border-outline-variant text-on-surface hover:border-primary"
            >
              <Menu width={18} height={18} strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 bg-primary-dark text-on-primary-dark flex flex-col justify-between p-6 md:hidden"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm bg-accent overflow-hidden flex items-center justify-center">
                <FudBikeMark />
              </div>
              <span className="font-headline text-sm font-bold tracking-tight">FUD BIKE</span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="p-2 rounded-md border border-white/20 text-white"
            >
              <Xmark width={18} height={18} strokeWidth={2} />
            </button>
          </div>

          <nav className="flex flex-col gap-5 text-2xl font-headline font-bold">
            <a href="#apps" onClick={() => setMobileMenuOpen(false)} className="hover:text-accent">
              Apps
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="hover:text-accent"
            >
              How It Works
            </a>
            <a href="#safety" onClick={() => setMobileMenuOpen(false)} className="hover:text-accent">
              Safety
            </a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="hover:text-accent">
              FAQ
            </a>
            <a
              href="#get-started"
              onClick={() => setMobileMenuOpen(false)}
              className="text-accent"
            >
              Download APKs
            </a>
          </nav>

          <div className="border-t border-white/15 pt-4 flex items-center justify-between text-xs">
            <Link
              href={user ? '/dashboard' : '/login'}
              onClick={() => setMobileMenuOpen(false)}
              className="font-semibold text-primary-container hover:text-white"
            >
              {user ? 'Open Staff Console →' : 'Staff Portal →'}
            </Link>
            <span className="text-white/60">Dutse, Jigawa State</span>
          </div>
        </div>
      )}

      <main>
        {/* 1. Swiss Editorial Hero (1/3 Eyebrow + 2/3 Tight-Tracked Display Headline) */}
        <section className="border-b border-outline-variant">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-10 pt-10 sm:pt-14 pb-12 sm:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-8 gap-y-4 items-start">
              <div className="lg:pt-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
                  Campus Mobility · Dutse
                </p>
                <p className="text-xs text-on-surface-variant mt-2 max-w-[28ch] leading-relaxed">
                  Verified motorcycles &amp; tricycles connecting Federal University Dutse and
                  off-campus student residences.
                </p>
              </div>

              <div className="lg:col-span-2">
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[64px] font-extrabold uppercase tracking-[-0.025em] leading-[0.95] text-on-background">
                  Move around FUD
                  <span className="block text-primary">without waiting.</span>
                </h1>
              </div>
            </div>

            {/* Editorial Visual Stage + Direct Action Bar */}
            <div className="mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-4 bg-primary-dark text-on-primary-dark rounded-md p-6 sm:p-7 flex flex-col justify-between gap-6 border border-primary-dark">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-accent">
                    <ShieldCheck width={15} height={15} strokeWidth={2.2} />
                    FUD Security Verified
                  </div>
                  <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-[36ch]">
                    Fixed zone-to-zone fares, 4-digit Trip PIN verification, live map tracking, and
                    instant PalmPay wallet funding — built for everyday campus life.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  <a
                    href="/downloads/fud-bike-student.apk"
                    download="FUD-Bike-Student-v1.0.0.apk"
                    className="h-11 px-4 rounded-md bg-accent text-on-accent text-xs font-bold inline-flex items-center justify-between hover:brightness-95 transition-all"
                  >
                    <span>Download Student App (APK)</span>
                    <Download width={16} height={16} strokeWidth={2.2} />
                  </a>
                  <a
                    href="/downloads/fud-bike-biker.apk"
                    download="FUD-Bike-Biker-v1.0.0.apk"
                    className="h-11 px-4 rounded-md bg-white/10 border border-white/25 text-white text-xs font-semibold inline-flex items-center justify-between hover:bg-white/15 transition-colors"
                  >
                    <span>Download Biker App (APK)</span>
                    <ArrowRight width={15} height={15} strokeWidth={2} />
                  </a>
                </div>
              </div>

              <div className="lg:col-span-8 relative min-h-[280px] sm:min-h-[380px] lg:min-h-[420px] rounded-md overflow-hidden border border-outline-variant bg-primary-dark">
                <Image
                  src="/images/hero-campus-ride.jpg"
                  alt="Verified FUD Bike rider carrying a university student along a campus avenue"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#081A11]/85 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-xs text-white/90">
                  <span className="font-semibold">
                    In-Campus &amp; Off-Campus Dutse · Motorcycles &amp; Tricycles
                  </span>
                  <span className="font-mono text-[11px] text-accent">v1.0.0 · Android</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Interactive Phone Showcase + Precision Ruler Scrubber */}
        <section id="apps" className="border-b border-outline-variant bg-surface">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-10 py-14 sm:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-8 gap-y-4 items-start mb-10 sm:mb-12">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary lg:pt-2">
                Mobile Ecosystem
              </p>
              <div className="lg:col-span-2">
                <h2 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-extrabold uppercase tracking-[-0.02em] leading-[0.98] text-on-background">
                  Three apps. One verified campus network.
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left: Realistic Phone Preview Frame */}
              <div className="lg:col-span-5 flex flex-col items-center">
                <div className="w-full max-w-[320px] rounded-[28px] bg-[#10201A] p-3 border-2 border-primary-dark">
                  <div className="rounded-[20px] bg-background text-on-background overflow-hidden border border-outline-variant">
                    {/* Top Phone Status / Brand Strip */}
                    <div className="bg-primary-dark text-white px-4 py-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-xs overflow-hidden bg-accent">
                          <FudBikeMark />
                        </div>
                        <span className="text-xs font-bold tracking-tight">
                          FUD BIKE · {activeApp.label}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-accent">{activeApp.index}</span>
                    </div>

                    {/* Structured App Screen Preview */}
                    <div className="p-4 space-y-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                          {activeApp.audience}
                        </p>
                        <p className="font-headline text-base font-bold text-on-background mt-0.5">
                          {activeApp.screenTitle}
                        </p>
                        <p className="text-xs text-on-surface-variant">{activeApp.screenSubtitle}</p>
                      </div>

                      <div className="divide-y divide-outline-variant border border-outline-variant rounded-md bg-surface">
                        {activeApp.screenRows.map((row) => (
                          <div
                            key={row.label}
                            className="px-3 py-2.5 flex items-center justify-between text-xs"
                          >
                            <span className="text-on-surface-variant">{row.label}</span>
                            <span
                              className={`font-semibold tabular-nums ${
                                row.accent ? 'text-primary font-bold' : 'text-on-surface'
                              }`}
                            >
                              {row.value}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="h-9 rounded-md bg-primary text-on-primary text-xs font-semibold flex items-center justify-center">
                        Live Synced with FUD Dispatch
                      </div>
                    </div>
                  </div>
                </div>

                {/* Precision Ruler Scrubber */}
                <div className="w-full max-w-[360px] mt-6">
                  <div className="relative h-5 flex items-end justify-between px-2 border-b border-outline-variant">
                    {Array.from({ length: 21 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`w-px ${
                          idx % 10 === 0
                            ? 'h-4 bg-primary'
                            : idx % 5 === 0
                              ? 'h-2.5 bg-on-surface-variant/60'
                              : 'h-1.5 bg-outline-variant'
                        }`}
                      />
                    ))}
                    <span
                      aria-hidden="true"
                      style={{
                        left: `${currentIndex === 0 ? 6 : currentIndex === 1 ? 50 : 94}%`,
                      }}
                      className="absolute -bottom-[3px] -translate-x-1/2 w-2 h-5 rounded-full bg-accent border border-primary-dark transition-all duration-300"
                    />
                  </div>

                  <div
                    role="tablist"
                    aria-label="Select FUD Bike app preview"
                    className="grid grid-cols-3 gap-1.5 mt-3"
                  >
                    {SHOWCASE_APPS.map((item) => {
                      const active = item.key === activeShowcase;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveShowcase(item.key)}
                          className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-primary text-on-primary'
                              : 'bg-background text-on-surface-variant border border-outline-variant hover:text-on-surface'
                          }`}
                        >
                          <span className="font-mono text-[10px] mr-1 opacity-75">
                            {item.index}
                          </span>
                          {item.label.replace(' App', '')}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right: Editorial Details & Direct Download */}
              <div className="lg:col-span-7 flex flex-col gap-5">
                <span className="text-xs font-semibold uppercase tracking-[0.06em] text-primary">
                  {activeApp.index} · {activeApp.audience}
                </span>
                <h3 className="font-headline text-2xl sm:text-3xl font-bold text-on-background tracking-tight max-w-[24ch]">
                  {activeApp.title}
                </h3>
                <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed max-w-[56ch]">
                  {activeApp.summary}
                </p>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {activeApp.highlights.map((point) => (
                    <li
                      key={point}
                      className="border-l-2 border-primary pl-3 py-1 text-sm font-medium text-on-surface"
                    >
                      {point}
                    </li>
                  ))}
                </ul>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <a
                    href={activeApp.apkHref}
                    download={activeApp.apkFileName}
                    className="h-11 px-5 rounded-md bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-2 hover:bg-primary-dark transition-colors"
                  >
                    <Download width={15} height={15} strokeWidth={2.2} />
                    Download {activeApp.label} ({activeApp.apkSize})
                  </a>
                  <span className="text-xs text-on-surface-variant">
                    Android v1.0.0 · arm64-v8a release APK
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. How It Works (Sticky 1/3 Index + Expanding Editorial Rows) */}
        <section id="how-it-works" className="border-b border-outline-variant bg-background">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-10 py-14 sm:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-8 gap-y-8 items-start">
              <div className="lg:sticky lg:top-24 space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
                  How It Works
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-[-0.02em] leading-[0.98] text-on-background">
                  Simple by design.
                </h2>
                <p className="text-sm text-on-surface-variant leading-relaxed max-w-[34ch]">
                  Built around real campus movement at Federal University Dutse — fast matching,
                  predictable fares, and clear accountability.
                </p>
              </div>

              <div className="lg:col-span-2 divide-y divide-outline-variant border-t border-b border-outline-variant">
                {HOW_IT_WORKS.map((step) => (
                  <div
                    key={step.index}
                    className="py-6 sm:py-7 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-start"
                  >
                    <span className="sm:col-span-2 font-mono text-xs font-bold text-primary pt-1">
                      {step.index}
                    </span>
                    <div className="sm:col-span-7">
                      <h3 className="font-headline text-lg sm:text-xl font-bold text-on-background">
                        {step.title}
                      </h3>
                      <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed max-w-[54ch]">
                        {step.body}
                      </p>
                    </div>
                    <div className="sm:col-span-3 sm:text-right">
                      <span className="inline-block px-2.5 py-1 rounded-sm bg-primary-container text-on-primary-container text-[11px] font-semibold">
                        {step.tag}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Safety & Campus Coverage */}
        <section id="safety" className="border-b border-outline-variant bg-surface">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-10 py-14 sm:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-8 gap-y-4 items-start mb-10">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary lg:pt-2">
                Safety &amp; Verification
              </p>
              <div className="lg:col-span-2">
                <h2 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-extrabold uppercase tracking-[-0.02em] leading-[0.98] text-on-background">
                  Accountability built into every ride.
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-5 relative min-h-[280px] sm:min-h-[340px] rounded-md overflow-hidden border border-outline-variant bg-primary-dark">
                <Image
                  src="/images/biker-partner.jpg"
                  alt="Verified FUD Bike rider wearing safety gear on campus"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover object-center"
                />
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 border border-outline-variant rounded-md divide-y sm:divide-y-0 sm:gap-px bg-outline-variant overflow-hidden">
                {SAFETY_COMMITMENTS.map((item) => (
                  <div key={item.title} className="bg-background p-6 flex flex-col justify-between">
                    <div>
                      <h3 className="font-headline text-base font-bold text-on-background">
                        {item.title}
                      </h3>
                      <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">
                        {item.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 5. Direct Android App Downloads */}
        <section id="get-started" className="border-b border-outline-variant bg-background">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-10 py-14 sm:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-8 gap-y-4 items-start mb-10">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary lg:pt-2">
                Direct Downloads
              </p>
              <div className="lg:col-span-2 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-[-0.02em] leading-[0.98] text-on-background">
                    Install FUD BIKE on Android.
                  </h2>
                  <p className="text-sm text-on-surface-variant mt-2 max-w-[56ch]">
                    Lightweight release APKs (v1.0.0, arm64-v8a). By installing, you agree to our{' '}
                    <Link href="/terms" className="text-primary font-semibold hover:underline">
                      Terms &amp; Conditions
                    </Link>{' '}
                    and{' '}
                    <Link href="/privacy" className="text-primary font-semibold hover:underline">
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SHOWCASE_APPS.map((app) => (
                <div
                  key={app.key}
                  className="bg-surface border border-outline-variant rounded-md p-6 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-primary">{app.audience}</span>
                      <span className="font-mono text-on-surface-variant">{app.apkSize}</span>
                    </div>
                    <h3 className="font-headline text-xl font-bold text-on-background mt-2">
                      FUD Bike {app.label.replace(' App', '')}
                    </h3>
                    <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">
                      {app.summary}
                    </p>
                  </div>

                  <a
                    href={app.apkHref}
                    download={app.apkFileName}
                    className={`h-11 px-4 rounded-md text-xs font-semibold inline-flex items-center justify-between transition-colors ${
                      app.key === 'student'
                        ? 'bg-primary text-on-primary hover:bg-primary-dark'
                        : app.key === 'biker'
                          ? 'bg-surface border border-primary text-primary hover:bg-primary-container'
                          : 'bg-background border border-outline-variant text-on-surface hover:border-primary'
                    }`}
                  >
                    <span>Download {app.label} APK</span>
                    <Download width={15} height={15} strokeWidth={2.2} />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Smooth CSS-Grid FAQ Accordion */}
        <section id="faq" className="bg-surface">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-10 py-14 sm:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-8 gap-y-8 items-start">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
                  FAQ
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-[-0.02em] leading-[0.98] text-on-background mt-2">
                  Common questions.
                </h2>
              </div>

              <div className="lg:col-span-2 divide-y divide-outline-variant border-t border-b border-outline-variant">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={item.question} className="py-4">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between gap-4 text-left py-1 focus:outline-none"
                      >
                        <span className="font-headline text-base font-semibold text-on-background">
                          {item.question}
                        </span>
                        <span
                          className={`shrink-0 text-primary transition-transform duration-200 ${
                            isOpen ? 'rotate-45' : ''
                          }`}
                        >
                          <Plus width={18} height={18} strokeWidth={2.2} />
                        </span>
                      </button>
                      <div
                        className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                          isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <p className="text-sm text-on-surface-variant leading-relaxed pt-2 pb-1 max-w-[64ch]">
                            {item.answer}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Dark Forest-Green Editorial Footer */}
      <footer className="bg-primary-dark text-white/85 border-t border-primary">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-10 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-6 h-6 rounded-xs bg-accent overflow-hidden flex items-center justify-center">
              <FudBikeMark />
            </div>
            <span className="font-headline font-bold text-white">FUD BIKE</span>
            <span className="text-white/40">·</span>
            <span className="text-white/75">
              Federal University Dutse, Ibrahim Aliyu Bypass, Dutse, Jigawa State
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-medium">
            <a href="#apps" className="hover:text-white transition-colors">
              Apps
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#safety" className="hover:text-white transition-colors">
              Safety
            </a>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy
            </Link>
            <Link href="/account-deletion" className="hover:text-white transition-colors">
              Delete Account
            </Link>
            <Link href={user ? '/dashboard' : '/login'} className="text-accent hover:underline">
              {user ? 'Console' : 'Staff Portal'}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
