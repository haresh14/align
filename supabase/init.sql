-- ==========================================
-- ALIGN APP: SUPABASE INITIALIZATION SCRIPT
-- ==========================================

-- ------------------------------------------
-- 1. TABLES SETUP
-- ------------------------------------------

-- Profiles table (extends Supabase's built-in auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  timezone TEXT DEFAULT 'UTC',
  PRIMARY KEY (id)
);

-- Daily Logs (The core 10-second flow engine)
CREATE TABLE IF NOT EXISTS public.daily_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  
  -- JSONB allows users to add/remove custom trackable items instantly
  metrics JSONB DEFAULT '{}'::jsonb,  
  symptoms JSONB DEFAULT '{}'::jsonb, 
  
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, log_date) -- Enforces one master log per day for clean upserts
);

-- Interventions (Habits, Medications, Therapies)
CREATE TABLE IF NOT EXISTS public.interventions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL, -- e.g., 'medication', 'supplement', 'habit'
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Intervention Logs (Tracking exactly when interventions happen)
CREATE TABLE IF NOT EXISTS public.intervention_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  intervention_id UUID REFERENCES public.interventions(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  time_logged TIME NOT NULL,
  dose_or_value TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------
-- 2. ROW LEVEL SECURITY (RLS)
-- ------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intervention_logs ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------
-- 3. RLS POLICIES (Privacy & Access Control)
-- ------------------------------------------

CREATE POLICY "Users can manage their own profile" 
ON public.profiles FOR ALL USING (auth.uid() = id);

CREATE POLICY "Users can manage their own daily logs" 
ON public.daily_logs FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own interventions" 
ON public.interventions FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own intervention logs" 
ON public.intervention_logs FOR ALL USING (auth.uid() = user_id);

-- ------------------------------------------
-- 4. AUTOMATED TRIGGERS
-- ------------------------------------------

-- Function to automatically insert a profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (new.id);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger the function every time a user is created in auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();