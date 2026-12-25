import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Unbounded } from 'next/font/google';
import { AdminAuthProvider } from '@/components/AdminAuthProvider';
import { RealtimeProvider } from '@/components/RealtimeProvider';
import './globals.css';

const unbounded = Unbounded({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-unbounded',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
});

export const metadata: Metadata = {
  title: 'FUD Campus Bike — Safe, Fixed-Fare Campus Mobility',
  description:
    'Official verified campus bike transport for Federal University Dutse (FUD) students across campus faculties, gates, hostels, and off-campus Dutse.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${unbounded.variable} ${plusJakarta.variable}`}>
      <body className="font-sans">
        <AdminAuthProvider>
          <RealtimeProvider>{children}</RealtimeProvider>
        </AdminAuthProvider>
      </body>
    </html>
  );
}
