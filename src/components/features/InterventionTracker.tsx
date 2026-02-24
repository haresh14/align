'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useLogStore } from '@/hooks/useLogStore';
import { Plus, Check, Loader2, X } from 'lucide-react';
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Intervention {
  id: string;
  name: string;
  category: string;
}

export default function InterventionTracker({ userId }: { userId: string }) {
  const logDate = useLogStore((state) => state.logDate);
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [loggedToday, setLoggedToday] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  
  // State for adding a new intervention
  const [isAdding, setIsAdding] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [isSubmittingItem, setIsSubmittingItem] = useState(false);

  // Fetch habits and today's logs
  useEffect(() => {
    if (!userId || !logDate) return;

    const fetchData = async () => {
      setIsLoading(true);
      
      // 1. Get user's defined interventions
      const { data: myInterventions } = await supabase
        .from('interventions')
        .select('id, name, category')
        .eq('user_id', userId)
        .eq('active', true);

      // 2. Get today's logs to see what's checked off
      const { data: todaysLogs } = await supabase
        .from('intervention_logs')
        .select('intervention_id')
        .eq('user_id', userId)
        .eq('log_date', logDate);

      if (myInterventions) setInterventions(myInterventions);
      
      if (todaysLogs) {
        setLoggedToday(new Set(todaysLogs.map(log => log.intervention_id)));
      } else {
        setLoggedToday(new Set());
      }
      
      setIsLoading(false);
    };

    fetchData();
  }, [userId, logDate]);

  // Optimistic Toggle Handler
  const toggleIntervention = async (interventionId: string) => {
    const isCompleted = loggedToday.has(interventionId);
    
    // 1. Optimistic UI update (feels instant to the user)
    setLoggedToday((prev) => {
      const next = new Set(prev);
      if (isCompleted) next.delete(interventionId);
      else next.add(interventionId);
      return next;
    });

    // 2. Background Database Sync
    if (isCompleted) {
      // Remove it
      await supabase
        .from('intervention_logs')
        .delete()
        .match({ user_id: userId, intervention_id: interventionId, log_date: logDate });
    } else {
      // Add it
      const timeLogged = format(new Date(), 'HH:mm:ss'); // Required by our schema
      await supabase
        .from('intervention_logs')
        .insert({
          user_id: userId,
          intervention_id: interventionId,
          log_date: logDate,
          time_logged: timeLogged,
        });
    }
  };

  // Add a new habit/medication to the master list
  const handleAddNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    
    setIsSubmittingItem(true);
    
    const { data, error } = await supabase
      .from('interventions')
      .insert({
        user_id: userId,
        name: newItemName.trim(),
        category: 'habit', // Defaulting to habit for Phase 1 speed
      })
      .select('id, name, category')
      .single();

    if (data && !error) {
      setInterventions((prev) => [...prev, data]);
      setNewItemName('');
      setIsAdding(false);
    }
    
    setIsSubmittingItem(false);
  };

  if (isLoading) {
    return <div className="animate-pulse h-20 bg-slate-100 dark:bg-slate-800 rounded-2xl w-full mt-8"></div>;
  }

  return (
    <section className="mt-8">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
          Habits & Meds
        </h2>
        {!isAdding && (
          <button 
            onClick={() => setIsAdding(true)}
            className="text-teal-500 text-sm font-semibold flex items-center gap-1 active:scale-95 transition-transform"
          >
            <Plus size={16} /> Add New
          </button>
        )}
      </div>

      {isAdding && (
        <form onSubmit={handleAddNew} className="flex gap-2 mb-4">
          <input
            type="text"
            autoFocus
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            placeholder="e.g. Magnesium, Read 10 pages..."
            className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
          />
          <button 
            type="submit" 
            disabled={isSubmittingItem || !newItemName.trim()}
            className="bg-teal-500 text-white px-4 py-2 rounded-xl text-sm font-bold active:scale-95 disabled:opacity-50"
          >
            {isSubmittingItem ? <Loader2 size={16} className="animate-spin" /> : 'Save'}
          </button>
          <button 
            type="button" 
            onClick={() => setIsAdding(false)}
            className="bg-slate-100 dark:bg-slate-800 text-slate-500 px-3 py-2 rounded-xl active:scale-95"
          >
            <X size={16} />
          </button>
        </form>
      )}

      {interventions.length === 0 && !isAdding ? (
        <div className="text-center py-6 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
          <p className="text-slate-400 text-sm">No habits tracked yet.</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {interventions.map((item) => {
            const isCompleted = loggedToday.has(item.id);
            return (
              <button
                key={item.id}
                onClick={() => toggleIntervention(item.id)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium transition-all active:scale-95 border",
                  isCompleted 
                    ? "bg-teal-500 border-teal-500 text-white shadow-md shadow-teal-500/20" 
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-teal-300"
                )}
              >
                <div className={cn(
                  "flex items-center justify-center w-4 h-4 rounded-full border",
                  isCompleted ? "border-white bg-white/20" : "border-slate-300 dark:border-slate-600"
                )}>
                  {isCompleted && <Check size={10} strokeWidth={4} className="text-white" />}
                </div>
                {item.name}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}