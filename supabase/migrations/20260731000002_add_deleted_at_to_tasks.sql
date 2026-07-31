-- Migration: Add deleted_at to tasks
-- Description: Adds a deleted_at column for soft deleting tasks so we can preserve effort history and recaps while removing them from views.

ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Add an index for faster filtering of non-deleted tasks
CREATE INDEX IF NOT EXISTS idx_tasks_deleted_at ON public.tasks(deleted_at);
