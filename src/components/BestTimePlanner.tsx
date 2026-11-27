'use client';

import React, { useState } from 'react';
import { Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { AirQualityData, BestTimeActivity } from '@/types/airwise';
import { useAirwise } from '@/context/AirwiseContext';
import { planBestTimeTo } from '@/lib/forecast/best-time';

const ACTIVITIES: Array<{ id: BestTimeActivity; label: string }> = [
  { id: 'walk', label: 'Best time for a walk?' },
  { id: 'outdoor_exercise', label: 'Best time for outdoor exercise?' },
  { id: 'ventilate_home', label: 'Best time to ventilate my home?' },
  { id: 'errands', label: 'Best time to run errands?' },
  { id: 'children_outside', label: 'Take children outside?' },
  { id: 'cycling_commute', label: 'Best time for cycling / commuting?' },
];

export function BestTimePlanner({ data }: { data: AirQualityData }) {
  const { profile } = useAirwise();
  const [selected, setSelected] = useState<BestTimeActivity>('walk');

  const result = planBestTimeTo(selected, data.hourly, data.current.time, profile);

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E3E8E3] space-y-4">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#245C48] uppercase tracking-wide mb-1">
          <Clock className="w-3.5 h-3.5" />
          Best Time To...
        </div>
        <h3 className="text-lg font-semibold text-[#252B27]">Hourly Activity Window Planner</h3>
        <p className="text-xs text-[#535E57]">
          Ranks upcoming daytime hours using actual Open-Meteo PM2.5 forecasts.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {ACTIVITIES.map((act) => (
          <button
            key={act.id}
            type="button"
            aria-pressed={selected === act.id}
            onClick={() => setSelected(act.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              selected === act.id
                ? 'bg-[#1A5C40] text-white border-[#1A5C40]'
                : 'bg-[#F0F4F1] text-[#3D5048] border-[#D4E0D7] hover:border-[#1A5C40]'
            }`}
          >
            {act.label}
          </button>
        ))}
      </div>

      <div
        className={`p-4 rounded-xl border ${
          result.hasFavorableWindow
            ? 'bg-[#EEF4EF] border-[#DDE9DF]'
            : 'bg-[#FDF7EA] border-[#E8B75A]/60'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {result.hasFavorableWindow ? (
            <CheckCircle2 className="w-5 h-5 text-[#245C48] shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-[#B84A39] shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#252B27]">{result.headline}</p>
            <p className="text-xs text-[#535E57] leading-relaxed">{result.explanation}</p>
            <p className="text-xs text-[#252B27] pt-1">
              <span className="font-medium">Indoor alternative:</span> {result.indoorAlternative}
            </p>
          </div>
        </div>
      </div>

      {result.topWindows.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {result.topWindows.map((win) => (
            <div
              key={win.time}
              className="p-3.5 rounded-xl bg-[#F7F8F5] border border-[#E3E8E3] space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#245C48]">Rank #{win.rank}</span>
                <span className="text-sm font-semibold text-[#252B27]">{win.hourLabel}</span>
              </div>
              <p className="text-xs text-[#252B27] font-mono">
                PM2.5: {win.pm2_5 !== null ? `${win.pm2_5} µg/m³` : 'N/A'}
              </p>
              <p className="text-[11px] text-[#535E57] leading-snug">{win.reason}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
