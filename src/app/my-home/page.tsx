'use client';

import React from 'react';
import { Award, CheckCircle2, Home, SlidersHorizontal, Users } from 'lucide-react';
import { useAirwise } from '@/context/AirwiseContext';
import { RecommendationCard } from '@/components/RecommendationCard';

export default function MyHomePage() {
  const {
    profile,
    indoorRecommendations,
    completedActions,
    communityContributions,
    addCommunityContribution,
    setOnboardingOpen,
  } = useAirwise();

  const [sevenDaysAgo, setSevenDaysAgo] = React.useState('');
  React.useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setSevenDaysAgo(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());
      }
    });
    return () => {
      active = false;
    };
  }, []);
  const weeklyActions = sevenDaysAgo
    ? completedActions.filter((a) => a.completedAt >= sevenDaysAgo)
    : [];
  const weeklyMinutesShifted = weeklyActions.reduce(
    (sum, a) => sum + (a.outdoorMinutesShifted || 0),
    0
  );
  const weeklyIndoorSourcesReduced = weeklyActions.filter((a) => a.indoorSourceReduced).length;
  const weeklyProxySaved = Math.round(
    weeklyActions.reduce((sum, a) => sum + (a.estimatedProxySaved || 0), 0)
  );
  const activeDaysCount = new Set(weeklyActions.map((a) => a.completedAt.slice(0, 10))).size;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#252B27] tracking-tight">
            My Home & Indoor Air Rescue
          </h1>
          <p className="text-xs sm:text-sm text-[#535E57]">
            Practical, budget-aware steps for your {profile.home.homeType} and weekly cleaner-air
            habits.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOnboardingOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E3E8E3] bg-white hover:border-[#245C48] text-xs font-medium text-[#252B27]"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#245C48]" />
          Edit home & routine
        </button>
      </div>

      {/* Household Action Tracker (Weekly Summary) */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E3E8E3] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#245C48]" />
            <h2 className="text-base font-semibold text-[#252B27]">
              Cleaner-Air Habits (Last 7 Days)
            </h2>
          </div>
          <span className="text-[11px] text-[#717D75]">
            Tracks completed actions (not a measured indoor air sensor score)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-[#F7F8F5] border border-[#E3E8E3]">
            <p className="text-xs text-[#535E57]">Actions completed</p>
            <p className="text-xl font-semibold text-[#245C48] mt-0.5">{weeklyActions.length}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F8F5] border border-[#E3E8E3]">
            <p className="text-xs text-[#535E57]">Active days</p>
            <p className="text-xl font-semibold text-[#252B27] mt-0.5">{activeDaysCount} / 7</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F8F5] border border-[#E3E8E3]">
            <p className="text-xs text-[#535E57]">Outdoor time shifted</p>
            <p className="text-xl font-semibold text-[#252B27] mt-0.5">
              {weeklyMinutesShifted} min
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F8F5] border border-[#E3E8E3]">
            <p className="text-xs text-[#535E57]">Indoor sources reduced</p>
            <p className="text-xl font-semibold text-[#252B27] mt-0.5">
              {weeklyIndoorSourcesReduced}
              {weeklyProxySaved > 0 && (
                <span className="block text-[11px] font-normal text-[#717D75]">
                  ~{weeklyProxySaved} µg/m³·hr est. proxy saved
                </span>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Indoor Air Rescue */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Home className="w-4 h-4 text-[#245C48]" />
          <h2 className="text-lg font-semibold text-[#252B27]">Indoor Air Rescue</h2>
        </div>

        {indoorRecommendations.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white border border-[#E3E8E3] text-sm text-[#535E57]">
            Loading tailored indoor air guidance once air quality data is retrieved...
          </div>
        ) : (
          <div className="space-y-3">
            {indoorRecommendations.map((rec) => (
              <RecommendationCard key={rec.id} recommendation={rec} />
            ))}
          </div>
        )}
      </section>

      {/* Optional Lightweight Community Challenge */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E3E8E3] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#245C48] uppercase tracking-wide mb-1">
              <Users className="w-3.5 h-3.5" />
              Community Challenge
            </div>
            <h2 className="text-base font-semibold text-[#252B27]">Cleaner Commute Week</h2>
            <p className="text-xs text-[#535E57]">
              Log an anonymized cleaner-commute or low-smoke choice locally. No personal routines,
              addresses, or health details are shared.
            </p>
          </div>

          <button
            type="button"
            onClick={() => addCommunityContribution('Chose enclosed transit / skipped peak-hour walk')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#245C48] text-white text-xs font-medium hover:bg-[#1C4A3A] transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Log cleaner commute
          </button>
        </div>

        {communityContributions.length === 0 ? (
          <div className="p-4 rounded-xl bg-[#F7F8F5] border border-[#E3E8E3] text-xs text-[#535E57]">
            No local community pledges logged yet on this device. Tap &ldquo;Log cleaner
            commute&rdquo; above to record your first anonymized action.
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#245C48]">
              {communityContributions.length} anonymized action
              {communityContributions.length === 1 ? '' : 's'} logged on this device
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {communityContributions.slice(0, 4).map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-[#F7F8F5] border border-[#E3E8E3] text-xs flex items-center justify-between"
                >
                  <span className="text-[#252B27]">{c.actionLabel}</span>
                  <span className="text-[#717D75] shrink-0 ml-2">{c.city}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
