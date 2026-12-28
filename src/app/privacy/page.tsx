import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy — FUD BIKE',
  description: 'Privacy Policy for FUD Campus Bike Student, Biker, and Gate Security applications.',
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-background text-on-background py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-surface border border-outline-variant rounded-md p-6 sm:p-10 space-y-6">
        <div className="border-b border-outline-variant pb-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              FUD Campus Bike • Federal University Dutse
            </p>
            <h1 className="font-headline text-2xl font-bold mt-1">Privacy Policy</h1>
            <p className="text-xs text-on-surface-variant mt-1">Effective Date: December 2026</p>
          </div>
          <Link href="/" className="text-xs font-semibold text-primary hover:underline">
            Back to Home
          </Link>
        </div>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">1. Information We Collect</h2>
          <p>
            FUD BIKE collects only the information necessary to operate safe, verified campus and
            off-campus transportation around Federal University Dutse (FUD):
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Account &amp; Identity:</strong> Name, email address, phone number, faculty or
              student registration/NIN (for students), and motorcycle/tricycle plate number, NIN,
              and clearance documents (for verified riders).
            </li>
            <li>
              <strong>Location Data:</strong> Real-time GPS coordinates while the app is open during
              ride requests, active trips, and while online for dispatch so nearby students can
              track arrivals and FUD Security can respond to SOS alerts.
            </li>
            <li>
              <strong>Wallet &amp; Transaction Records:</strong> Double-entry kobo ledger records,
              PalmPay/Paystack deposit references, and trip receipts.
            </li>
            <li>
              <strong>Camera &amp; Gate QR Scans:</strong> Camera access is used strictly for
              uploading verification documents and scanning official FUD BIKE Gate Pass QR stickers.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">2. How We Use &amp; Protect Data</h2>
          <p>
            We never sell personal data. Trip records and live user map dots are anonymized for
            general operations; FUD Security Division only inspects individual trip details when an
            official safety incident or SOS is opened, and every access is logged in an immutable,
            append-only audit trail. All network traffic is encrypted via HTTPS/TLS.
          </p>
        </section>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">3. Data Retention &amp; Account Deletion</h2>
          <p>
            You may request deletion of your FUD BIKE account and personal profile at any time.
            Financial ledger entries and security audit records required by university or regulatory
            policy are retained in anonymized form. See our{' '}
            <Link href="/account-deletion" className="text-primary font-semibold hover:underline">
              Account Deletion page
            </Link>{' '}
            for instructions.
          </p>
        </section>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">4. Contact</h2>
          <p>
            For privacy questions or security inquiries, contact FUD Campus Bike Operations at{' '}
            <span className="font-mono text-on-background">support@phronixai.app</span>.
          </p>
          <div className="flex flex-wrap gap-4 pt-2 text-xs font-semibold">
            <Link href="/terms" className="text-primary hover:underline">
              Terms &amp; Conditions
            </Link>
            <Link href="/account-deletion" className="text-primary hover:underline">
              Account Deletion
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
