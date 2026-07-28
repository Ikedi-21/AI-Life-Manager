-- Migration: Add source column to daily_plans table
-- Description: Adds 'source' column ('ai' or 'fallback_rule') to daily_plans to track whether plan came from AI or rule-based fallback.

ALTER TABLE public.daily_plans 
ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'ai' CHECK (source IN ('ai', 'fallback_rule'));
