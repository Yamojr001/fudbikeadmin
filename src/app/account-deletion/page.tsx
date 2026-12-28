import Link from 'next/link';

export const metadata = {
  title: 'Account Deletion — FUD BIKE',
  description: 'How to request deletion of your FUD Campus Bike account and personal data.',
};

export default function AccountDeletionPage() {
  return (
    <main className="min-h-screen bg-background text-on-background py-12 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto bg-surface border border-outline-variant rounded-md p-6 sm:p-10 space-y-6">
        <div className="border-b border-outline-variant pb-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              FUD Campus Bike • Account &amp; Data Controls
            </p>
            <h1 className="font-headline text-2xl font-bold mt-1">Request Account Deletion</h1>
          </div>
          <Link href="/" className="text-xs font-semibold text-primary hover:underline">
            Back to Home
          </Link>
        </div>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">How to Delete Your Account</h2>
          <p>
            Students, Biker partners, and Gate Security staff can request permanent account
            deactivation and personal data deletion by emailing{' '}
            <span className="font-mono font-semibold text-on-background">
              support@phronixai.app
            </span>{' '}
            from your registered FUD BIKE email address with the subject line{' '}
            <span className="font-mono text-on-background">Delete My FUD BIKE Account</span>.
          </p>
        </section>

        <section className="space-y-2 text-sm text-on-surface-variant leading-relaxed">
          <h2 className="text-base font-semibold text-on-background">What Is Deleted vs. Retained</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Deleted within 7 business days:</strong> Your profile details (name, phone
              number, uploaded ID photos, saved trusted contacts, active sessions, and login PIN).
            </li>
            <li>
              <strong>Retained for legal &amp; campus safety compliance:</strong> Double-entry
              financial ledger records (wallet deposits/trip fees) and security incident audit logs
              are retained in anonymized form as required for financial reconciliation.
            </li>
            <li>
              <strong>Wallet Balance:</strong> Ensure your Campus Wallet or Biker Fee Wallet balance
              is settled before requesting deletion.
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}
