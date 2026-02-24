'use client';

import { useLogStore } from '@/hooks/useLogStore';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Frown, Meh, Smile, Zap } from 'lucide-react';

// Utility for merging Tailwind classes cleanly
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function MoodEnergySelector() {
  const { metrics, setMetric } = useLogStore();

  const moodLevels = [
    { value: 1, icon: Frown, label: 'Awful' },
    { value: 2, icon: Meh, label: 'Bad' },
    { value: 3, icon: Meh, label: 'Okay' }, // You can swap icons as needed
    { value: 4, icon: Smile, label: 'Good' },
    { value: 5, icon: Smile, label: 'Great' },
  ];

  return (
    <div className="space-y-6">
      {/* Mood Section */}
      <section>
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-3">
          How is your mood?
        </h2>
        <div className="flex justify-between gap-2">
          {moodLevels.map((level) => {
            const isSelected = metrics.mood === level.value;
            const Icon = level.icon;
            
            return (
              <button
                key={`mood-${level.value}`}
                onClick={() => setMetric('mood', level.value)}
                className={cn(
                  "flex-1 flex flex-col items-center justify-center py-3 rounded-2xl transition-all active:scale-95",
                  isSelected 
                    ? "bg-teal-400 text-white shadow-md" 
                    : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                )}
              >
                <Icon size={28} className="mb-1" />
                <span className="text-xs font-medium">{level.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Energy Section */}
      <section>
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-3">
          Energy Level
        </h2>
        <div className="flex justify-between gap-2">
          {[1, 2, 3, 4, 5].map((level) => {
            const isSelected = metrics.energy === level;
            return (
              <button
                key={`energy-${level}`}
                onClick={() => setMetric('energy', level)}
                className={cn(
                  "flex-1 py-4 rounded-2xl text-lg font-bold transition-all active:scale-95 flex items-center justify-center gap-1",
                  isSelected 
                    ? "bg-teal-400 text-white shadow-md" 
                    : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                )}
              >
                {isSelected && <Zap size={16} fill="currentColor" />}
                {level}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}