import { create } from 'zustand';
import { format } from 'date-fns';
import { DailyLog } from '@/types';

interface LogState {
  logDate: string;
  metrics: DailyLog['metrics'];
  symptoms: DailyLog['symptoms'];
  notes: string;

  setLogDate: (date: string) => void;
  setMetric: (key: string, value: string | number) => void;
  setSymptom: (symptom: string, severity: 'none' | 'mild' | 'moderate' | 'severe') => void;
  setNotes: (notes: string) => void;
  resetLog: () => void;
  // NEW: Action to populate the store from the database
  hydrateLog: (data: Partial<LogState>) => void; 
}

const getToday = () => format(new Date(), 'yyyy-MM-dd');

export const useLogStore = create<LogState>((set) => ({
  logDate: getToday(),
  metrics: {},
  symptoms: {},
  notes: '',

  setLogDate: (date) => set({ logDate: date }),
  
  setMetric: (key, value) => 
    set((state) => ({ metrics: { ...state.metrics, [key]: value } })),

  setSymptom: (symptom, severity) =>
    set((state) => {
      const newSymptoms = { ...state.symptoms };
      if (severity === 'none') delete newSymptoms[symptom];
      else newSymptoms[symptom] = severity;
      return { symptoms: newSymptoms };
    }),

  setNotes: (notes) => set({ notes }),

  resetLog: () => set({ logDate: getToday(), metrics: {}, symptoms: {}, notes: '' }),

  // NEW: Merges incoming database data into our local state
  hydrateLog: (data) => set((state) => ({ ...state, ...data }))
}));