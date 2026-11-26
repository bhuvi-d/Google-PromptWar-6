'use client';

import React from 'react';
import { useAirwise } from '@/context/AirwiseContext';
import { HourlyForecastChart } from '@/components/HourlyForecastChart';
import { BestTimePlanner } from '@/components/BestTimePlanner';
import { RoutineSimulator } from '@/components/RoutineSimulator';

export default function ForecastPage() {
  const { airQuality, loading } = useAirwise();

  if (loading && !airQuality) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-64 rounded-2xl bg-white border border-[#E3E8E3]" />
        <div className="h-56 rounded-2xl bg-white border border-[#E3E8E3]" />
      </div>
    );
  }

  if (!airQuality) {
    return (
      <div className="p-8 rounded-2xl bg-white border border-[#E3E8E3] text-center text-sm text-[#535E57]">
        Forecast data is temporarily unavailable. Use the retry button in the header to try again.
      </div>
    );
  }

  const pollutants = [
    { label: 'PM2.5', value: airQuality.current.pm2_5, unit: 'µg/m³' },
    { label: 'PM10', value: airQuality.current.pm10, unit: 'µg/m³' },
    { label: 'NO₂ (Nitrogen dioxide)', value: airQuality.current.nitrogen_dioxide, unit: 'µg/m³' },
    { label: 'O₃ (Ozone)', value: airQuality.current.ozone, unit: 'µg/m³' },
    { label: 'SO₂ (Sulphur dioxide)', value: airQuality.current.sulphur_dioxide, unit: 'µg/m³' },
    { label: 'CO (Carbon monoxide)', value: airQuality.current.carbon_monoxide, unit: 'µg/m³' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-[#252B27] tracking-tight">
          Forecast & Routine Planner — {airQuality.location.name}
        </h1>
        <p className="text-xs sm:text-sm text-[#535E57]">
          Explore 36-hour modeled pollutant trends, find comparatively lower-pollution windows, and
          simulate routine changes.
        </p>
      </div>

      <HourlyForecastChart data={airQuality} hoursToShow={36} />

      {/* Pollutant Breakdown */}
      <section className="p-5 rounded-2xl bg-white border border-[#E3E8E3] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#252B27]">
            Current Modeled Pollutant Concentrations
          </h2>
          <span className="text-[11px] text-[#717D75]">
            Missing fields are shown as Unavailable (never invented)
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {pollutants.map((p) => (
            <div
              key={p.label}
              className="p-3.5 rounded-xl bg-[#F7F8F5] border border-[#E3E8E3]/80"
            >
              <p className="text-xs text-[#535E57]">{p.label}</p>
              <p className="text-lg font-semibold text-[#252B27] mt-0.5">
                {p.value !== null ? (
                  <>
                    {p.value} <span className="text-xs font-normal text-[#535E57]">{p.unit}</span>
                  </>
                ) : (
                  <span className="text-sm font-normal text-[#717D75]">Unavailable</span>
                )}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Best Time To... */}
      <BestTimePlanner data={airQuality} />

      {/* What If I Change This? */}
      <div id="simulator">
        <RoutineSimulator data={airQuality} />
      </div>
    </div>
  );
}
