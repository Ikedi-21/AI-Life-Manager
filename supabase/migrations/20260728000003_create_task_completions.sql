-- Migration: Create task_completions table and add new columns for time blocks, soft delete, and reminder tones
-- Description: Sets up effort calibration, preferred time block tagging, soft deletes for tasks, and custom reminder tone preferences.

-- 1. Create task_completions table
CREATE TABLE IF NOT EXISTS public.task_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  estimated_effort_minutes INTEGER NOT NULL,
  actual_effort_minutes INTEGER NOT NULL,
  task_energy_requirement TEXT NOT NULL CHECK (task_energy_requirement IN ('low', 'medium', 'high')),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS for completions
ALTER TABLE public.task_completions ENABLE ROW LEVEL SECURITY;

-- Policies for completions
CREATE POLICY "Users can view their own task completions" 
  ON public.task_completions FOR SELECT USING (auth.uid() = user_id);
  
CREATE POLICY "Users can insert their own task completions" 
  ON public.task_completions FOR INSERT WITH CHECK (auth.uid() = user_id);
  
CREATE POLICY "Users can update their own task completions" 
  ON public.task_completions FOR UPDATE USING (auth.uid() = user_id);
  
CREATE POLICY "Users can delete their own task completions" 
  ON public.task_completions FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_task_completions_user_id ON public.task_completions(user_id);

-- 2. Add preferred_time_block to tasks
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS preferred_time_block TEXT NOT NULL DEFAULT 'none' 
CHECK (preferred_time_block IN ('morning', 'afternoon', 'night', 'none'));

-- 3. Add deleted_at to tasks
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 4. Add reminder_tone to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS reminder_tone TEXT NOT NULL DEFAULT 'chime';
