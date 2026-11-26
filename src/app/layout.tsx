import type { Metadata } from 'next';
import './globals.css';
import { AirwiseProvider } from '@/context/AirwiseContext';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'Airwise — Make every breath a better decision',
  description:
    'Personalized winter smog and urban air pollution assistant with real-time Open-Meteo forecasts, routine comparisons, and low-cost indoor air guidance.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <AirwiseProvider>
          <AppShell>{children}</AppShell>
        </AirwiseProvider>
      </body>
    </html>
  );
}
