'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useLogStore } from '@/hooks/useLogStore';
import MoodEnergySelector from '@/components/features/MoodEnergySelector';
import SymptomTracker from '@/components/features/SymptomTracker';
import Auth from '@/components/features/Auth';
import TrendDashboard from '@/components/features/TrendDashboard';
import InterventionTracker from '@/components/features/InterventionTracker';
import { CheckCircle2, Loader2, AlertCircle, LogOut, Home, PlusCircle, BarChart2 } from 'lucide-react';

export default function AppRouter() {
  const [session, setSession] = useState<any>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isHydrating, setIsHydrating] = useState(false);
  
  // NEW: Navigation State
  const [activeTab, setActiveTab] = useState<'log' | 'dashboard'>('log');

  const logState = useLogStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsCheckingSession(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) return;

    const fetchTodayLog = async () => {
      setIsHydrating(true);
      try {
        const { data, error } = await supabase
          .from('daily_logs')
          .select('*')
          .eq('user_id', session.user.id)
          .eq('log_date', logState.logDate)
          .single();

        if (error && error.code !== 'PGRST116') {
          console.error('Error fetching log:', error);
        }

        if (data) {
          logState.hydrateLog({ metrics: data.metrics || {}, symptoms: data.symptoms || {}, notes: data.notes || '' });
        } else {
          logState.hydrateLog({ metrics: {}, symptoms: {}, notes: '' });
        }
      } finally {
        setIsHydrating(false);
      }
    };

    fetchTodayLog();
  }, [session?.user, logState.logDate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    logState.resetLog();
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

      const { error: dbError } = await supabase.from('daily_logs').upsert(payload, { onConflict: 'user_id, log_date' });
      if (dbError) throw dbError;

      setStatus('success');
      setTimeout(() => setStatus('idle'), 3000);
    } catch (error) {
      console.error('Failed to save log:', error);
      setStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCheckingSession) {
    return <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-black text-teal-500"><Loader2 className="animate-spin w-10 h-10" /></div>;
  }

  if (!session) return <Auth onLogin={() => {}} />;

  if (isHydrating) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 dark:bg-black text-slate-400 gap-4">
        <Loader2 className="animate-spin w-8 h-8 text-teal-500" />
        <p className="text-sm font-medium">Loading your day...</p>
      </div>
    );
  }

  return (
    <main className="flex flex-col min-h-screen bg-slate-50 dark:bg-black text-slate-900 dark:text-slate-100">
      {/* Dynamic Header */}
      <header className="flex justify-between items-center pt-12 pb-6 px-6 bg-white dark:bg-slate-950 shadow-sm z-10 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{activeTab === 'log' ? 'Today' : 'Trends'}</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            {activeTab === 'log' 
              ? new Date(logState.logDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
              : 'Your health at a glance'
            }
          </p>
        </div>
        <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
          <LogOut size={20} />
        </button>
      </header>

      {/* Scrollable Content Area */}
      {/* We add pb-40 to ensure content isn't hidden behind the sticky save button AND the bottom nav */}
      <div className="flex-1 overflow-y-auto px-6 py-8 pb-40">
        
        {/* VIEW 1: The Daily Log */}
        {activeTab === 'log' && (
          <div className="space-y-10">
            <MoodEnergySelector />
            <SymptomTracker />
            <InterventionTracker userId={session.user.id} />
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
        )}

        {/* VIEW 2: The Dashboard */}
        {activeTab === 'dashboard' && (
          <TrendDashboard 
            userId={session.user.id} 
            onAddEntry={() => setActiveTab('log')} 
          />
        )}
      </div>

      {/* Conditional Sticky Save Button (Only shows on Log Tab) */}
      {activeTab === 'log' && (
        <div className="fixed bottom-20 left-0 right-0 p-6 bg-gradient-to-t from-slate-50 via-slate-50 to-transparent dark:from-black dark:via-black pointer-events-none">
          <button
            onClick={handleSave}
            disabled={isSubmitting || status === 'success'}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-full text-lg font-bold text-white bg-teal-500 hover:bg-teal-600 active:bg-teal-700 transition-all shadow-lg pointer-events-auto disabled:opacity-70"
          >
            {isSubmitting ? <Loader2 className="animate-spin" /> : status === 'success' ? <><CheckCircle2 /> Logged Successfully</> : status === 'error' ? <><AlertCircle /> Error</> : 'Save Daily Log'}
          </button>
        </div>
      )}

      {/* iOS/Android Native-Style Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 pb-safe z-50">
        <div className="flex justify-around items-center h-20 px-4">
          
          <button 
            onClick={() => setActiveTab('log')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${activeTab === 'log' ? 'text-teal-500' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
          >
            <Home size={24} className={activeTab === 'log' ? 'fill-teal-500/20' : ''} />
            <span className="text-[10px] font-semibold">Today</span>
          </button>

          {/* Center Floating Action Button Style for "Add" */}
          <button 
            onClick={() => setActiveTab('log')}
            className="flex flex-col items-center justify-center w-full h-full -mt-4"
          >
            <div className="bg-teal-500 text-white p-3 rounded-full shadow-lg shadow-teal-500/30 active:scale-95 transition-transform">
              <PlusCircle size={28} />
            </div>
          </button>

          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${activeTab === 'dashboard' ? 'text-teal-500' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
          >
            <BarChart2 size={24} />
            <span className="text-[10px] font-semibold">Trends</span>
          </button>

        </div>
      </nav>
    </main>
  );
}