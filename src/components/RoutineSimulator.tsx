'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, Scale, AlertCircle } from 'lucide-react';
import { AirQualityData } from '@/types/airwise';
import { findCurrentHourIndex } from '@/lib/air-quality/interpretation';
import { compareRoutines } from '@/lib/simulator/exposure';

interface RoutineSimulatorProps {
  data: AirQualityData;
}

type ScenarioPreset = 'exercise_indoor' | 'shift_hour' | 'commute_transit' | 'custom';

export function RoutineSimulator({ data }: RoutineSimulatorProps) {
  const startIdx = Math.max(0, findCurrentHourIndex(data.hourly, data.current.time));

  const upcomingHours = useMemo(
    () =>
      data.hourly.slice(startIdx, startIdx + 24).map((pt, offset) => ({
        index: startIdx + offset,
        hourLabel: pt.hourLabel,
        pm2_5: pt.pm2_5,
      })),
    [data.hourly, startIdx]
  );

  const cleanestIdx = useMemo(() => {
    let best = upcomingHours[0]?.index ?? 0;
    let bestVal = Infinity;
    for (const h of upcomingHours) {
      if (h.pm2_5 !== null && h.pm2_5 < bestVal) {
        bestVal = h.pm2_5;
        best = h.index;
      }
    }
    return best;
  }, [upcomingHours]);

  const [preset, setPreset] = useState<ScenarioPreset>('exercise_indoor');
  const [origHourIdx, setOrigHourIdx] = useState<number>(startIdx);
  const [origMinutes, setOrigMinutes] = useState<number>(45);
  const [altHourIdx, setAltHourIdx] = useState<number>(cleanestIdx);
  const [altMinutes, setAltMinutes] = useState<number>(45);
  const [altIndoor, setAltIndoor] = useState<boolean>(true);

  const applyPreset = (next: ScenarioPreset) => {
    setPreset(next);
    if (next === 'exercise_indoor') {
      setOrigHourIdx(startIdx);
      setOrigMinutes(45);
      setAltIndoor(true);
      setAltMinutes(45);
    } else if (next === 'shift_hour') {
      setOrigHourIdx(startIdx);
      setOrigMinutes(45);
      setAltIndoor(false);
      setAltHourIdx(cleanestIdx);
      setAltMinutes(45);
    } else if (next === 'commute_transit') {
      setOrigHourIdx(startIdx);
      setOrigMinutes(35);
      setAltIndoor(false);
      setAltHourIdx(startIdx);
      setAltMinutes(10); // shorter outdoor walk to transit vs 35 min full walk
    }
  };

  const result = useMemo(() => {
    const origHour = data.hourly[origHourIdx]?.hourLabel ?? 'Current hour';
    const altHour = data.hourly[altHourIdx]?.hourLabel ?? 'Cleaner hour';

    const origLabel = `Outdoor at ${origHour} (${origMinutes} min)`;
    const altLabel = altIndoor
      ? `Indoor alternative (${altMinutes} min)`
      : `Outdoor at ${altHour} (${altMinutes} min)`;

    return compareRoutines(
      origLabel,
      [
        {
          label: origLabel,
          hourIndex: origHourIdx,
          durationHours: origMinutes / 60,
          isIndoor: false,
        },
      ],
      altLabel,
      [
        {
          label: altLabel,
          hourIndex: altHourIdx,
          durationHours: altMinutes / 60,
          isIndoor: altIndoor,
        },
      ],
      data.hourly
    );
  }, [data.hourly, origHourIdx, origMinutes, altHourIdx, altMinutes, altIndoor]);

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E3E8E3] space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#245C48] uppercase tracking-wide mb-1">
            <Scale className="w-3.5 h-3.5" />
            What If I Change This?
          </div>
          <h3 className="text-lg font-semibold text-[#252B27]">Routine Comparison Simulator</h3>
          <p className="text-xs text-[#535E57]">
            Compare modeled outdoor PM2.5 exposure opportunity (PM2.5 × outdoor hours) between
            your usual routine and an alternative.
          </p>
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['exercise_indoor', 'Outdoor jog vs Indoor workout'],
            ['shift_hour', 'Current hour vs Cleanest forecast hour'],
            ['commute_transit', '35-min walk commute vs 10-min walk + transit'],
            ['custom', 'Custom comparison'],
          ] as [ScenarioPreset, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => applyPreset(key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              preset === key
                ? 'bg-[#245C48] text-white border-[#245C48]'
                : 'bg-[#F7F8F5] text-[#535E57] border-[#E3E8E3] hover:border-[#245C48]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-[#F7F8F5] border border-[#E3E8E3] space-y-3">
          <p className="text-xs font-semibold text-[#252B27] uppercase tracking-wide">
            Original Routine (Outdoors)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="orig-forecast-hour" className="block text-xs text-[#535E57] mb-1">Forecast hour</label>
              <select
                id="orig-forecast-hour"
                value={origHourIdx}
                onChange={(e) => {
                  setPreset('custom');
                  setOrigHourIdx(Number(e.target.value));
                }}
                className="w-full px-2.5 py-2 rounded-lg border border-[#E3E8E3] bg-white text-xs"
              >
                {upcomingHours.map((h) => (
                  <option key={h.index} value={h.index}>
                    {h.hourLabel} ({h.pm2_5 !== null ? `${h.pm2_5} µg/m³` : 'N/A'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="orig-outdoor-minutes" className="block text-xs text-[#535E57] mb-1">Outdoor minutes</label>
              <input
                id="orig-outdoor-minutes"
                type="number"
                min={0}
                max={300}
                value={origMinutes}
                onChange={(e) => {
                  setPreset('custom');
                  setOrigMinutes(Math.max(0, Number(e.target.value) || 0));
                }}
                className="w-full px-2.5 py-2 rounded-lg border border-[#E3E8E3] bg-white text-xs"
              />
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#EEF4EF]/60 border border-[#DDE9DF] space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#245C48] uppercase tracking-wide">
              Proposed Alternative
            </p>
            <label className="inline-flex items-center gap-1.5 text-xs text-[#252B27] cursor-pointer">
              <input
                type="checkbox"
                checked={altIndoor}
                onChange={(e) => {
                  setPreset('custom');
                  setAltIndoor(e.target.checked);
                }}
                className="accent-[#245C48]"
              />
              Move indoors
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="alt-forecast-hour" className="block text-xs text-[#535E57] mb-1">Forecast hour</label>
              <select
                id="alt-forecast-hour"
                value={altHourIdx}
                disabled={altIndoor}
                onChange={(e) => {
                  setPreset('custom');
                  setAltHourIdx(Number(e.target.value));
                }}
                className="w-full px-2.5 py-2 rounded-lg border border-[#E3E8E3] bg-white text-xs disabled:opacity-50"
              >
                {upcomingHours.map((h) => (
                  <option key={h.index} value={h.index}>
                    {h.hourLabel} ({h.pm2_5 !== null ? `${h.pm2_5} µg/m³` : 'N/A'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="alt-minutes" className="block text-xs text-[#535E57] mb-1">
                {altIndoor ? 'Indoor minutes' : 'Outdoor minutes'}
              </label>
              <input
                id="alt-minutes"
                type="number"
                min={0}
                max={300}
                value={altMinutes}
                onChange={(e) => {
                  setPreset('custom');
                  setAltMinutes(Math.max(0, Number(e.target.value) || 0));
                }}
                className="w-full px-2.5 py-2 rounded-lg border border-[#E3E8E3] bg-white text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      {!result.valid ? (
        <div className="flex items-start gap-2.5 p-4 rounded-xl bg-[#FDF7EA] border border-[#E8B75A]/50 text-xs text-[#252B27]">
          <AlertCircle className="w-4 h-4 text-[#B84A39] shrink-0 mt-0.5" />
          <span>{result.errorMessage}</span>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-[#F7F8F5] border border-[#E3E8E3] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div className="p-3 rounded-xl bg-white border border-[#E3E8E3]">
              <p className="text-[11px] text-[#535E57]">Original Exposure Proxy</p>
              <p className="text-xl font-semibold text-[#252B27]">
                {result.originalProxy}{' '}
                <span className="text-xs font-normal text-[#535E57]">µg/m³·hr</span>
              </p>
            </div>

            <div className="p-3 rounded-xl bg-white border border-[#DDE9DF]">
              <p className="text-[11px] text-[#535E57]">Alternative Exposure Proxy</p>
              <p className="text-xl font-semibold text-[#245C48]">
                {result.alternativeProxy}{' '}
                <span className="text-xs font-normal text-[#535E57]">µg/m³·hr</span>
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#EEF4EF] border border-[#DDE9DF]">
              <p className="text-[11px] text-[#245C48] font-medium">Difference</p>
              <p className="text-xl font-semibold text-[#245C48] flex items-center gap-1.5">
                <ArrowRight className="w-4 h-4" />
                {result.absoluteDifference !== null && result.absoluteDifference > 0 ? '+' : ''}
                {result.absoluteDifference} µg/m³·hr
                {result.relativePercentDifference !== null && (
                  <span className="text-xs font-medium">
                    ({result.relativePercentDifference > 0 ? '+' : ''}
                    {result.relativePercentDifference}%)
                  </span>
                )}
              </p>
            </div>
          </div>

          <p className="text-sm text-[#252B27]">{result.explanation}</p>

          <ul className="space-y-1 text-[11px] text-[#717D75] list-disc pl-4">
            {result.limitations.map((lim) => (
              <li key={lim}>{lim}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
