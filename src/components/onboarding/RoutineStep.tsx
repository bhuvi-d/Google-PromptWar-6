'use client';

import React from 'react';
import { CommuteType, Lifestyle, UserProfile } from '@/types/airwise';

interface RoutineStepProps {
  draft: UserProfile;
  onChange: (next: UserProfile) => void;
  onChangeCity: () => void;
}

const LIFESTYLE_OPTIONS: [Lifestyle, string][] = [
  ['working_professional', 'Working professional'],
  ['student', 'Student'],
  ['work_from_home', 'Work from home'],
  ['homemaker', 'Homemaker'],
  ['other', 'Other'],
];

/** Step 1 of onboarding: city summary, lifestyle, and daily schedule inputs. */
export function RoutineStep({ draft, onChange, onChangeCity }: RoutineStepProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#E5F2EB] border border-[#C8DDD1]">
        <div>
          <p className="text-xs font-medium text-[#3D5048]">Selected City</p>
          <p className="text-sm font-semibold text-[#1A2320]">
            {draft.location.name}, {draft.location.country}
          </p>
        </div>
        <button
          type="button"
          onClick={onChangeCity}
          className="text-xs font-medium text-[#1A5C40] underline underline-offset-2 hover:text-[#134832]"
        >
          Change city
        </button>
      </div>

      <fieldset>
        <legend className="block text-sm font-medium text-[#1A2320] mb-1.5">
          Primary daily rhythm
        </legend>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {LIFESTYLE_OPTIONS.map(([val, label]) => {
            const active = draft.lifestyle === val;
            return (
              <button
                key={val}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...draft, lifestyle: val })}
                className={`px-3 py-2 rounded-xl text-xs font-medium border text-left transition-colors ${
                  active
                    ? 'border-[#1A5C40] bg-[#E5F2EB] text-[#1A5C40]'
                    : 'border-[#D4E0D7] bg-white text-[#3D5048] hover:bg-[#F0F4F1]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label
            htmlFor="onboarding-wakeup"
            className="block text-xs font-medium text-[#3D5048] mb-1"
          >
            Wake-up time
          </label>
          <input
            id="onboarding-wakeup"
            type="time"
            value={draft.routine.wakeUpTime}
            onChange={(e) =>
              onChange({
                ...draft,
                routine: { ...draft.routine, wakeUpTime: e.target.value },
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-[#D4E0D7] text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="onboarding-work-start"
            className="block text-xs font-medium text-[#3D5048] mb-1"
          >
            Work / College start
          </label>
          <input
            id="onboarding-work-start"
            type="time"
            value={draft.routine.workStartTime}
            onChange={(e) =>
              onChange({
                ...draft,
                routine: { ...draft.routine, workStartTime: e.target.value },
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-[#D4E0D7] text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="onboarding-work-end"
            className="block text-xs font-medium text-[#3D5048] mb-1"
          >
            Work / College end
          </label>
          <input
            id="onboarding-work-end"
            type="time"
            value={draft.routine.workEndTime}
            onChange={(e) =>
              onChange({
                ...draft,
                routine: { ...draft.routine, workEndTime: e.target.value },
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-[#D4E0D7] text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="onboarding-commute-type"
            className="block text-xs font-medium text-[#3D5048] mb-1"
          >
            Commute type
          </label>
          <select
            id="onboarding-commute-type"
            value={draft.routine.commuteType}
            onChange={(e) =>
              onChange({
                ...draft,
                routine: {
                  ...draft.routine,
                  commuteType: e.target.value as CommuteType,
                },
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-[#D4E0D7] text-sm bg-white"
          >
            <option value="public_transit">Public transit (bus/metro)</option>
            <option value="walk">Walking</option>
            <option value="bicycle_two_wheeler">Bicycle / Two-wheeler</option>
            <option value="car_cab">Car / Cab</option>
            <option value="none">No commute</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="onboarding-commute-duration"
            className="block text-xs font-medium text-[#3D5048] mb-1"
          >
            One-way commute (minutes)
          </label>
          <input
            id="onboarding-commute-duration"
            type="number"
            min={0}
            max={240}
            value={draft.routine.commuteDurationMinutes}
            onChange={(e) =>
              onChange({
                ...draft,
                routine: {
                  ...draft.routine,
                  commuteDurationMinutes: Math.max(0, Number(e.target.value) || 0),
                },
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-[#D4E0D7] text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="onboarding-exercise-time"
            className="block text-xs font-medium text-[#3D5048] mb-1"
          >
            Usual outdoor exercise time
          </label>
          <input
            id="onboarding-exercise-time"
            type="time"
            value={draft.routine.outdoorExerciseTime}
            onChange={(e) =>
              onChange({
                ...draft,
                routine: { ...draft.routine, outdoorExerciseTime: e.target.value },
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-[#D4E0D7] text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="onboarding-exercise-duration"
            className="block text-xs font-medium text-[#3D5048] mb-1"
          >
            Outdoor exercise duration (min/day)
          </label>
          <input
            id="onboarding-exercise-duration"
            type="number"
            min={0}
            max={180}
            value={draft.routine.outdoorExerciseDurationMinutes}
            onChange={(e) =>
              onChange({
                ...draft,
                routine: {
                  ...draft.routine,
                  outdoorExerciseDurationMinutes: Math.max(0, Number(e.target.value) || 0),
                },
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-[#D4E0D7] text-sm"
          />
        </div>
      </div>
    </div>
  );
}
