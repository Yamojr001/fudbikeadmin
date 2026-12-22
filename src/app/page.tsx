import {
  Bank,
  ClipboardCheck,
  DashboardSpeed,
  Map,
  MapPinPlus,
  PathArrow,
  ShieldAlert,
  UserBadgeCheck,
} from 'iconoir-react';

const navItems = [
  { label: 'Overview', icon: DashboardSpeed, active: true },
  { label: 'Live Map', icon: Map },
  { label: 'Campus Places & Zones', icon: MapPinPlus },
  { label: 'Bikers', icon: UserBadgeCheck },
  { label: 'Trips', icon: PathArrow },
  { label: 'Finance & Split', icon: Bank },
  { label: 'Incidents', icon: ShieldAlert },
  { label: 'Audit Log', icon: ClipboardCheck },
];

function FudBikeMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="6.5" cy="16.5" r="3" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="17.5" cy="16.5" r="3" stroke="currentColor" strokeWidth="2.2" />
      <path
        d="M6.5 16.5L10.5 11H15L17.5 16.5M10.5 11L9 7.5H6.5M14 7.5H16.5L17.5 10"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function AdminShellPage() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      <aside className="w-full lg:w-60 shrink-0 lg:min-h-screen bg-primary-dark text-on-primary-dark flex flex-col justify-between p-4">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-2.5 px-2 py-1">
            <div className="w-8 h-8 rounded-sm bg-accent text-on-accent flex items-center justify-center shrink-0">
              <FudBikeMark />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight">FUD BIKE</span>
              <span className="block text-xs font-medium text-primary-container">
                Admin Console
              </span>
            </div>
          </div>

          <nav aria-label="Admin navigation" className="flex flex-col gap-1">
            {navItems.map(({ label, icon: Icon, active }) => (
              <div
                key={label}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'text-on-primary-dark/90 hover:bg-primary/60'
                }`}
              >
                <Icon width={18} height={18} strokeWidth={1.9} aria-hidden="true" />
                <span>{label}</span>
              </div>
            ))}
          </nav>
        </div>

        <div className="border-t border-primary pt-4 mt-6">
          <p className="text-xs font-semibold text-on-primary-dark">FUD Security Division</p>
          <p className="text-xs text-primary-container mt-0.5">Phase 0 Shell Ready</p>
        </div>
      </aside>

      <main className="flex-1 p-6 lg:p-8 flex flex-col gap-6 max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant pb-4">
          <div>
            <h1 className="font-headline text-2xl font-bold text-on-background">
              Campus Operations Console
            </h1>
            <p className="text-sm text-on-surface-variant mt-1">
              Federal University Dutse — Aggregated metrics by default; trip details require an open
              security incident.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-surface border border-outline-variant rounded-md text-xs font-semibold text-on-surface">
            <span className="w-2 h-2 rounded-full bg-success" />
            Phase 0 Ready
          </span>
        </header>

        <section className="bg-surface border border-outline-variant rounded-md p-6">
          <h2 className="text-base font-semibold text-on-surface">
            Super Admin Modules Scheduled
          </h2>
          <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">
            This console connects to <code className="font-mono text-xs">fud-bike-api</code> in
            Phase 7 to deliver live biker oversight, satellite-backed Campus Places &amp; Zone
            mapping, fixed fare management, 4-way ₦10 app-fee settlement exports, and break-glass
            incident audits.
          </p>
        </section>
      </main>
    </div>
  );
}
