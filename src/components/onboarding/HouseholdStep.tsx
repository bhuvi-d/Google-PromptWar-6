'use client';

import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { UserProfile } from '@/types/airwise';

interface HouseholdStepProps {
  draft: UserProfile;
  onChange: (next: UserProfile) => void;
}

const HOUSEHOLD_FLAGS: Array<{
  key: 'hasChildren' | 'hasElderly' | 'hasRespiratorySensitive' | 'hasPets';
  title: string;
  description: string;
}> = [
  {
    key: 'hasChildren',
    title: 'Children at home',
    description: 'Adjusts outdoor play and afternoon outing guidance more conservatively.',
  },
  {
    key: 'hasElderly',
    title: 'Older adults (60+)',
    description: 'Prioritizes gentler outdoor timing and indoor air comfort.',
  },
  {
    key: 'hasRespiratorySensitive',
    title: 'Respiratory-sensitive member (optional)',
    description: 'Applies stricter environmental thresholds without collecting medical details.',
  },
  {
    key: 'hasPets',
    title: 'Pets at home (optional)',
    description: 'Helps tailor indoor dust and floor-cleaning tips.',
  },
];

/** Step 2 of onboarding: household size and optional sensitivity flags. */
export function HouseholdStep({ draft, onChange }: HouseholdStepProps) {
  return (
    <div className="space-y-4">
      <div>
        <label
          htmlFor="onboarding-household-count"
          className="block text-sm font-medium text-[#1A2320] mb-1"
        >
          Number of people in your household
        </label>
        <input
          id="onboarding-household-count"
          type="number"
          min={1}
          max={20}
          value={draft.household.membersCount}
          onChange={(e) =>
            onChange({
              ...draft,
              household: {
                ...draft.household,
                membersCount: Math.max(1, Number(e.target.value) || 1),
              },
            })
          }
          className="w-28 px-3 py-2 rounded-xl border border-[#D4E0D7] text-sm"
        />
      </div>

      <fieldset className="space-y-2.5">
        <legend className="text-sm font-medium text-[#1A2320]">
          Household characteristics (select all that apply)
        </legend>

        {HOUSEHOLD_FLAGS.map(({ key, title, description }) => (
          <label
            key={key}
            className="flex items-start gap-3 p-3 rounded-xl border border-[#D4E0D7] hover:bg-[#F0F4F1] cursor-pointer"
          >
            <input
              type="checkbox"
              checked={draft.household[key]}
              onChange={(e) =>
                onChange({
                  ...draft,
                  household: { ...draft.household, [key]: e.target.checked },
                })
              }
              className="mt-0.5 accent-[#1A5C40]"
            />
            <div>
              <span className="text-sm font-medium text-[#1A2320]">{title}</span>
              <p className="text-xs text-[#3D5048]">{description}</p>
            </div>
          </label>
        ))}
      </fieldset>

      <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#E5F2EB] text-xs text-[#1A2320]">
        <ShieldCheck className="w-4 h-4 text-[#1A5C40] shrink-0 mt-0.5" />
        <span>
          Your household details are stored only in your browser&apos;s local storage for this MVP
          and are never used for medical diagnosis.
        </span>
      </div>
    </div>
  );
}
