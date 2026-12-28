'use client';

import Image from 'next/image';
import Link from 'next/link';
import React, { useState } from 'react';
import { ArrowRight, Check, ShieldCheck } from 'iconoir-react';
import { useAdminAuth } from '@/components/AdminAuthProvider';
import { FudBikeMark } from '@/components/AdminShell';

const STUDENT_PILLARS = [
  {
    label: '01',
    title: 'Fixed fares before you ride',
    body: 'See the exact zone fare upfront for campus and off-campus trips. No haggling, no surprise charges.',
  },
  {
    label: '02',
    title: '4-digit PIN trip start',
    body: 'Every ride begins only when your verified biker enters your unique 4-digit Trip PIN.',
  },
  {
    label: '03',
    title: 'Wallet or cash, your choice',
    body: 'Pay effortlessly from your Campus Wallet or hand over exact cash at drop-off.',
  },
];

const SAFETY_COMMITMENTS = [
  {
    title: 'FUD Security-cleared bikers',
    body: 'Every rider submits identity documents and bike plate details for manual verification before going online.',
  },
  {
    title: 'Authorized campus & off-campus entry',
    body: 'Verified FUD Bike riders are cleared to move students smoothly between faculties, gates, hostels, and off-campus Dutse lodges.',
  },
  {
    title: 'Live trip sharing & emergency SOS',
    body: 'Share ongoing trip progress with trusted contacts and alert Campus Security directly during any active ride.',
  },
  {
    title: 'Clear rider identification',
    body: 'See your rider’s name, verified badge, and motorcycle plate number before you step onto the bike.',
  },
];

const COVERAGE_ZONES = [
  {
    name: 'Faculties & Academic Blocks',
    summary: 'Direct pickups and drop-offs across faculties, lecture halls, library, and admin blocks.',
  },
  {
    name: 'Campus Gates & Hostels',
    summary: 'Fast daily connections between main gates, student hostels, and central walkways.',
  },
  {
    name: 'Off-Campus Dutse Residences',
    summary: 'Reliable rides linking off-campus student lodges directly to campus gates and faculties.',
  },
];

