'use client';

import Link from 'next/link';
import React from 'react';
import { ArrowRight, Check, MapPin, ShieldCheck } from 'iconoir-react';
import { useAdminAuth } from '@/components/AdminAuthProvider';
import { FudBikeMark } from '@/components/AdminShell';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Select pickup and destination',
    description:
      'Choose any mapped faculty, gate, hostel, or off-campus residence in Dutse and see the exact fixed fare before requesting.',
  },
  {
    step: '02',
    title: 'Confirm your verified biker',
    description:
      'Match with a nearby FUD-cleared rider. Every ride begins only after your unique 4-digit Trip PIN is confirmed.',
  },
  {
    step: '03',
    title: 'Arrive and pay without haggling',
    description:
      'Pay the exact displayed fare using your Campus Wallet or cash. No surge pricing, no negotiation, and clear receipts.',
  },
];

const SAFETY_STANDARDS = [
  {
    title: 'Manually verified campus riders',
    description:
      'Every biker submits identity documentation and motorcycle plate details for FUD Security clearance before they can accept rides.',
  },
  {
    title: '4-digit Trip PIN verification',
    description:
      'Students receive a fresh PIN for each trip so you always board the right motorcycle with the right verified rider.',
  },
  {
    title: 'Live trip sharing and SOS',
    description:
      'Share ongoing ride progress with trusted contacts and alert Campus Security directly during any active trip.',
  },
  {
    title: 'Authorized campus and off-campus access',
    description:
      'Verified FUD Bike riders are authorized to carry students smoothly between university faculties and surrounding Dutse lodges.',
  },
];

const COVERAGE_AREAS = [
  {
    area: 'Main Campus Faculties & Academic Blocks',
    detail: 'Direct drop-offs and pickups across faculties, lecture theatres, library, and administrative buildings.',
  },
  {
    area: 'Campus Gates & Student Hostels',
    detail: 'Quick connections between campus gates, residential hostels, and central campus corridors.',
  },
  {
    area: 'Off-Campus Dutse Student Areas',
    detail: 'Seamless morning and evening rides connecting off-campus residences to campus gates and faculties.',
  },
];

