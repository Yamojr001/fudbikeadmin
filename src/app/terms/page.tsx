import Link from 'next/link';

export const metadata = {
  title: 'Terms & Conditions — FUD BIKE',
  description:
    'Terms and Conditions governing the use of FUD Campus Bike Student, Biker, Gate Security, and Web applications.',
};

export default function TermsAndConditionsPage() {
  return (
    <main className="min-h-screen bg-background text-on-background py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-surface border border-outline-variant rounded-md p-6 sm:p-10 space-y-6">
        <div className="border-b border-outline-variant pb-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              FUD Campus Bike • Federal University Dutse
            </p>
            <h1 className="font-headline text-2xl font-bold mt-1">Terms &amp; Conditions</h1>
            <p className="text-xs text-on-surface-variant mt-1">Effective Date: December 2026</p>
          </div>
          <Link href="/" className="text-xs font-semibold text-primary hover:underline">
            Back to Home
          </Link>
        </div>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">1. Acceptance of Terms</h2>
          <p>
            By creating an account, accessing, or using the FUD BIKE Student App, FUD BIKE Biker
            App, FUD Gate Security App, or web portal, you agree to be bound by these Terms &amp;
            Conditions and our{' '}
            <Link href="/privacy" className="text-primary font-semibold hover:underline">
              Privacy Policy
            </Link>
            . FUD BIKE operates verified campus and surrounding off-campus motorcycle and tricycle
            transport services for the Federal University Dutse (FUD) community.
          </p>
        </section>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">
            2. Eligibility &amp; Account Verification
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Students &amp; Passengers:</strong> Must provide accurate personal details
              (name, email, phone number, and university or national ID where required) and keep
              login OTPs and PINs confidential.
            </li>
            <li>
              <strong>Verified Bikers &amp; Tricycle Riders:</strong> Must complete FUD Security
              Division onboarding, submit valid identification and vehicle plate details, display
              their assigned official FUD Gate Pass QR sticker, and maintain a roadworthy vehicle.
            </li>
            <li>
              <strong>Gate Security &amp; Admin Staff:</strong> Access is strictly invite-only and
              authorized by FUD Super Admin or Security Division. Unauthorized access attempts are
              logged and audited.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">
            3. Fixed Fares, Wallets &amp; Payments
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              All zone-to-zone fares for motorcycles and tricycles are displayed transparently
              before a trip is requested.
            </li>
            <li>
              Wallet deposits made via dedicated PalmPay virtual accounts (Aspfiy) or approved
              payment gateways are recorded in an immutable double-entry ledger.
            </li>
            <li>
              A standard platform service fee (₦10 per completed trip, subject to official campus
              tariff notices) is deducted from the biker&apos;s payout or Fee Wallet upon trip
              completion.
            </li>
            <li>
              Passengers and bikers must confirm pickup using the 4-digit Trip PIN. Confirmed trips
              are final except in verified dispute or safety-incident refunds processed by FUD BIKE
              Administration.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">
            4. Campus Safety, Conduct &amp; Gate Compliance
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Riders must obey campus speed limits, traffic marshals, and FUD Gate Security
              checkpoints, including presenting their QR sticker for entry and exit logging.
            </li>
            <li>
              Abusive behavior, harassment, fare extortion, reckless riding, or tampering with QR
              stickers or Trip PINs will result in immediate account suspension and referral to FUD
              Security Division.
            </li>
            <li>
              The in-app SOS alert notifies FUD Security Division immediately and must only be used
              for genuine safety emergencies.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">
            5. Ratings, Reports &amp; Suspension
          </h2>
          <p>
            Both passengers and bikers may submit honest star ratings and feedback after completed
            trips. FUD BIKE Administration and FUD Security Division reserve the right to suspend or
            permanently revoke any account that violates campus safety rules, accumulates repeated
            verified safety reports, or engages in fraudulent activity.
          </p>
        </section>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">
            6. Limitation of Liability &amp; Updates
          </h2>
          <p>
            FUD BIKE coordinates dispatch, verification, and payment settlement between verified
            campus transport operators and passengers. While we enforce strict rider verification
            and gate-pass monitoring, FUD BIKE is not liable for indirect losses, network outages,
            or third-party payment delays beyond our reasonable control. We may update these Terms
            periodically; continued use of the platform constitutes acceptance of the updated Terms.
          </p>
        </section>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">7. Contact &amp; Legal Links</h2>
          <p>
            Questions regarding these Terms &amp; Conditions can be directed to{' '}
            <span className="font-mono text-on-background">support@phronixai.app</span>.
          </p>
          <div className="flex flex-wrap gap-4 pt-2 text-xs font-semibold">
            <Link href="/privacy" className="text-primary hover:underline">
              Privacy Policy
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
