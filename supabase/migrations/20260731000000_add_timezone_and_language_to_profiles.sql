-- Migration: Add timezone and language columns to profiles table
-- Description: Adds timezone (default 'UTC') and language (default 'en') columns to public.profiles.

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'UTC',
ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'en';