export default function PublicLandingPage() {
  const { user } = useAdminAuth();

  return (
    <div className="min-h-screen bg-background text-on-background">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-outline-variant">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5 focus:outline-none">
            <div className="w-8 h-8 rounded-sm bg-primary text-on-primary flex items-center justify-center shrink-0">
              <FudBikeMark />
            </div>
            <div className="leading-tight">
              <span className="block font-headline text-sm font-bold tracking-tight text-on-background">
                FUD BIKE
              </span>
              <span className="block text-[11px] font-medium text-muted">
                Federal University Dutse
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-on-surface-variant"
          >
            <a href="#how-it-works" className="hover:text-on-background transition-colors">
              How It Works
            </a>
            <a href="#safety" className="hover:text-on-background transition-colors">
              Safety
            </a>
            <a href="#for-bikers" className="hover:text-on-background transition-colors">
              For Bikers
            </a>
            <a href="#coverage" className="hover:text-on-background transition-colors">
              Coverage
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href={user ? '/dashboard' : '/login'}
              className="px-3.5 py-2 text-xs font-semibold text-on-surface border border-outline-variant bg-surface rounded-md hover:border-primary transition-colors"
            >
              {user ? 'Open Console' : 'Staff Portal'}
            </Link>
            <a
              href="#get-started"
              className="px-3.5 py-2 text-xs font-semibold bg-primary text-on-primary rounded-md hover:bg-primary-dark transition-colors"
            >
              Get Started
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Federal University Dutse · Campus Mobility
              </p>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.15] text-on-background">
                Safe, fixed-fare bike rides across FUD and off-campus Dutse.
              </h1>

              <p className="text-base leading-relaxed text-on-surface-variant max-w-xl">
                FUD Bike connects university students with security-verified campus riders. Know
                your exact fare upfront, confirm every trip with a 4-digit PIN, and pay effortlessly
                with wallet or cash.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#get-started"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-primary text-on-primary text-sm font-semibold rounded-md hover:bg-primary-dark transition-colors"
                >
                  Ride as a Student
                  <ArrowRight width={16} height={16} strokeWidth={2} aria-hidden="true" />
                </a>
                <a
                  href="#for-bikers"
                  className="inline-flex items-center px-5 py-3 bg-surface border border-outline-variant text-on-surface text-sm font-semibold rounded-md hover:border-primary transition-colors"
                >
                  Partner as a Campus Biker
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 mt-2 border-t border-outline-variant">
                <div>
                  <p className="text-sm font-semibold text-on-background">Security-Verified</p>
                  <p className="text-xs text-muted mt-0.5">
                    Every rider cleared by FUD Security
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-on-background">Fixed Zone Fares</p>
                  <p className="text-xs text-muted mt-0.5">
                    Exact price shown before you ride
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-on-background">Campus &amp; Off-Campus</p>
                  <p className="text-xs text-muted mt-0.5">
                    Authorized routes in and out of school
                  </p>
                </div>
              </div>
            </div>

            {/* Structured Service Overview Panel */}
            <div className="lg:col-span-5">
              <div className="bg-surface border border-outline-variant rounded-md overflow-hidden">
                <div className="px-5 py-4 border-b border-outline-variant bg-surface-variant/60 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                      How a Trip Works
                    </p>
                    <p className="text-sm font-semibold text-on-surface mt-0.5">
                      Transparent from pickup to drop-off
                    </p>
                  </div>
                  <span className="px-2 py-1 rounded-sm bg-primary text-on-primary text-xs font-semibold">
                    Fixed Fare
                  </span>
                </div>

                <div className="p-5 flex flex-col gap-4">
                  <div className="border border-outline-variant rounded-md p-3.5 bg-background/60 flex flex-col gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-primary mt-1.5 shrink-0" />
                      <div>
                        <p className="text-[11px] font-medium text-muted">Pickup</p>
                        <p className="text-sm font-semibold text-on-surface">
                          Off-Campus Lodge / Campus Gate
                        </p>
                      </div>
                    </div>
                    <div className="border-t border-outline-variant" />
                    <div className="flex items-start gap-2.5">
                      <MapPin
                        width={15}
                        height={15}
                        className="text-accent shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[11px] font-medium text-muted">Destination</p>
                        <p className="text-sm font-semibold text-on-surface">
                          Faculty, Hostel, or Main Gate
                        </p>
                      </div>
                    </div>
                  </div>

                  <dl className="divide-y divide-outline-variant text-sm">
                    <div className="py-2.5 flex items-center justify-between">
                      <dt className="text-on-surface-variant">Fare Policy</dt>
                      <dd className="font-semibold text-on-surface">Upfront fixed zone fare</dd>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <dt className="text-on-surface-variant">Rider Verification</dt>
                      <dd className="font-semibold text-primary">FUD Security Cleared</dd>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <dt className="text-on-surface-variant">Trip Start</dt>
                      <dd className="font-semibold text-on-surface">4-digit Student PIN</dd>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <dt className="text-on-surface-variant">Payment Options</dt>
                      <dd className="font-semibold text-on-surface">Campus Wallet or Cash</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-t border-outline-variant bg-surface py-16 lg:py-20"
        >
          <div className="max-w-6xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                How It Works
              </p>
              <h2 className="font-headline text-2xl sm:text-[26px] font-bold text-on-background mt-2">
                Three clear steps from request to arrival.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-10">
              {HOW_IT_WORKS.map((item) => (
                <div key={item.step} className="border-t-2 border-primary pt-5 flex flex-col gap-2">
                  <span className="font-metric text-xs font-bold text-primary tabular-nums">
                    {item.step}
                  </span>
                  <h3 className="text-base font-semibold text-on-surface">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Safety Section */}
        <section id="safety" className="border-t border-outline-variant py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <ShieldCheck width={16} height={16} strokeWidth={2} aria-hidden="true" />
                Campus Safety First
              </div>
              <h2 className="font-headline text-2xl sm:text-[26px] font-bold text-on-background mt-2">
                Built around university security and accountability.
              </h2>
              <p className="text-sm leading-relaxed text-on-surface-variant mt-3">
                Campus transport should be predictable and accountable for students, families, and
                university leadership. Every rider and trip on FUD Bike follows clear verification
                and safety standards.
              </p>
            </div>

            <div className="lg:col-span-7 bg-surface border border-outline-variant rounded-md divide-y divide-outline-variant">
              {SAFETY_STANDARDS.map((item) => (
                <div key={item.title} className="p-5 flex items-start gap-3">
                  <Check
                    width={16}
                    height={16}
                    strokeWidth={2.4}
                    className="text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-on-surface">{item.title}</h3>
                    <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* For Students & For Bikers */}
        <section
          id="for-bikers"
          className="border-t border-outline-variant bg-surface py-16 lg:py-20"
        >
          <div className="max-w-6xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Who It Serves
              </p>
              <h2 className="font-headline text-2xl sm:text-[26px] font-bold text-on-background mt-2">
                Designed for FUD students and verified campus riders.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-10">
              <article className="bg-background border border-outline-variant rounded-md p-6 flex flex-col justify-between gap-5">
                <div>
                  <span className="inline-block px-2.5 py-1 rounded-sm bg-primary-container text-on-primary-container text-xs font-semibold">
                    For Students
                  </span>
                  <h3 className="font-headline text-lg font-bold text-on-surface mt-4">
                    Dependable daily transport across campus and off-campus
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-sm text-on-surface-variant">
                    <li className="flex items-start gap-2">
                      <Check width={15} height={15} className="text-primary shrink-0 mt-0.5" />
                      <span>Fixed, transparent fares agreed upfront — never bargain on price.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check width={15} height={15} className="text-primary shrink-0 mt-0.5" />
                      <span>Pay smoothly with your Campus Wallet or cash on arrival.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check width={15} height={15} className="text-primary shrink-0 mt-0.5" />
                      <span>Ride with cleared bikers authorized to enter and exit campus.</span>
                    </li>
                  </ul>
                </div>
                <a
                  href="#get-started"
                  className="text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1.5"
                >
                  Get the Student App
                  <ArrowRight width={15} height={15} aria-hidden="true" />
                </a>
              </article>

              <article className="bg-background border border-outline-variant rounded-md p-6 flex flex-col justify-between gap-5">
                <div>
                  <span className="inline-block px-2.5 py-1 rounded-sm bg-accent-container text-on-accent-container text-xs font-semibold">
                    For Campus Bikers
                  </span>
                  <h3 className="font-headline text-lg font-bold text-on-surface mt-4">
                    Steady campus ride demand with clear daily earnings
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-sm text-on-surface-variant">
                    <li className="flex items-start gap-2">
                      <Check width={15} height={15} className="text-primary shrink-0 mt-0.5" />
                      <span>Receive nearby student ride requests directly on your phone.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check width={15} height={15} className="text-primary shrink-0 mt-0.5" />
                      <span>Keep your fare with a simple, transparent flat fee per completed ride.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check width={15} height={15} className="text-primary shrink-0 mt-0.5" />
                      <span>Operate officially with a FUD Security verification badge.</span>
                    </li>
                  </ul>
                </div>
                <a
                  href="#get-started"
                  className="text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1.5"
                >
                  Apply as a Verified Biker
                  <ArrowRight width={15} height={15} aria-hidden="true" />
                </a>
              </article>
            </div>
          </div>
        </section>

        {/* Coverage Section */}
        <section id="coverage" className="border-t border-outline-variant py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Service Coverage
              </p>
              <h2 className="font-headline text-2xl sm:text-[26px] font-bold text-on-background mt-2">
                Connecting Federal University Dutse and surrounding student areas.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10">
              {COVERAGE_AREAS.map((item) => (
                <div
                  key={item.area}
                  className="bg-surface border border-outline-variant rounded-md p-5"
                >
                  <h3 className="text-sm font-semibold text-on-surface">{item.area}</h3>
                  <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Get Started / Business CTA Band */}
        <section id="get-started" className="border-t border-outline-variant bg-primary-dark text-on-primary-dark py-16">
          <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Get Started
              </p>
              <h2 className="font-headline text-2xl sm:text-3xl font-bold mt-2">
                Ready to ride or partner with FUD Bike?
              </h2>
              <p className="text-sm text-primary-container/90 mt-3 max-w-xl leading-relaxed">
                Students can sign in with their email or Google account and start booking verified
                campus rides in minutes. Riders can submit their documents for FUD Security
                clearance directly from the Biker app.
              </p>
            </div>

            <div className="lg:col-span-5 bg-primary/40 border border-primary rounded-md p-5 flex flex-col gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary-container">
                Operations &amp; Inquiries
              </p>
              <p className="text-sm text-on-primary-dark">
                Federal University Dutse, Ibrahim Aliyu Bypass, Dutse, Jigawa State, Nigeria.
              </p>
              <div className="pt-2 flex flex-wrap gap-2.5">
                <Link
                  href={user ? '/dashboard' : '/login'}
                  className="px-4 py-2.5 bg-accent text-on-accent text-xs font-bold rounded-md hover:brightness-95 transition-all"
                >
                  {user ? 'Open Operations Console' : 'Staff & Security Sign In'}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-outline-variant bg-surface">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-2">
            <span className="font-headline font-bold text-on-surface">FUD BIKE</span>
            <span>·</span>
            <span>Federal University Dutse Campus Mobility</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-medium text-on-surface-variant">
            <a href="#how-it-works" className="hover:text-on-surface">
              How It Works
            </a>
            <a href="#safety" className="hover:text-on-surface">
              Safety
            </a>
            <a href="#for-bikers" className="hover:text-on-surface">
              For Bikers
            </a>
            <Link href={user ? '/dashboard' : '/login'} className="hover:text-primary">
              Staff Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
