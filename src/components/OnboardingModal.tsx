'use client';

import React, { useEffect, useState } from 'react';
import { X, Check, ChevronRight, ChevronLeft } from 'lucide-react';
import { UserProfile } from '@/types/airwise';
import { useAirwise } from '@/context/AirwiseContext';
import { RoutineStep } from '@/components/onboarding/RoutineStep';
import { HouseholdStep } from '@/components/onboarding/HouseholdStep';
import { HomeStep } from '@/components/onboarding/HomeStep';
import { PreferencesStep } from '@/components/onboarding/PreferencesStep';

const STEPS = ['Lifestyle & Routine', 'Household', 'Home & Air', 'Budget & Preferences'];

/** Multi-step personalization modal backed by localStorage profile state. */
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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSave = () => {
    onSave({
      ...draft,
      onboardingCompleted: true,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-[#D4E0D7] shadow-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#D4E0D7] bg-[#F0F4F1]">
          <div>
            <h2 id="onboarding-modal-title" className="text-lg font-semibold text-[#1A2320]">
              Personalize your household profile
            </h2>
            <p className="text-xs text-[#3D5048]">
              Step {step + 1} of {STEPS.length}: {STEPS[step]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#3D5048] hover:bg-[#C8DDD1]/60 transition-colors"
            aria-label="Close personalization"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 px-6 pt-3" role="tablist" aria-label="Onboarding steps">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={idx === step}
              onClick={() => setStep(idx)}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? 'bg-[#1A5C40]' : 'bg-[#C8DDD1]'
              }`}
              aria-label={`Go to ${label}`}
            />
          ))}
        </div>

        <div className="p-6 space-y-5 max-h-[68vh] overflow-y-auto">
          {step === 0 && (
            <RoutineStep draft={draft} onChange={setDraft} onChangeCity={onChangeCity} />
          )}
          {step === 1 && <HouseholdStep draft={draft} onChange={setDraft} />}
          {step === 2 && <HomeStep draft={draft} onChange={setDraft} />}
          {step === 3 && <PreferencesStep draft={draft} onChange={setDraft} />}
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-[#D4E0D7] bg-[#F0F4F1]">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-[#3D5048] hover:text-[#1A2320]"
          >
            Skip for now
          </button>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#D4E0D7] bg-white text-sm font-medium text-[#1A2320] hover:bg-[#F0F4F1]"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#1A5C40] text-white text-sm font-medium hover:bg-[#134832]"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1A5C40] text-white text-sm font-medium hover:bg-[#134832]"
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
