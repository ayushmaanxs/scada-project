import React from 'react';
import { Check } from 'lucide-react';

export default function AppleStepper({ currentStep, setStep, canProceedToStep2, canProceedToStep3 }) {
  const steps = [
    { number: 1, label: 'Upload' },
    { number: 2, label: 'Join & Filter' },
    { number: 3, label: 'Download' },
  ];

  return (
    <div className="w-full max-w-[540px] mx-auto py-5 px-4 select-none">
      <div className="relative flex items-center justify-between">
        {/* Connecting Line Background */}
        <div className="absolute left-[24px] right-[24px] top-1/2 -translate-y-1/2 h-[1px] bg-[#d2d2d7] z-0" />

        {/* Progress Colored Line */}
        <div
          className="absolute left-[24px] top-1/2 -translate-y-1/2 h-[1.5px] bg-[#0071e3] transition-all duration-300 z-0"
          style={{
            width:
              currentStep === 1
                ? '0%'
                : currentStep === 2
                ? '50%'
                : 'calc(100% - 48px)',
          }}
        />

        {steps.map((s) => {
          const isCompleted = currentStep > s.number;
          const isActive = currentStep === s.number;
          const isClickable =
            s.number === 1 ||
            (s.number === 2 && canProceedToStep2) ||
            (s.number === 3 && canProceedToStep3);

          return (
            <button
              key={s.number}
              type="button"
              disabled={!isClickable}
              onClick={() => isClickable && setStep(s.number)}
              className={`relative z-10 flex flex-col items-center group transition-all focus:outline-none ${
                !isClickable ? 'cursor-default opacity-60' : 'cursor-pointer'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-semibold transition-all duration-200 border ${
                  isActive
                    ? 'bg-[#0071e3] text-white border-[#0071e3] shadow-sm ring-4 ring-[#0071e3]/15'
                    : isCompleted
                    ? 'bg-[#1d1d1f] text-white border-[#1d1d1f]'
                    : 'bg-white text-[#6e6e73] border-[#d2d2d7] group-hover:border-[#86868b]'
                }`}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : s.number}
              </div>

              <span
                className={`mt-2 text-[12px] sm:text-[13px] tracking-tight transition-colors ${
                  isActive
                    ? 'font-semibold text-[#1d1d1f]'
                    : isCompleted
                    ? 'font-medium text-[#1d1d1f]'
                    : 'font-normal text-[#86868b]'
                }`}
              >
                {s.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

