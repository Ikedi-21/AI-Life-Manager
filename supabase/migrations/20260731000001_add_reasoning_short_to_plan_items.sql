-- Migration: Add reasoning_short column to plan_items table
-- Description: Stores AI reasoning for each scheduled item in the daily plan.

ALTER TABLE public.plan_items
ADD COLUMN IF NOT EXISTS reasoning_short TEXT;
