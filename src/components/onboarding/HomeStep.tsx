'use client';

import React from 'react';
import { HomeType, UserProfile } from '@/types/airwise';

interface HomeStepProps {
  draft: UserProfile;
  onChange: (next: UserProfile) => void;
}

type SmokeSource = 'incense' | 'candles' | 'tobacco' | 'mosquito_coils';

const HOME_TYPES: [HomeType, string][] = [
  ['apartment', 'Apartment / Flat'],
  ['house', 'Independent House'],
];

const HOME_TOGGLES: Array<{
  key: 'windowsFaceBusyRoad' | 'hasExhaustVentilation' | 'hasAirPurifier';
  label: string;
}> = [
  { key: 'windowsFaceBusyRoad', label: 'Main windows face a busy road or intersection' },
  { key: 'hasExhaustVentilation', label: 'Kitchen has an exhaust fan / chimney venting outdoors' },
  { key: 'hasAirPurifier', label: 'We already own a HEPA air purifier' },
];

const SMOKE_SOURCES: ReadonlyArray<[SmokeSource, string]> = [
  ['incense', 'Incense / Agarbatti'],
  ['candles', 'Scented candles'],
  ['mosquito_coils', 'Mosquito coils'],
  ['tobacco', 'Indoor smoking'],
];

/** Step 3 of onboarding: home structure, ventilation, cooking style, and smoke sources. */
export function HomeStep({ draft, onChange }: HomeStepProps) {
  const toggleSmokeSource = (source: SmokeSource) => {
    const current = draft.home.indoorSmokeSources.filter((s) => s !== 'none');
    const exists = current.includes(source);
    const next = exists ? current.filter((s) => s !== source) : [...current, source];
    onChange({
      ...draft,
      home: {
        ...draft.home,
        indoorSmokeSources: next.length > 0 ? next : ['none'],
      },
    });
  };

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="sr-only">Home type</legend>
        <div className="grid grid-cols-2 gap-3">
          {HOME_TYPES.map(([val, label]) => {
            const active = draft.home.homeType === val;
            return (
              <button
                key={val}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...draft, home: { ...draft.home, homeType: val } })}
                className={`px-3.5 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                  active
                    ? 'border-[#1A5C40] bg-[#E5F2EB] text-[#1A5C40]'
                    : 'border-[#D4E0D7] text-[#3D5048]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-2">
        {HOME_TOGGLES.map(({ key, label }) => (
          <label
            key={key}
            className="flex items-center gap-3 p-3 rounded-xl border border-[#D4E0D7] cursor-pointer"
          >
            <input
              type="checkbox"
              checked={draft.home[key]}
              onChange={(e) =>
                onChange({
                  ...draft,
                  home: { ...draft.home, [key]: e.target.checked },
                })
              }
              className="accent-[#1A5C40]"
            />
            <span className="text-sm text-[#1A2320]">{label}</span>
          </label>
        ))}
      </div>

      <div>
        <label
          htmlFor="onboarding-cooking-style"
          className="block text-xs font-medium text-[#3D5048] mb-1"
        >
          Primary cooking style
        </label>
        <select
          id="onboarding-cooking-style"
          value={draft.home.cookingFuelOrHabit}
          onChange={(e) =>
            onChange({
              ...draft,
              home: {
                ...draft.home,
                cookingFuelOrHabit: e.target.value as UserProfile['home']['cookingFuelOrHabit'],
              },
            })
          }
          className="w-full px-3 py-2 rounded-xl border border-[#D4E0D7] text-sm bg-white"
        >
          <option value="gas_standard">Standard gas stove</option>
          <option value="electric_induction">Electric / Induction</option>
          <option value="high_smoke_frying">Frequent high-heat frying / tadka</option>
          <option value="solid_fuel">Wood / coal / solid fuel</option>
        </select>
      </div>

      <fieldset>
        <legend className="text-xs font-medium text-[#3D5048] mb-2">
          Common indoor smoke/fragrance sources (optional)
        </legend>
        <div className="flex flex-wrap gap-2">
          {SMOKE_SOURCES.map(([key, label]) => {
            const active = draft.home.indoorSmokeSources.includes(key);
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => toggleSmokeSource(key)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  active
                    ? 'border-[#1A5C40] bg-[#E5F2EB] text-[#1A5C40]'
                    : 'border-[#D4E0D7] text-[#3D5048]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
