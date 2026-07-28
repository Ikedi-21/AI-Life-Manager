-- Migration: Initial Schema for AI Life Manager
-- Description: Creates profiles, tasks, energy_logs, daily_plans, plan_items, and daily_recaps tables with strict RLS policies.

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  wake_time TIME NOT NULL DEFAULT '07:00:00',
  sleep_time TIME NOT NULL DEFAULT '23:00:00',
  energy_profile TEXT NOT NULL DEFAULT 'balanced',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. TASKS TABLE
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  estimated_duration INTEGER NOT NULL DEFAULT 30, -- in minutes
  effort_level TEXT NOT NULL CHECK (effort_level IN ('low', 'medium', 'high')) DEFAULT 'medium',
  energy_required TEXT NOT NULL CHECK (energy_required IN ('low', 'medium', 'high')) DEFAULT 'medium',
  deadline TIMESTAMPTZ,
  is_hard_deadline BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')) DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. ENERGY LOGS TABLE
CREATE TABLE IF NOT EXISTS public.energy_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  energy_level INTEGER NOT NULL CHECK (energy_level BETWEEN 1 AND 5),
  notes TEXT,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. DAILY PLANS TABLE
CREATE TABLE IF NOT EXISTS public.daily_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'completed', 'archived')) DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT daily_plans_user_id_plan_date_key UNIQUE (user_id, plan_date)
);

-- 5. PLAN ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.plan_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_plan_id UUID NOT NULL REFERENCES public.daily_plans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ref_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('task', 'nudge', 'break')) DEFAULT 'task',
  scheduled_start TIMESTAMPTZ NOT NULL,
  scheduled_end TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'skipped')) DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. DAILY RECAPS TABLE
CREATE TABLE IF NOT EXISTS public.daily_recaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_plan_id UUID NOT NULL REFERENCES public.daily_plans(id) ON DELETE CASCADE,
  recap_date DATE NOT NULL,
  completed_count INTEGER NOT NULL DEFAULT 0,
  skipped_count INTEGER NOT NULL DEFAULT 0,
  summary_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_tasks_user_id_status ON public.tasks(user_id, status);
CREATE INDEX IF NOT EXISTS idx_daily_plans_user_date ON public.daily_plans(user_id, plan_date);
CREATE INDEX IF NOT EXISTS idx_plan_items_daily_plan_id ON public.plan_items(daily_plan_id, order_index);

-- ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.energy_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_recaps ENABLE ROW LEVEL SECURITY;

-- POLICIES: PROFILES
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can delete their own profile" ON public.profiles FOR DELETE USING (auth.uid() = id);

-- POLICIES: TASKS
CREATE POLICY "Users can view their own tasks" ON public.tasks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own tasks" ON public.tasks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own tasks" ON public.tasks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own tasks" ON public.tasks FOR DELETE USING (auth.uid() = user_id);

-- POLICIES: ENERGY LOGS
CREATE POLICY "Users can view their own energy logs" ON public.energy_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own energy logs" ON public.energy_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own energy logs" ON public.energy_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own energy logs" ON public.energy_logs FOR DELETE USING (auth.uid() = user_id);

-- POLICIES: DAILY PLANS
CREATE POLICY "Users can view their own daily plans" ON public.daily_plans FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own daily plans" ON public.daily_plans FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own daily plans" ON public.daily_plans FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own daily plans" ON public.daily_plans FOR DELETE USING (auth.uid() = user_id);

-- POLICIES: PLAN ITEMS
CREATE POLICY "Users can view their own plan items" ON public.plan_items FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own plan items" ON public.plan_items FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own plan items" ON public.plan_items FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own plan items" ON public.plan_items FOR DELETE USING (auth.uid() = user_id);

-- POLICIES: DAILY RECAPS
CREATE POLICY "Users can view their own daily recaps" ON public.daily_recaps FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own daily recaps" ON public.daily_recaps FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own daily recaps" ON public.daily_recaps FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own daily recaps" ON public.daily_recaps FOR DELETE USING (auth.uid() = user_id);

-- AUTOMATIC PROFILE CREATION ON USER SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (new.id);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