export default function PublicLandingPage() {
  const { user } = useAdminAuth();
  const [heroMode, setHeroMode] = useState<'ride' | 'drive'>('ride');

  return (
    <div className="min-h-screen bg-background text-on-background">
      {/* Full-Bleed Editorial Mobility Hero (Bolt / Uber Inspired) */}
      <section className="relative w-full min-h-[620px] lg:h-[84vh] lg:max-h-[780px] flex flex-col justify-between overflow-hidden bg-[#0A1E14]">
        <Image
          src="/images/hero-campus-ride.jpg"
          alt="Verified FUD Bike rider carrying a university student along a sunlit campus avenue"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        {/* Clean directional legibility scrim (dark on left for crisp copy, open on right for photo) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#081A11]/90 via-[#081A11]/65 to-[#081A11]/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#081A11]/70 to-transparent"
        />

        {/* Top Navigation over Hero */}
        <header className="relative z-20 w-full">
          <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between gap-6">
            <Link href="/" className="flex items-center gap-2.5 focus:outline-none">
              <div className="w-8 h-8 rounded-sm bg-accent text-on-accent flex items-center justify-center shrink-0">
                <FudBikeMark />
              </div>
              <div className="leading-tight">
                <span className="block font-headline text-sm font-bold tracking-tight text-white">
                  FUD BIKE
                </span>
                <span className="block text-[11px] font-medium text-white/75">
                  Federal University Dutse
                </span>
              </div>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-8 text-sm font-medium text-white/85"
            >
              <a href="#students" className="hover:text-white transition-colors">
                Ride
              </a>
              <a href="#bikers" className="hover:text-white transition-colors">
                Drive
              </a>
              <a href="#safety" className="hover:text-white transition-colors">
                Safety
              </a>
              <a href="#coverage" className="hover:text-white transition-colors">
                Coverage
              </a>
            </nav>

            <div className="flex items-center gap-2.5">
              <Link
                href={user ? '/dashboard' : '/login'}
                className="px-3.5 py-2 text-xs font-semibold text-white border border-white/30 bg-white/10 rounded-md hover:bg-white/20 transition-colors"
              >
                {user ? 'Open Console' : 'Staff Portal'}
              </Link>
              <a
                href="#get-started"
                className="px-4 py-2 text-xs font-bold bg-accent text-on-accent rounded-md hover:brightness-95 transition-all"
              >
                Get the App
              </a>
            </div>
          </div>
        </header>

        {/* Hero Copy + Compact Interactive Switcher */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-6 pb-14 pt-12 lg:pb-20">
          <div className="max-w-xl flex flex-col gap-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">
              Official Campus Mobility · Dutse
            </p>

            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] text-white">
              Move around FUD without waiting.
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-white/85">
              Verified campus bikers. Fixed fares across Federal University Dutse and off-campus
              student areas.
            </p>

            {/* Interactive Ride / Drive Switcher Panel */}
            <div className="mt-2 bg-surface rounded-md p-4 sm:p-5 border border-outline-variant max-w-lg">
              <div
                role="tablist"
                aria-label="Choose how you use FUD Bike"
                className="flex items-center gap-1 border-b border-outline-variant pb-3 mb-4"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={heroMode === 'ride'}
                  onClick={() => setHeroMode('ride')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-sm transition-colors ${
                    heroMode === 'ride'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Ride as a Student
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={heroMode === 'drive'}
                  onClick={() => setHeroMode('drive')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-sm transition-colors ${
                    heroMode === 'drive'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Drive as a Biker
                </button>
              </div>

              {heroMode === 'ride' ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-sm text-on-surface-variant leading-snug">
                    <span className="font-semibold text-on-surface block">
                      Book verified campus &amp; off-campus rides
                    </span>
                    Upfront fixed zone fares · 4-digit PIN · Wallet or Cash
                  </div>
                  <a
                    href="#get-started"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-on-primary text-xs font-semibold rounded-md hover:bg-primary-dark transition-colors shrink-0"
                  >
                    Start Riding
                    <ArrowRight width={14} height={14} strokeWidth={2.2} aria-hidden="true" />
                  </a>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-sm text-on-surface-variant leading-snug">
                    <span className="font-semibold text-on-surface block">
                      Earn daily with FUD Security clearance
                    </span>
                    Steady student ride requests · Transparent flat fee per ride
                  </div>
                  <a
                    href="#bikers"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-accent text-on-accent text-xs font-bold rounded-md hover:brightness-95 transition-all shrink-0"
                  >
                    Join as Biker
                    <ArrowRight width={14} height={14} strokeWidth={2.2} aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <main>
        {/* Students Section — Open White Editorial Band */}
        <section id="students" className="bg-surface py-16 lg:py-24 border-b border-outline-variant">
          <div className="max-w-6xl mx-auto px-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  For Students
                </p>
                <h2 className="font-headline text-2xl sm:text-3xl font-bold text-on-background mt-2 leading-tight">
                  Simple, predictable rides between every faculty, gate, and lodge.
                </h2>
              </div>
              <p className="text-sm text-on-surface-variant max-w-md leading-relaxed">
                Open the Student app, pick your destination, and ride with a biker officially
                cleared by Federal University Dutse Security.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mt-14">
              {STUDENT_PILLARS.map((item) => (
                <div key={item.label} className="border-t-2 border-primary pt-5">
                  <span className="font-metric text-xs font-bold text-primary tabular-nums">
                    {item.label}
                  </span>
                  <h3 className="text-lg font-semibold text-on-surface mt-2">{item.title}</h3>
                  <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Biker Partner Feature — Full-Width Dark Forest-Green Editorial Split */}
        <section id="bikers" className="bg-primary-dark text-on-primary-dark py-16 lg:py-24">
          <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="relative aspect-[4/3] w-full rounded-md overflow-hidden border border-primary">
                <Image
                  src="/images/biker-partner.jpg"
                  alt="Verified FUD campus motorcycle rider in a forest-green safety vest holding a helmet"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                For Campus Bikers
              </p>
              <h2 className="font-headline text-2xl sm:text-3xl font-bold leading-tight text-white">
                Earn every day on campus with official FUD clearance.
              </h2>
              <p className="text-sm sm:text-base text-primary-container/90 leading-relaxed">
                Get steady student ride requests straight to your phone, keep your fares with one
                transparent flat service fee per completed ride, and operate with recognized FUD
                Security clearance.
              </p>

              <ul className="space-y-3 pt-1 text-sm text-white/90">
                <li className="flex items-start gap-2.5">
                  <Check width={16} height={16} className="text-accent shrink-0 mt-0.5" />
                  <span>Direct campus and off-campus student demand throughout the day.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check width={16} height={16} className="text-accent shrink-0 mt-0.5" />
                  <span>Clear daily wallet and cash earnings right inside the Biker app.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check width={16} height={16} className="text-accent shrink-0 mt-0.5" />
                  <span>Simple onboarding and verification reviewed by FUD Security.</span>
                </li>
              </ul>

              <div className="pt-2">
                <a
                  href="#get-started"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-accent text-on-accent text-sm font-bold rounded-md hover:brightness-95 transition-all"
                >
                  Apply to Ride with FUD Bike
                  <ArrowRight width={16} height={16} strokeWidth={2.2} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Safety Section — Clean Asymmetric Editorial Layout */}
        <section id="safety" className="py-16 lg:py-24 border-b border-outline-variant">
          <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <ShieldCheck width={16} height={16} strokeWidth={2} aria-hidden="true" />
                Safety &amp; Verification
              </div>
              <h2 className="font-headline text-2xl sm:text-3xl font-bold text-on-background mt-2 leading-tight">
                Accountability built into every single ride.
              </h2>
              <p className="text-sm text-on-surface-variant mt-3 leading-relaxed">
                FUD Bike is designed around university safety standards so students, parents, and
                campus security always know rides are operated by verified riders.
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-outline-variant border-t border-b border-outline-variant">
              {SAFETY_COMMITMENTS.map((item) => (
                <div key={item.title} className="py-5">
                  <h3 className="text-base font-semibold text-on-surface">{item.title}</h3>
                  <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Coverage Section */}
        <section id="coverage" className="bg-surface py-16 lg:py-20 border-b border-outline-variant">
          <div className="max-w-6xl mx-auto px-6">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Coverage
              </p>
              <h2 className="font-headline text-2xl sm:text-[26px] font-bold text-on-background mt-2">
                In-campus and off-campus Dutse, connected.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-10">
              {COVERAGE_ZONES.map((zone) => (
                <div key={zone.name} className="border-l-2 border-primary pl-4">
                  <h3 className="text-base font-semibold text-on-surface">{zone.name}</h3>
                  <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
                    {zone.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Get Started / Android App Downloads */}
        <section id="get-started" className="py-16 lg:py-20 bg-background">
          <div className="max-w-6xl mx-auto px-6 flex flex-col gap-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Download FUD BIKE
                </p>
                <h2 className="font-headline text-2xl sm:text-3xl font-bold text-on-background mt-2">
                  Get the official Android apps for Federal University Dutse.
                </h2>
                <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">
                  Install the lightweight release APK directly on your Android phone (v1.0.0,
                  arm64-v8a). By installing, you agree to our{' '}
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
              <Link
                href={user ? '/dashboard' : '/login'}
                className="text-sm font-semibold text-primary hover:underline shrink-0"
              >
                {user ? 'Open Staff Console →' : 'Staff Portal →'}
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-surface border border-outline-variant rounded-md p-5 flex flex-col justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-primary">For Students &amp; Staff</span>
                  <h3 className="font-headline text-lg font-bold text-on-surface mt-1">
                    FUD Bike Student
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed">
                    Book verified motorcycles or tricycles across campus &amp; off-campus zones with
                    upfront fixed fares, PalmPay wallet funding, live tracking, and 4-digit Trip PIN.
                  </p>
                </div>
                <a
                  href="/downloads/fud-bike-student.apk"
                  download="FUD-Bike-Student-v1.0.0.apk"
                  className="w-full h-10 inline-flex items-center justify-center bg-primary text-on-primary text-xs font-semibold rounded-md hover:bg-primary-dark transition-colors"
                >
                  Download Student APK (v1.0.0)
                </a>
              </div>

              <div className="bg-surface border border-outline-variant rounded-md p-5 flex flex-col justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-primary">For Verified Riders</span>
                  <h3 className="font-headline text-lg font-bold text-on-surface mt-1">
                    FUD Bike Biker
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed">
                    Go online, receive instant campus ride calls, verify passenger Trip PINs, track
                    daily earnings, and manage your Fee Wallet with PalmPay deposits.
                  </p>
                </div>
                <a
                  href="/downloads/fud-bike-biker.apk"
                  download="FUD-Bike-Biker-v1.0.0.apk"
                  className="w-full h-10 inline-flex items-center justify-center bg-surface border border-primary text-primary text-xs font-semibold rounded-md hover:bg-primary-container transition-colors"
                >
                  Download Biker APK (v1.0.0)
                </a>
              </div>

              <div className="bg-surface border border-outline-variant rounded-md p-5 flex flex-col justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-on-surface-variant">
                    Authorized Security Only
                  </span>
                  <h3 className="font-headline text-lg font-bold text-on-surface mt-1">
                    FUD Gate Security
                  </h3>
                  <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed">
                    Lightweight QR scanner for FUD Gate officers to verify rider identity, link QR
                    stickers, and log campus entries and exits. Invite-only login.
                  </p>
                </div>
                <a
                  href="/downloads/fud-bike-gate.apk"
                  download="FUD-Gate-Security-v1.0.0.apk"
                  className="w-full h-10 inline-flex items-center justify-center bg-surface border border-outline-variant text-on-surface text-xs font-semibold rounded-md hover:border-primary transition-colors"
                >
                  Download Gate Security APK (v1.0.0)
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="bg-[#10201A] text-white/80">
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-xs bg-accent text-on-accent flex items-center justify-center">
              <FudBikeMark />
            </div>
            <span className="font-headline font-bold text-white">FUD BIKE</span>
            <span className="text-white/40">·</span>
            <span className="text-white/70">
              Federal University Dutse, Ibrahim Aliyu Bypass, Dutse, Jigawa State
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-medium">
            <a href="#students" className="hover:text-white transition-colors">
              Ride
            </a>
            <a href="#bikers" className="hover:text-white transition-colors">
              Drive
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
            <Link href={user ? '/dashboard' : '/login'} className="hover:text-accent transition-colors">
              Staff Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
