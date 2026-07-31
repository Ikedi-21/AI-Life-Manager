/**
 * Types for ALIM Daily Planner
 * Strict types without `any` for input context and output plan structures.
 */

export type EnergyLevel = 'low' | 'medium' | 'high';
export type NudgeType = 'eat' | 'hydrate' | 'move' | 'rest';
export type ItemType = 'task' | 'nudge';

export interface MealWindow {
  label: string;
  start: string; // HH:MM
  end: string;   // HH:MM
}

export interface UserPreferences {
  work_start: string; // HH:MM
  work_end: string;   // HH:MM
  wake_time: string;  // HH:MM
  sleep_time: string; // HH:MM
  meal_windows: MealWindow[];
  timezone?: string;
  language?: string;
}

export interface EnergyLogInput {
  level: EnergyLevel;
  logged_at: string; // ISO8601
}

export interface PlannerTask {
  id: string;
  title: string;
  deadline: string | null; // ISO8601
  is_hard_deadline?: boolean;
  estimated_effort_minutes: number;
  energy_requirement: EnergyLevel;
  priority_hint?: 'low' | 'medium' | 'high' | null;
  preferred_time_block?: 'morning' | 'afternoon' | 'night' | 'none';
  calibrated_effort_minutes?: number | null;
}

export interface YesterdaySummary {
  tasks_skipped_count: number;
}

export interface PlannerInputContext {
  date: string; // YYYY-MM-DD
  timezone: string;
  user_preferences: UserPreferences;
  current_energy: EnergyLogInput;
  pending_tasks: PlannerTask[];
  yesterday_summary: YesterdaySummary | null;
  nudge_requirements: NudgeType[];
}

export interface ResolvedItem {
  ref_id: string | null;
  type: ItemType;
  status: 'done' | 'completed' | 'skipped';
  original_scheduled_time: string;
}

export interface ReplannerInputContext {
  date: string; // YYYY-MM-DD
  timezone: string;
  current_time: string; // ISO8601
  user_preferences: UserPreferences;
  current_energy: EnergyLogInput;
  remaining_window: { start: string; end: string };
  already_resolved_items: ResolvedItem[];
  pending_tasks: PlannerTask[];
  nudge_requirements_remaining: NudgeType[];
}

export interface PlanItemOutput {
  type: ItemType;
  ref_id: string | null; // Task UUID for tasks, null for nudges
  nudge_type: NudgeType | null; // Set only when type === 'nudge'
  scheduled_time: string; // ISO8601 string
  duration_minutes: number;
  reasoning_short: string;
}

export interface GeneratedPlanOutput {
  plan_date: string; // YYYY-MM-DD
  items: PlanItemOutput[];
  ai_notes: string;
}

/**
 * Validation result wrapper for AI output validator
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}
