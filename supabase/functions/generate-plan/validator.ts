export type EnergyLevel = 'low' | 'medium' | 'high';
export type NudgeType = 'eat' | 'hydrate' | 'move' | 'rest';
export type ItemType = 'task' | 'nudge';

export interface PlannerTask {
  id: string;
  title: string;
  deadline: string | null;
  is_hard_deadline?: boolean;
  estimated_effort_minutes: number;
  energy_requirement: EnergyLevel;
  priority_hint?: 'low' | 'medium' | 'high' | null;
  preferred_time_block?: 'morning' | 'afternoon' | 'night' | 'none';
  calibrated_effort_minutes?: number | null;
}

export interface PlannerInputContext {
  date: string;
  timezone: string;
  user_preferences: {
    work_start: string;
    work_end: string;
    wake_time: string;
    sleep_time: string;
    meal_windows: { label: string; start: string; end: string }[];
  };
  current_energy: {
    level: EnergyLevel;
    logged_at: string;
  };
  pending_tasks: PlannerTask[];
  yesterday_summary: { tasks_skipped_count: number } | null;
  nudge_requirements: NudgeType[];
}

export interface ResolvedItem {
  ref_id: string | null;
  type: ItemType;
  status: 'done' | 'completed' | 'skipped';
  original_scheduled_time: string;
}

export interface ReplannerInputContext {
  date: string;
  timezone: string;
  current_time: string;
  user_preferences: {
    work_start: string;
    work_end: string;
    wake_time: string;
    sleep_time: string;
    meal_windows: { label: string; start: string; end: string }[];
  };
  current_energy: {
    level: EnergyLevel;
    logged_at: string;
  };
  remaining_window: { start: string; end: string };
  already_resolved_items: ResolvedItem[];
  pending_tasks: PlannerTask[];
  nudge_requirements_remaining: NudgeType[];
}

export interface PlanItemOutput {
  type: ItemType;
  ref_id: string | null;
  nudge_type: NudgeType | null;
  scheduled_time: string;
  duration_minutes?: number;
  reasoning_short: string;
}

export interface GeneratedPlanOutput {
  plan_date: string;
  items: PlanItemOutput[];
  ai_notes: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

function parseTimeOnDate(dateStr: string, timeStr: string): Date {
  const [hours, minutes] = (timeStr || '00:00').split(':').map(Number);
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  date.setUTCHours(hours || 0, minutes || 0, 0, 0);
  return date;
}

/**
 * Server-side Validation Gate for AI-generated plans & replans.
 */
export function validatePlan(
  plan: GeneratedPlanOutput,
  input: PlannerInputContext | ReplannerInputContext
): ValidationResult {
  const errors: string[] = [];

  if (!plan || typeof plan !== 'object' || !Array.isArray(plan.items)) {
    return { valid: false, errors: ['Invalid plan JSON structure: missing items array.'] };
  }

  if (plan.plan_date !== input.date) {
    errors.push(`Plan date mismatch: expected ${input.date}, got ${plan.plan_date}`);
  }

  const isReplan = 'current_time' in input;

  // 1. Check ref_ids
  const validTaskIds = new Set(input.pending_tasks.map((t) => t.id));
  for (const item of plan.items) {
    if (item.type === 'task') {
      if (!item.ref_id || !validTaskIds.has(item.ref_id)) {
        errors.push(`Task ref_id '${item.ref_id}' does not match any pending task.`);
      }
    }
  }

  // 2. Replan check: ensure no resolved items re-listed
  if (isReplan) {
    const replanInput = input as ReplannerInputContext;
    const resolvedRefIds = new Set(replanInput.already_resolved_items.map((r) => r.ref_id).filter(Boolean));
    for (const item of plan.items) {
      if (item.ref_id && resolvedRefIds.has(item.ref_id)) {
        errors.push(`Item ref_id '${item.ref_id}' was already resolved and should not be re-listed.`);
      }
    }
  }

  // 3. Required nudges present
  const reqNudges = isReplan
    ? (input as ReplannerInputContext).nudge_requirements_remaining
    : (input as PlannerInputContext).nudge_requirements;

  if (reqNudges && reqNudges.length > 0) {
    const scheduledNudgeTypes = new Set(
      plan.items.filter((i) => i.type === 'nudge' && i.nudge_type).map((i) => i.nudge_type!)
    );
    for (const req of reqNudges) {
      if (!scheduledNudgeTypes.has(req)) {
        errors.push(`Required health nudge '${req}' is missing from plan.`);
      }
    }
  }

  // 4. Time bounds
  const wakeTime = parseTimeOnDate(input.date, input.user_preferences.wake_time);
  const sleepTime = parseTimeOnDate(input.date, input.user_preferences.sleep_time);
  const minStartTime = isReplan ? new Date((input as ReplannerInputContext).current_time) : wakeTime;

  const parsedItems = plan.items.map((item) => {
    const start = new Date(item.scheduled_time);
    const duration = item.duration_minutes || (item.type === 'nudge' ? 15 : 30);
    const end = new Date(start.getTime() + duration * 60 * 1000);
    return { item, start, end };
  });

  for (const { item, start, end } of parsedItems) {
    if (isNaN(start.getTime())) {
      errors.push(`Invalid scheduled_time timestamp in item '${item.reasoning_short}'`);
      continue;
    }
    if (start < minStartTime) {
      errors.push(`Item '${item.reasoning_short}' scheduled before minimum start time (${minStartTime.toISOString()})`);
    }
    if (end > sleepTime) {
      errors.push(`Item '${item.reasoning_short}' finishes after sleep time (${end.toISOString()})`);
    }
  }

  const sorted = [...parsedItems].sort((a, b) => a.start.getTime() - b.start.getTime());
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].end > sorted[i + 1].start) {
      errors.push(
        `Overlapping schedule between item ${i} (ends ${sorted[i].end.toISOString()}) and item ${i + 1} (starts ${sorted[i + 1].start.toISOString()})`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
