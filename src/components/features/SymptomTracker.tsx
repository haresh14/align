'use client';

import { useLogStore } from '@/hooks/useLogStore';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// In a real app, this list could be fetched from user preferences in Supabase
const COMMON_SYMPTOMS = ['Headache', 'Brain Fog', 'Anxiety', 'Fatigue', 'Back Pain'];
const SEVERITIES = ['none', 'mild', 'moderate', 'severe'] as const;

export default function SymptomTracker() {
  const { symptoms, setSymptom } = useLogStore();

  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
        Symptoms
      </h2>
      <div className="space-y-3">
        {COMMON_SYMPTOMS.map((symptom) => {
          // Default to 'none' if the symptom isn't in our Zustand store yet
          const currentSeverity = symptoms[symptom] || 'none';

          return (
            <div key={symptom} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900 rounded-2xl">
              <span className="font-medium text-slate-700 dark:text-slate-300 w-1/3">
                {symptom}
              </span>
              
              <div className="flex gap-1 w-2/3">
                {SEVERITIES.map((severity) => {
                  const isSelected = currentSeverity === severity;
                  return (
                    <button
                      key={`${symptom}-${severity}`}
                      onClick={() => setSymptom(symptom, severity)}
                      className={cn(
                        "flex-1 py-2 text-xs font-semibold rounded-lg capitalize transition-all active:scale-95",
                        isSelected && severity === 'none' && "bg-slate-300 text-slate-800 dark:bg-slate-700 dark:text-white",
                        isSelected && severity === 'mild' && "bg-amber-200 text-amber-900",
                        isSelected && severity === 'moderate' && "bg-orange-400 text-white",
                        isSelected && severity === 'severe' && "bg-rose-500 text-white",
                        !isSelected && "bg-transparent text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                      )}
                    >
                      {severity === 'none' ? '-' : severity}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}