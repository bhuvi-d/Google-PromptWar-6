'use client';

import React from 'react';
import { CheckCircle2, Circle, Clock, Info, Sparkles } from 'lucide-react';
import { Recommendation } from '@/types/airwise';
import { useAirwise } from '@/context/AirwiseContext';

interface RecommendationCardProps {
  recommendation: Recommendation;
}

export function RecommendationCard({ recommendation }: RecommendationCardProps) {
  const { isActionCompletedToday, toggleActionCompleted } = useAirwise();
  const completed = isActionCompletedToday(recommendation.id);

  return (
    <div
      className={`p-5 rounded-2xl border transition-colors ${
        completed
          ? 'bg-[#E5F2EB]/70 border-[#1A5C40]/30'
          : 'bg-white border-[#D4E0D7]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                recommendation.difficultyOrCost === 'Free'
                  ? 'bg-[#C8DDD1] text-[#1A5C40]'
                  : recommendation.difficultyOrCost === 'Low cost'
                    ? 'bg-[#FEF7E5] text-[#915F0A]'
                    : 'bg-[#F0F4F1] text-[#3D5048] border border-[#D4E0D7]'
              }`}
            >
              {recommendation.difficultyOrCost}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-[#3D5048]">
              <Clock className="w-3.5 h-3.5 text-[#1A5C40]" />
              {recommendation.when}
            </span>
          </div>

          <h4 className="text-base font-semibold text-[#1A2320]">{recommendation.title}</h4>
        </div>

        <button
          type="button"
          aria-pressed={completed}
          aria-label={`${completed ? 'Mark incomplete:' : 'Mark completed:'} ${recommendation.title}`}
          onClick={() => toggleActionCompleted(recommendation)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors shrink-0 ${
            completed
              ? 'bg-[#1A5C40] text-white border-[#1A5C40]'
              : 'bg-white text-[#1A2320] border-[#D4E0D7] hover:border-[#1A5C40]'
          }`}
        >
          {completed ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              Done today
            </>
          ) : (
            <>
              <Circle className="w-3.5 h-3.5" />
              Mark done
            </>
          )}
        </button>
      </div>

      <p className="mt-2.5 text-sm text-[#252B27] leading-relaxed">{recommendation.what}</p>

      <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <div className="p-3 rounded-xl bg-[#F7F8F5] border border-[#E3E8E3]/80">
          <div className="flex items-center gap-1.5 font-semibold text-[#245C48] mb-1">
            <Info className="w-3.5 h-3.5" />
            Why this matters
          </div>
          <p className="text-[#535E57] leading-relaxed">{recommendation.why}</p>
        </div>

        <div className="p-3 rounded-xl bg-[#F7F8F5] border border-[#E3E8E3]/80">
          <div className="flex items-center gap-1.5 font-semibold text-[#245C48] mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            Expected impact
          </div>
          <p className="text-[#535E57] leading-relaxed">{recommendation.expectedBenefit}</p>
        </div>
      </div>

      <p className="mt-3 text-xs text-[#535E57]">
        <span className="font-medium text-[#252B27]">If this doesn&apos;t fit:</span>{' '}
        {recommendation.alternative}
      </p>
    </div>
  );
}
