'use client';

import { useState } from 'react';
import { useLogStore } from '@/hooks/useLogStore';
import { supabase } from '@/lib/supabase/client';
import MoodEnergySelector from '@/components/features/MoodEnergySelector';
import SymptomTracker from '@/components/features/SymptomTracker';
import { CheckCircle2, Loader2, AlertCircle } from 'lucide-react';

export default function DailyLogPage() {
  const logState = useLogStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleSave = async () => {
    setIsSubmitting(true);
    setStatus('idle');

    try {
      // 1. Get the currently authenticated user
      const { data: { session }, error: authError } = await supabase.auth.getSession();
      
      if (authError || !session?.user) {
        throw new Error('You must be logged in to save a log.');
      }

      // 2. Prepare the payload exactly as our PostgreSQL schema expects
      const payload = {
        user_id: session.user.id,
        log_date: logState.logDate,
        metrics: logState.metrics,
        symptoms: logState.symptoms,
        notes: logState.notes,
      };

      // 3. Upsert the data (Update if a log for today exists, Insert if it doesn't)
      const { error: dbError } = await supabase
        .from('daily_logs')
        .upsert(payload, { onConflict: 'user_id, log_date' });

      if (dbError) throw dbError;

      // 4. Success handling
      setStatus('success');
      logState.resetLog();
      
      // Reset success message after 3 seconds
      setTimeout(() => setStatus('idle'), 3000);

    } catch (error) {
      console.error('Failed to save log:', error);
      setStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex flex-col min-h-screen bg-slate-50 dark:bg-black text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="pt-12 pb-6 px-6 bg-white dark:bg-slate-950 shadow-sm z-10">
        <h1 className="text-2xl font-bold tracking-tight">Today</h1>
        <p className="text-sm text-slate-500 font-medium mt-1">
          {new Date(logState.logDate).toLocaleDateString('en-US', { 
            weekday: 'long', month: 'long', day: 'numeric' 
          })}
        </p>
      </header>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto px-6 py-8 pb-32 space-y-10">
        <MoodEnergySelector />
        <SymptomTracker />
        
        {/* Optional Notes Section */}
        <section>
          <h2 className="text-lg font-semibold mb-3">Journal / Notes</h2>
          <textarea
            value={logState.notes}
            onChange={(e) => logState.setNotes(e.target.value)}
            placeholder="Anything else to note about today?"
            className="w-full p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none h-32"
          />
        </section>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-slate-50 via-slate-50 to-transparent dark:from-black dark:via-black pb-8">
        <button
          onClick={handleSave}
          disabled={isSubmitting || status === 'success'}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-full text-lg font-bold text-white bg-teal-500 hover:bg-teal-600 active:bg-teal-700 transition-all shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <Loader2 className="animate-spin" />
          ) : status === 'success' ? (
            <>
              <CheckCircle2 /> Logged Successfully
            </>
          ) : status === 'error' ? (
            <>
              <AlertCircle /> Error Saving
            </>
          ) : (
            'Save Daily Log'
          )}
        </button>
      </div>
    </main>
  );
}