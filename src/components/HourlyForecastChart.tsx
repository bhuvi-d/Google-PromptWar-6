'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { AirQualityData } from '@/types/airwise';
import { findCurrentHourIndex } from '@/lib/air-quality/interpretation';

type ChartMetric = 'pm2_5' | 'pm10';

interface HourlyForecastChartProps {
  data: AirQualityData;
  hoursToShow?: number;
}

export function HourlyForecastChart({ data, hoursToShow = 24 }: HourlyForecastChartProps) {
  const [metric, setMetric] = useState<ChartMetric>('pm2_5');


  const currentIdx = findCurrentHourIndex(data.hourly, data.current.time);
  const start = Math.max(0, currentIdx);
  const chartData = data.hourly.slice(start, start + hoursToShow).map((pt, i) => ({
    hourLabel: pt.hourLabel,
    time: pt.time,
    pm2_5: pt.pm2_5,
    pm10: pt.pm10,
    us_aqi: pt.us_aqi,
    isCurrent: i === 0,
  }));

  const currentLabel = chartData[0]?.hourLabel;

  const metricLabel =
    metric === 'pm2_5'
      ? 'PM2.5 (µg/m³)'
      : 'PM10 (µg/m³)';

  if (chartData.length === 0) {
    return (
      <div className="p-6 rounded-2xl bg-white border border-[#E3E8E3] text-sm text-[#535E57]">
        Hourly forecast data is currently unavailable for this location.
      </div>
    );
  }

  return (
    <div className="p-5 rounded-2xl bg-white border border-[#D4E0D7] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#1A2320]">
            Next {chartData.length}-Hour Forecast
          </h3>
          <p className="text-xs text-[#3D5048]">
            Modeled hourly trend in {data.timezone} • Current hour ({currentLabel}) highlighted
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-[#F0F4F1] p-1 border border-[#D4E0D7]">
          {(
            [
              ['pm2_5', 'PM2.5'],
              ['pm10', 'PM10'],
            ] as [ChartMetric, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={metric === key}
              onClick={() => setMetric(key)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                metric === key
                  ? 'bg-[#1A5C40] text-white'
                  : 'text-[#3D5048] hover:text-[#1A2320]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="airwiseSageGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#1A5C40" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#0D7377" stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#D4E0D7" vertical={false} />
            <XAxis
              dataKey="hourLabel"
              tick={{ fontSize: 12, fill: '#3D5048' }}
              tickLine={false}
              axisLine={{ stroke: '#D4E0D7' }}
              interval={2}
            />
            <YAxis
              tick={{ fontSize: 12, fill: '#3D5048' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#D4E0D7',
                borderRadius: '14px',
                fontSize: '13px',
                color: '#1A2320',
                boxShadow: '0 4px 16px rgba(26,92,64,0.10)',
              }}
              formatter={(value: unknown) => [
                value !== null && value !== undefined ? `${value}` : 'Missing',
                metricLabel,
              ]}
              labelFormatter={(label) => `Hour: ${label} (modeled)`}
            />
            {currentLabel && (
              <ReferenceLine
                x={currentLabel}
                stroke="#D4961E"
                strokeWidth={2.5}
                strokeDasharray="4 4"
                label={{
                  value: 'Now',
                  position: 'top',
                  fill: '#1A2320',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              />
            )}
            <Area
              type="monotone"
              dataKey={metric}
              stroke="#1A5C40"
              strokeWidth={2.5}
              fill="url(#airwiseSageGradient)"
              connectNulls={false}
              activeDot={{ r: 6, fill: '#1A5C40', stroke: '#FFFFFF', strokeWidth: 2.5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
