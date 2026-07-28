-- Migration: Update status check constraint on daily_plans
-- Description: Allows status values 'draft', 'active', 'committed', 'completed', 'archived' for daily_plans.

ALTER TABLE public.daily_plans DROP CONSTRAINT IF EXISTS daily_plans_status_check;
ALTER TABLE public.daily_plans ADD CONSTRAINT daily_plans_status_check CHECK (status IN ('draft', 'active', 'committed', 'completed', 'archived'));
