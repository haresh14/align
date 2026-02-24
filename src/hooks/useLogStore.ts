import { create } from 'zustand';
import { format } from 'date-fns';
import { DailyLog, MoodScore } from '@/types';

// Define the shape of our temporary logging state and the actions to mutate it
interface LogState {
  logDate: string;
  metrics: DailyLog['metrics'];
  symptoms: DailyLog['symptoms'];
  notes: string;

  // Actions
  setLogDate: (date: string) => void;
  setMetric: (key: string, value: string | number) => void;
  setSymptom: (symptom: string, severity: 'none' | 'mild' | 'moderate' | 'severe') => void;
  setNotes: (notes: string) => void;
  resetLog: () => void;
}

// Helper to always default to today's date in YYYY-MM-DD format
const getToday = () => format(new Date(), 'yyyy-MM-dd');

export const useLogStore = create<LogState>((set) => ({
  // Initial State
  logDate: getToday(),
  metrics: {},
  symptoms: {},
  notes: '',

  // Updaters
  setLogDate: (date) => set({ logDate: date }),
  
  setMetric: (key, value) => 
    set((state) => ({
      metrics: { ...state.metrics, [key]: value }
    })),

  // Intelligent symptom toggler: removes the symptom if 'none' is selected to keep DB clean
  setSymptom: (symptom, severity) =>
    set((state) => {
      const newSymptoms = { ...state.symptoms };
      if (severity === 'none') {
        delete newSymptoms[symptom];
      } else {
        newSymptoms[symptom] = severity;
      }
      return { symptoms: newSymptoms };
    }),

  setNotes: (notes) => set({ notes }),

  // Clears the form after a successful Supabase submission
  resetLog: () => set({
    logDate: getToday(),
    metrics: {},
    symptoms: {},
    notes: ''
  })
}));