'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import MoodEnergySelector from './MoodEnergySelector';
import SymptomTracker from './SymptomTracker';
import InterventionTracker from './InterventionTracker';
import { useLogStore } from '@/hooks/useLogStore';

interface LogWizardProps {
  userId: string;
  onClose: () => void;
  onSave: () => Promise<void>;
  isSubmitting: boolean;
}

export default function LogWizard({ userId, onClose, onSave, isSubmitting }: LogWizardProps) {
  const [step, setStep] = useState(1);
  const logState = useLogStore();

  const handleNext = () => setStep((s) => Math.min(s + 1, 3));
  const handleBack = () => setStep((s) => Math.max(s - 1, 1));

  // Animation variants for smooth sliding
  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 50 : -50,
      opacity: 0,
    }),
    center: { x: 0, opacity: 1 },
    exit: (direction: number) => ({
      x: direction < 0 ? 50 : -50,
      opacity: 0,
    }),
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-50 dark:bg-black">
      {/* Header */}
      <div className="flex items-center justify-between p-6 bg-white dark:bg-slate-950 shadow-sm z-10">
        <button onClick={step === 1 ? onClose : handleBack} className="p-2 -ml-2 text-slate-400 active:scale-95">
          {step === 1 ? <X size={24} /> : <ArrowLeft size={24} />}
        </button>
        <div className="flex gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className={`h-2 w-8 rounded-full transition-colors ${step >= i ? 'bg-teal-500' : 'bg-slate-200 dark:bg-slate-800'}`} />
          ))}
        </div>
        <div className="w-10" /> {/* Spacer for centering */}
      </div>

      {/* Animated Step Content */}
      <div className="flex-1 overflow-x-hidden overflow-y-auto relative">
        <AnimatePresence mode="wait" custom={step}>
          <motion.div
            key={step}
            custom={step}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="p-6 pb-32 space-y-8 absolute w-full"
          >
            {step === 1 && (
              <div className="space-y-8">
                <div className="mb-2">
                  <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">How are you feeling?</h2>
                  <p className="text-slate-500 text-sm mt-1">Let's start with the basics.</p>
                </div>
                <MoodEnergySelector />
              </div>
            )}

            {step === 2 && (
              <div className="space-y-8">
                <div className="mb-2">
                  <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Any symptoms today?</h2>
                  <p className="text-slate-500 text-sm mt-1">Track what's bothering you.</p>
                </div>
                <SymptomTracker />
              </div>
            )}

            {step === 3 && (
              <div className="space-y-8">
                <div className="mb-2">
                  <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Habits & Notes</h2>
                  <p className="text-slate-500 text-sm mt-1">What did you do today?</p>
                </div>
                <InterventionTracker userId={userId} />
                <section>
                  <h3 className="text-lg font-semibold mb-3">Journal</h3>
                  <textarea
                    value={logState.notes}
                    onChange={(e) => logState.setNotes(e.target.value)}
                    placeholder="Anything else to note?"
                    className="w-full p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-teal-400 resize-none h-32"
                  />
                </section>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-6 bg-white dark:bg-slate-950 border-t border-slate-100 dark:border-slate-900 z-20">
        {step < 3 ? (
          <button
            onClick={handleNext}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-full text-lg font-bold text-white bg-slate-900 dark:bg-white dark:text-black hover:bg-slate-800 active:scale-95 transition-all"
          >
            Continue <ArrowRight size={20} />
          </button>
        ) : (
          <button
            onClick={onSave}
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-full text-lg font-bold text-white bg-teal-500 hover:bg-teal-600 active:scale-95 transition-all shadow-lg disabled:opacity-70"
          >
            {isSubmitting ? <Loader2 className="animate-spin" /> : <><CheckCircle2 /> Save Daily Log</>}
          </button>
        )}
      </div>
    </div>
  );
}