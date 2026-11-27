'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Wind,
  Sun,
  LineChart,
  Home,
  MessageSquare,
  MapPin,
  SlidersHorizontal,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { useAirwise } from '@/context/AirwiseContext';
import { LocationPickerModal } from '@/components/LocationPickerModal';
import { OnboardingModal } from '@/components/OnboardingModal';

const NAV_ITEMS = [
  { href: '/', label: 'Today', icon: Sun },
  { href: '/forecast', label: 'Forecast', icon: LineChart },
  { href: '/my-home', label: 'My Home', icon: Home },
  { href: '/ask', label: 'Ask Airwise', icon: MessageSquare },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    profile,
    loading,
    error,
    refreshAirQuality,
    setLocationModalOpen,
    setOnboardingOpen,
  } = useAirwise();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F0F4F1] text-[#1A2320]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#1A5C40] focus:text-white focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-[#D4E0D7]">
        <div className="px-6 py-5 border-b border-[#D4E0D7]">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1A5C40] text-white flex items-center justify-center">
              <Wind className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-semibold tracking-tight text-[#1A2320] block leading-none">
                Airwise
              </span>
              <span className="text-[11px] text-[#617068]">Make every breath a better decision</span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#E5F2EB] text-[#1A5C40]'
                    : 'text-[#3D5048] hover:bg-[#F0F4F1] hover:text-[#1A2320]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#D4E0D7] space-y-2.5">
          <button
            type="button"
            onClick={() => setOnboardingOpen(true)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#C8DDD1] bg-[#F0F4F1] hover:bg-[#E5F2EB] text-left transition-colors"
          >
            <div>
              <p className="text-xs font-semibold text-[#1A2320]">Household Profile</p>
              <p className="text-[11px] text-[#617068]">
                {profile.onboardingCompleted ? 'Customized' : 'Tap to personalize'}
              </p>
            </div>
            <SlidersHorizontal className="w-4 h-4 text-[#1A5C40]" />
          </button>

          <p className="text-[11px] text-[#617068] leading-relaxed px-1">
            General environmental guidance only; not a medical diagnosis or substitute for clinical
            advice.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen pb-20 md:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#F0F4F1]/95 backdrop-blur-sm border-b border-[#D4E0D7]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 md:hidden">
              <div className="w-7 h-7 rounded-lg bg-[#1A5C40] text-white flex items-center justify-center">
                <Wind className="w-4 h-4" />
              </div>
              <span className="font-semibold text-base text-[#1A2320]">Airwise</span>
            </div>

            <div className="flex items-center gap-2 ml-auto md:ml-0">
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#D4E0D7] hover:border-[#1A5C40] text-xs sm:text-sm font-medium text-[#1A2320] transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-[#1A5C40]" />
                <span>
                  {profile.location.name}, {profile.location.country}
                </span>
              </button>

              <button
                type="button"
                onClick={() => refreshAirQuality()}
                disabled={loading}
                className="p-2 rounded-full bg-white border border-[#D4E0D7] hover:bg-[#E5F2EB] text-[#3D5048] transition-colors disabled:opacity-50"
                aria-label="Refresh air quality data"
                title="Refresh forecast"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOnboardingOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1A5C40] text-white text-xs font-medium hover:bg-[#134832] transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{profile.onboardingCompleted ? 'Edit routine' : 'Personalize'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Graceful API Error Banner */}
        {error && (
          <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FEF7E5] border border-[#E8C47A]/60 text-sm text-[#1A2320]">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#B84A39] shrink-0" />
                <span>
                  {error} Showing your last retrieved data where available.
                </span>
              </div>
              <button
                type="button"
                onClick={() => refreshAirQuality()}
                className="px-3 py-1 rounded-lg bg-[#1A5C40] text-white text-xs font-medium hover:bg-[#134832]"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        <main id="main-content" className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#D4E0D7] grid grid-cols-4 h-16"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                active ? 'text-[#1A5C40]' : 'text-[#3D5048]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <LocationPickerModal />
      <OnboardingModal />
    </div>
  );
}
