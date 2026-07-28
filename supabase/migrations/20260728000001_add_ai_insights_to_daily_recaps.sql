-- Migration: Add ai_insights column to daily_recaps table
-- Description: Adds 'ai_insights' array column to store optional AI reflections on daily recap.

ALTER TABLE public.daily_recaps 
ADD COLUMN IF NOT EXISTS ai_insights TEXT[] DEFAULT '{}';
