'use client';

import React from 'react';
import { BudgetLevel, UserProfile } from '@/types/airwise';

interface PreferencesStepProps {
  draft: UserProfile;
  onChange: (next: UserProfile) => void;
}

const BUDGET_OPTIONS: [BudgetLevel, string, string][] = [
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
];

/** Step 4 of onboarding: improvement budget level and outdoor errand habits. */
export function PreferencesStep({ draft, onChange }: PreferencesStepProps) {
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="text-sm font-medium text-[#1A2320] mb-2">
          Budget for indoor air improvements
        </legend>
        <div className="space-y-2">
          {BUDGET_OPTIONS.map(([val, title, desc]) => {
            const active = draft.preferences.budgetLevel === val;
            return (
              <button
                key={val}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChange({
                    ...draft,
                    preferences: { ...draft.preferences, budgetLevel: val },
                  })
                }
                className={`w-full p-3 rounded-xl border text-left transition-colors ${
                  active
                    ? 'border-[#1A5C40] bg-[#E5F2EB]'
                    : 'border-[#D4E0D7] hover:bg-[#F0F4F1]'
                }`}
              >
                <div className="text-sm font-medium text-[#1A2320]">{title}</div>
                <div className="text-xs text-[#3D5048]">{desc}</div>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label className="flex items-center gap-3 p-3 rounded-xl border border-[#D4E0D7] cursor-pointer">
          <input
            type="checkbox"
            checked={draft.routine.regularOutdoorErrands}
            onChange={(e) =>
              onChange({
                ...draft,
                routine: { ...draft.routine, regularOutdoorErrands: e.target.checked },
              })
            }
            className="accent-[#1A5C40]"
          />
          <span className="text-sm text-[#1A2320]">
            I run regular daily outdoor errands (groceries, school pickup, etc.)
          </span>
        </label>
      </div>
    </div>
  );
}
