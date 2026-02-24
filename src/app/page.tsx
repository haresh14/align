'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useLogStore } from '@/hooks/useLogStore';
import Auth from '@/components/features/Auth';
import TrendDashboard from '@/components/features/TrendDashboard';
import LogWizard from '@/components/features/LogWizard';
import { Loader2, LogOut, Home, BarChart2, PlusCircle, CalendarCheck } from 'lucide-react';

export default function AppRouter() {
  const [session, setSession] = useState<any>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  
  const [activeTab, setActiveTab] = useState<'home' | 'dashboard'>('home');
  const [isLogging, setIsLogging] = useState(false); // Controls the Wizard Modal
  const [isSubmitting, setIsSubmitting] = useState(false);

  const logState = useLogStore();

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

  // Hydrate today's data in the background so the wizard is ready if they open it
  useEffect(() => {
    if (!session?.user) return;
    const fetchTodayLog = async () => {
      const { data } = await supabase
        .from('daily_logs')
        .select('*')
        .eq('user_id', session.user.id)
        .eq('log_date', logState.logDate)
        .single();

      if (data) {
        logState.hydrateLog({ metrics: data.metrics || {}, symptoms: data.symptoms || {}, notes: data.notes || '' });
      }
    };
    fetchTodayLog();
  }, [session?.user, logState.logDate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    logState.resetLog();
  };

  const handleSaveLog = async () => {
    if (!session?.user) return;
    setIsSubmitting(true);

    try {
      const payload = {
        user_id: session.user.id,
        log_date: logState.logDate,
        metrics: logState.metrics,
        symptoms: logState.symptoms,
        notes: logState.notes,
      };

      await supabase.from('daily_logs').upsert(payload, { onConflict: 'user_id, log_date' });
      
      // Close wizard on success
      setTimeout(() => {
        setIsSubmitting(false);
        setIsLogging(false); 
      }, 500);
    } catch (error) {
      console.error('Failed to save log:', error);
      setIsSubmitting(false);
    }
  };

  if (isCheckingSession) {
    return <div className="flex items-center justify-center min-h-screen"><Loader2 className="animate-spin text-teal-500 w-10 h-10" /></div>;
  }

  if (!session) return <Auth onLogin={() => {}} />;

  // Render the Wizard Modal on top of everything if active
  if (isLogging) {
    return <LogWizard userId={session.user.id} onClose={() => setIsLogging(false)} onSave={handleSaveLog} isSubmitting={isSubmitting} />;
  }

  // The Clean Home Feed
  return (
    <main className="flex flex-col min-h-screen bg-slate-50 dark:bg-black text-slate-900 dark:text-slate-100">
      <header className="flex justify-between items-center pt-12 pb-6 px-6 bg-white dark:bg-slate-950 shadow-sm z-10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {activeTab === 'home' ? 'Hello!' : 'Trends'}
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            {activeTab === 'home' 
              ? new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
              : 'Your health at a glance'
            }
          </p>
        </div>
        <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
          <LogOut size={20} />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-8 pb-32 space-y-8">
        {activeTab === 'home' && (
          <>
            {/* The Big Actionable Banner */}
            <div className="bg-gradient-to-br from-teal-400 to-teal-600 rounded-3xl p-6 text-white shadow-lg shadow-teal-500/20 flex flex-col items-start gap-4">
              <div>
                <h2 className="text-xl font-bold mb-1">How was your day?</h2>
                <p className="text-teal-50 opacity-90 text-sm">Take 10 seconds to check in with yourself.</p>
              </div>
              <button 
                onClick={() => setIsLogging(true)}
                className="bg-white text-teal-600 font-bold px-6 py-3 rounded-full flex items-center gap-2 active:scale-95 transition-transform shadow-sm"
              >
                <PlusCircle size={20} /> Log Today
              </button>
            </div>

            {/* Placeholder for Recent Logs Feed */}
            <section>
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4">Recent Entries</h3>
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 flex flex-col items-center justify-center text-center space-y-3">
                <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-full">
                  <CalendarCheck size={32} className="text-slate-400" />
                </div>
                <div>
                  <p className="text-slate-700 dark:text-slate-300 font-medium">Your timeline is ready.</p>
                  <p className="text-sm text-slate-500 mt-1">Logs will appear here once saved.</p>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'dashboard' && (
          <TrendDashboard userId={session.user.id} onAddEntry={() => setIsLogging(true)} />
        )}
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 pb-safe z-50">
        <div className="flex justify-around items-center h-20 px-4">
          <button 
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${activeTab === 'home' ? 'text-teal-500' : 'text-slate-400'}`}
          >
            <Home size={24} />
            <span className="text-[10px] font-semibold">Home</span>
          </button>

          <button 
            onClick={() => setIsLogging(true)}
            className="flex flex-col items-center justify-center w-full h-full -mt-4"
          >
            <div className="bg-teal-500 text-white p-3 rounded-full shadow-lg shadow-teal-500/30 active:scale-95 transition-transform">
              <PlusCircle size={28} />
            </div>
          </button>

          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${activeTab === 'dashboard' ? 'text-teal-500' : 'text-slate-400'}`}
          >
            <BarChart2 size={24} />
            <span className="text-[10px] font-semibold">Trends</span>
          </button>
        </div>
      </nav>
    </main>
  );
}