'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useLogStore } from '@/hooks/useLogStore';
import MoodEnergySelector from '@/components/features/MoodEnergySelector';
import SymptomTracker from '@/components/features/SymptomTracker';
import Auth from '@/components/features/Auth';
import { CheckCircle2, Loader2, AlertCircle, LogOut } from 'lucide-react';

export default function AppRouter() {
  const [session, setSession] = useState<any>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  const logState = useLogStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');

  // Check for active session on load
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsCheckingSession(false);
    });

    // Listen for auth changes (like signing in or out)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleSave = async () => {
    if (!session?.user) return;
    
    setIsSubmitting(true);
    setStatus('idle');

    try {
      const payload = {
        user_id: session.user.id,
        log_date: logState.logDate,
        metrics: logState.metrics,
        symptoms: logState.symptoms,
        notes: logState.notes,
      };

      const { error: dbError } = await supabase
        .from('daily_logs')
        .upsert(payload, { onConflict: 'user_id, log_date' });

      if (dbError) throw dbError;

      setStatus('success');
      logState.resetLog();
      setTimeout(() => setStatus('idle'), 3000);
    } catch (error) {
      console.error('Failed to save log:', error);
      setStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 1. Loading State
  if (isCheckingSession) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-black text-teal-500">
        <Loader2 className="animate-spin w-10 h-10" />
      </div>
    );
  }

  // 2. Unauthenticated State
  if (!session) {
    return <Auth onLogin={() => {}} />;
  }

  // 3. Authenticated State (The Main App)
  return (
    <main className="flex flex-col min-h-screen bg-slate-50 dark:bg-black text-slate-900 dark:text-slate-100">
      <header className="flex justify-between items-center pt-12 pb-6 px-6 bg-white dark:bg-slate-950 shadow-sm z-10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Today</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            {new Date(logState.logDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
          <LogOut size={20} />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-8 pb-32 space-y-10">
        <MoodEnergySelector />
        <SymptomTracker />
        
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

      <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-slate-50 via-slate-50 to-transparent dark:from-black dark:via-black pb-8">
        <button
          onClick={handleSave}
          disabled={isSubmitting || status === 'success'}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-full text-lg font-bold text-white bg-teal-500 hover:bg-teal-600 active:bg-teal-700 transition-all shadow-lg disabled:opacity-70"
        >
          {isSubmitting ? <Loader2 className="animate-spin" /> : status === 'success' ? <><CheckCircle2 /> Logged Successfully</> : status === 'error' ? <><AlertCircle /> Error Saving</> : 'Save Daily Log'}
        </button>
      </div>
    </main>
  );
}