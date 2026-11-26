'use client';

import React, { useState } from 'react';
import { X, Check, ShieldCheck, ChevronRight, ChevronLeft } from 'lucide-react';
import {
  BudgetLevel,
  CommuteType,
  HomeType,
  Lifestyle,
  UserProfile,
} from '@/types/airwise';
import { useAirwise } from '@/context/AirwiseContext';

const STEPS = ['Lifestyle & Routine', 'Household', 'Home & Air', 'Budget & Preferences'];

export function OnboardingModal() {
  const { isOnboardingOpen, setOnboardingOpen, profile, updateProfile, setLocationModalOpen } =
    useAirwise();

  if (!isOnboardingOpen) return null;

  return (
    <OnboardingModalContent
      key={profile.updatedAt ?? 'initial'}
      profile={profile}
      onClose={() => setOnboardingOpen(false)}
      onSave={(next) => {
        updateProfile(next);
        setOnboardingOpen(false);
      }}
      onChangeCity={() => {
        setOnboardingOpen(false);
        setLocationModalOpen(true);
      }}
    />
  );
}

function OnboardingModalContent({
  profile,
  onClose,
  onSave,
  onChangeCity,
}: {
  profile: UserProfile;
  onClose: () => void;
  onSave: (next: UserProfile) => void;
  onChangeCity: () => void;
}) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<UserProfile>(profile);

  const setOnboardingOpen = (open: boolean) => {
    if (!open) onClose();
  };
  const setLocationModalOpen = (open: boolean) => {
    if (open) onChangeCity();
  };

  const handleSave = () => {
    onSave({
      ...draft,
      onboardingCompleted: true,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleSmokeSource = (source: 'incense' | 'candles' | 'tobacco' | 'mosquito_coils') => {
    setDraft((prev) => {
      const current = prev.home.indoorSmokeSources.filter((s) => s !== 'none');
      const exists = current.includes(source);
      const next = exists ? current.filter((s) => s !== source) : [...current, source];
      return {
        ...prev,
        home: {
          ...prev.home,
          indoorSmokeSources: next.length > 0 ? next : ['none'],
        },
      };
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Personalize Airwise"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-[#E3E8E3] shadow-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E3E8E3] bg-[#F7F8F5]">
          <div>
            <h2 className="text-lg font-semibold text-[#252B27]">
              Personalize your household profile
            </h2>
            <p className="text-xs text-[#535E57]">
              Step {step + 1} of {STEPS.length}: {STEPS[step]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOnboardingOpen(false)}
            className="p-1.5 rounded-lg text-[#535E57] hover:bg-[#DDE9DF]/60 transition-colors"
            aria-label="Close personalization"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step progress bar */}
        <div className="grid grid-cols-4 gap-1 px-6 pt-3">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? 'bg-[#245C48]' : 'bg-[#DDE9DF]'
              }`}
              aria-label={`Go to ${label}`}
            />
          ))}
        </div>

        <div className="p-6 space-y-5 max-h-[68vh] overflow-y-auto">
          {step === 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#EEF4EF] border border-[#DDE9DF]">
                <div>
                  <p className="text-xs font-medium text-[#535E57]">Selected City</p>
                  <p className="text-sm font-semibold text-[#252B27]">
                    {draft.location.name}, {draft.location.country}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOnboardingOpen(false);
                    setLocationModalOpen(true);
                  }}
                  className="text-xs font-medium text-[#245C48] underline underline-offset-2 hover:text-[#1C4A3A]"
                >
                  Change city
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#252B27] mb-1.5">
                  Primary daily rhythm
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(
                    [
                      ['working_professional', 'Working professional'],
                      ['student', 'Student'],
                      ['work_from_home', 'Work from home'],
                      ['homemaker', 'Homemaker'],
                      ['other', 'Other'],
                    ] as [Lifestyle, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDraft({ ...draft, lifestyle: val })}
                      className={`px-3 py-2 rounded-xl text-xs font-medium border text-left transition-colors ${
                        draft.lifestyle === val
                          ? 'border-[#245C48] bg-[#EEF4EF] text-[#245C48]'
                          : 'border-[#E3E8E3] bg-white text-[#535E57] hover:bg-[#F7F8F5]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#535E57] mb-1">
                    Wake-up time
                  </label>
                  <input
                    type="time"
                    value={draft.routine.wakeUpTime}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        routine: { ...draft.routine, wakeUpTime: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8E3] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#535E57] mb-1">
                    Work / College start
                  </label>
                  <input
                    type="time"
                    value={draft.routine.workStartTime}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        routine: { ...draft.routine, workStartTime: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8E3] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#535E57] mb-1">
                    Work / College end
                  </label>
                  <input
                    type="time"
                    value={draft.routine.workEndTime}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        routine: { ...draft.routine, workEndTime: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8E3] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#535E57] mb-1">
                    Commute type
                  </label>
                  <select
                    value={draft.routine.commuteType}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        routine: {
                          ...draft.routine,
                          commuteType: e.target.value as CommuteType,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8E3] text-sm bg-white"
                  >
                    <option value="public_transit">Public transit (bus/metro)</option>
                    <option value="walk">Walking</option>
                    <option value="bicycle_two_wheeler">Bicycle / Two-wheeler</option>
                    <option value="car_cab">Car / Cab</option>
                    <option value="none">No commute</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#535E57] mb-1">
                    One-way commute (minutes)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={240}
                    value={draft.routine.commuteDurationMinutes}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        routine: {
                          ...draft.routine,
                          commuteDurationMinutes: Math.max(0, Number(e.target.value) || 0),
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8E3] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#535E57] mb-1">
                    Usual outdoor exercise time
                  </label>
                  <input
                    type="time"
                    value={draft.routine.outdoorExerciseTime}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        routine: { ...draft.routine, outdoorExerciseTime: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8E3] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#535E57] mb-1">
                    Outdoor exercise duration (min/day)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={180}
                    value={draft.routine.outdoorExerciseDurationMinutes}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        routine: {
                          ...draft.routine,
                          outdoorExerciseDurationMinutes: Math.max(
                            0,
                            Number(e.target.value) || 0
                          ),
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8E3] text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#252B27] mb-1">
                  Number of people in your household
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={draft.household.membersCount}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      household: {
                        ...draft.household,
                        membersCount: Math.max(1, Number(e.target.value) || 1),
                      },
                    })
                  }
                  className="w-28 px-3 py-2 rounded-xl border border-[#E3E8E3] text-sm"
                />
              </div>

              <div className="space-y-2.5">
                <p className="text-sm font-medium text-[#252B27]">
                  Household characteristics (select all that apply)
                </p>

                <label className="flex items-start gap-3 p-3 rounded-xl border border-[#E3E8E3] hover:bg-[#F7F8F5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.household.hasChildren}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        household: { ...draft.household, hasChildren: e.target.checked },
                      })
                    }
                    className="mt-0.5 accent-[#245C48]"
                  />
                  <div>
                    <span className="text-sm font-medium text-[#252B27]">Children at home</span>
                    <p className="text-xs text-[#535E57]">
                      Adjusts outdoor play and afternoon outing guidance more conservatively.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-xl border border-[#E3E8E3] hover:bg-[#F7F8F5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.household.hasElderly}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        household: { ...draft.household, hasElderly: e.target.checked },
                      })
                    }
                    className="mt-0.5 accent-[#245C48]"
                  />
                  <div>
                    <span className="text-sm font-medium text-[#252B27]">Older adults (60+)</span>
                    <p className="text-xs text-[#535E57]">
                      Prioritizes gentler outdoor timing and indoor air comfort.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-xl border border-[#E3E8E3] hover:bg-[#F7F8F5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.household.hasRespiratorySensitive}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        household: {
                          ...draft.household,
                          hasRespiratorySensitive: e.target.checked,
                        },
                      })
                    }
                    className="mt-0.5 accent-[#245C48]"
                  />
                  <div>
                    <span className="text-sm font-medium text-[#252B27]">
                      Respiratory-sensitive member (optional)
                    </span>
                    <p className="text-xs text-[#535E57]">
                      Applies stricter environmental thresholds without collecting medical details.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-xl border border-[#E3E8E3] hover:bg-[#F7F8F5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.household.hasPets}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        household: { ...draft.household, hasPets: e.target.checked },
                      })
                    }
                    className="mt-0.5 accent-[#245C48]"
                  />
                  <div>
                    <span className="text-sm font-medium text-[#252B27]">Pets at home (optional)</span>
                    <p className="text-xs text-[#535E57]">
                      Helps tailor indoor dust and floor-cleaning tips.
                    </p>
                  </div>
                </label>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#EEF4EF] text-xs text-[#252B27]">
                <ShieldCheck className="w-4 h-4 text-[#245C48] shrink-0 mt-0.5" />
                <span>
                  Your household details are stored only in your browser&apos;s local storage for
                  this MVP and are never used for medical diagnosis.
                </span>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ['apartment', 'Apartment / Flat'],
                    ['house', 'Independent House'],
                  ] as [HomeType, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, home: { ...draft.home, homeType: val } })
                    }
                    className={`px-3.5 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                      draft.home.homeType === val
                        ? 'border-[#245C48] bg-[#EEF4EF] text-[#245C48]'
                        : 'border-[#E3E8E3] text-[#535E57]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 rounded-xl border border-[#E3E8E3] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.home.windowsFaceBusyRoad}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        home: { ...draft.home, windowsFaceBusyRoad: e.target.checked },
                      })
                    }
                    className="accent-[#245C48]"
                  />
                  <span className="text-sm text-[#252B27]">
                    Main windows face a busy road or intersection
                  </span>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-[#E3E8E3] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.home.hasExhaustVentilation}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        home: { ...draft.home, hasExhaustVentilation: e.target.checked },
                      })
                    }
                    className="accent-[#245C48]"
                  />
                  <span className="text-sm text-[#252B27]">
                    Kitchen has an exhaust fan / chimney venting outdoors
                  </span>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-[#E3E8E3] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.home.hasAirPurifier}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        home: { ...draft.home, hasAirPurifier: e.target.checked },
                      })
                    }
                    className="accent-[#245C48]"
                  />
                  <span className="text-sm text-[#252B27]">
                    We already own a HEPA air purifier
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#535E57] mb-1">
                  Primary cooking style
                </label>
                <select
                  value={draft.home.cookingFuelOrHabit}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      home: {
                        ...draft.home,
                        cookingFuelOrHabit: e.target.value as UserProfile['home']['cookingFuelOrHabit'],
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8E3] text-sm bg-white"
                >
                  <option value="gas_standard">Standard gas stove</option>
                  <option value="electric_induction">Electric / Induction</option>
                  <option value="high_smoke_frying">Frequent high-heat frying / tadka</option>
                  <option value="solid_fuel">Wood / coal / solid fuel</option>
                </select>
              </div>

              <div>
                <p className="text-xs font-medium text-[#535E57] mb-2">
                  Common indoor smoke/fragrance sources (optional)
                </p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['incense', 'Incense / Agarbatti'],
                      ['candles', 'Scented candles'],
                      ['mosquito_coils', 'Mosquito coils'],
                      ['tobacco', 'Indoor smoking'],
                    ] as const
                  ).map(([key, label]) => {
                    const active = draft.home.indoorSmokeSources.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleSmokeSource(key)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                          active
                            ? 'border-[#245C48] bg-[#EEF4EF] text-[#245C48]'
                            : 'border-[#E3E8E3] text-[#535E57]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-[#252B27] mb-2">
                  Budget for indoor air improvements
                </p>
                <div className="space-y-2">
                  {(
                    [
                      [
                        'zero_cost',
                        'Zero-cost only',
                        'Focus strictly on free habits, timing, and damp cleaning.',
                      ],
                      [
                        'low_cost',
                        'Low-cost (under ~$25)',
                        'Include weather-stripping, masks, and low-cost upgrades.',
                      ],
                      [
                        'moderate',
                        'Moderate budget',
                        'Include optional certified purifier upgrades when helpful.',
                      ],
                    ] as [BudgetLevel, string, string][]
                  ).map(([val, title, desc]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          preferences: { ...draft.preferences, budgetLevel: val },
                        })
                      }
                      className={`w-full p-3 rounded-xl border text-left transition-colors ${
                        draft.preferences.budgetLevel === val
                          ? 'border-[#245C48] bg-[#EEF4EF]'
                          : 'border-[#E3E8E3] hover:bg-[#F7F8F5]'
                      }`}
                    >
                      <div className="text-sm font-medium text-[#252B27]">{title}</div>
                      <div className="text-xs text-[#535E57]">{desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-3 p-3 rounded-xl border border-[#E3E8E3] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.routine.regularOutdoorErrands}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        routine: { ...draft.routine, regularOutdoorErrands: e.target.checked },
                      })
                    }
                    className="accent-[#245C48]"
                  />
                  <span className="text-sm text-[#252B27]">
                    I run regular daily outdoor errands (groceries, school pickup, etc.)
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-[#E3E8E3] bg-[#F7F8F5]">
          <button
            type="button"
            onClick={() => setOnboardingOpen(false)}
            className="text-xs font-medium text-[#535E57] hover:text-[#252B27]"
          >
            Skip for now
          </button>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#E3E8E3] bg-white text-sm font-medium text-[#252B27] hover:bg-[#F7F8F5]"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#245C48] text-white text-sm font-medium hover:bg-[#1C4A3A]"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#245C48] text-white text-sm font-medium hover:bg-[#1C4A3A]"
              >
                <Check className="w-4 h-4" />
                Save profile
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
