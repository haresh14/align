export type MoodScore = 1 | 2 | 3 | 4 | 5;

export interface DailyLog {
  id?: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  metrics: {
    mood?: MoodScore;
    energy?: number; // 1-10
    sleep_hours?: number;
    [key: string]: any; // Allows flexible custom metrics
  };
  symptoms: {
    [symptomName: string]: 'none' | 'mild' | 'moderate' | 'severe';
  };
  notes?: string;
  created_at?: string;
}

export interface Intervention {
  id: string;
  user_id: string;
  name: string;
  category: 'medication' | 'supplement' | 'habit' | 'therapy';
  active: boolean;
}