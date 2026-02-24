'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { format, subDays, parseISO } from 'date-fns';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { Loader2, PlusCircle } from 'lucide-react';

interface TrendDashboardProps {
  userId: string;
  onAddEntry: () => void;
}

export default function TrendDashboard({ userId, onAddEntry }: TrendDashboardProps) {
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    const fetchTrends = async () => {
      setIsLoading(true);
      const endDate = new Date();
      const startDate = subDays(endDate, 6);
      
      const { data: logs, error } = await supabase
        .from('daily_logs')
        .select('log_date, metrics')
        .eq('user_id', userId)
        .gte('log_date', format(startDate, 'yyyy-MM-dd'))
        .lte('log_date', format(endDate, 'yyyy-MM-dd'))
        .order('log_date', { ascending: true });

      if (error) {
        console.error('Error fetching trends:', error);
        setIsLoading(false);
        return;
      }

      const chartData = [];
      for (let i = 6; i >= 0; i--) {
        const targetDate = format(subDays(endDate, i), 'yyyy-MM-dd');
        const existingLog = logs?.find(log => log.log_date === targetDate);
        
        chartData.push({
          date: format(parseISO(targetDate), 'EEE'),
          mood: existingLog?.metrics?.mood || null,
          energy: existingLog?.metrics?.energy || null,
        });
      }

      setData(chartData);
      setIsLoading(false);
    };

    fetchTrends();
  }, [userId]);

  return (
    <div className="space-y-6">
      {/* Add Entry Banner */}
      <button 
        onClick={onAddEntry}
        className="w-full bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900 rounded-2xl p-4 flex items-center justify-between transition-all active:scale-95"
      >
        <div className="text-left">
          <h3 className="font-bold text-teal-800 dark:text-teal-300">Ready to log today?</h3>
          <p className="text-sm text-teal-600 dark:text-teal-500 mt-1">Keep your streak going.</p>
        </div>
        <PlusCircle className="text-teal-500 w-8 h-8" />
      </button>

      {/* The Chart */}
      <section className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">
          7-Day Trends
        </h2>
        
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="animate-spin text-teal-500 w-8 h-8" />
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Line type="monotone" dataKey="mood" name="Mood" stroke="#2dd4bf" strokeWidth={4} dot={{ r: 4, fill: '#2dd4bf', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} connectNulls />
                <Line type="monotone" dataKey="energy" name="Energy" stroke="#fb7185" strokeWidth={4} dot={{ r: 4, fill: '#fb7185', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}