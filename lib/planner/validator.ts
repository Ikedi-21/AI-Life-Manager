import { GeneratedPlanOutput, PlannerInputContext, ValidationResult } from '../types/planner';

/**
 * Parses HH:MM string and plan date string into a Date object (UTC).
 */
function parseTimeOnDate(dateStr: string, timeStr: string): Date {
  const [hours, minutes] = timeStr.split(':').map(Number);
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  date.setUTCHours(hours, minutes, 0, 0);
  return date;
}

/**
 * Validates a generated daily plan against strict AI Validation Rules.
 * Returns true if valid, or false with list of validation error descriptions.
 */
export function validatePlan(
  plan: GeneratedPlanOutput,
  input: PlannerInputContext
): ValidationResult {
  const errors: string[] = [];

  if (!plan || !Array.isArray(plan.items)) {
    return { valid: false, errors: ['Invalid plan structure: missing items array.'] };
  }

  // Rule 1: Check date consistency
  if (plan.plan_date !== input.date) {
    errors.push(`Plan date (${plan.plan_date}) does not match requested date (${input.date}).`);
  }

  // Rule 2: Every ref_id for task items must resolve to a real pending task
  const validTaskIds = new Set(input.pending_tasks.map((t) => t.id));
  for (const item of plan.items) {
    if (item.type === 'task') {
      if (!item.ref_id || !validTaskIds.has(item.ref_id)) {
        errors.push(`Task item '${item.reasoning_short}' references unknown task ID: ${item.ref_id}.`);
      }
    }
  }

  // Rule 3: Any same-day hard-deadline task must be included
  const todayStr = input.date;
  const hardDeadlineTasks = input.pending_tasks.filter((t) => {
    if (!t.is_hard_deadline || !t.deadline) return false;
    const deadlineDate = t.deadline.slice(0, 10);
    return deadlineDate === todayStr;
  });

  const scheduledTaskRefIds = new Set(
    plan.items.filter((i) => i.type === 'task' && i.ref_id).map((i) => i.ref_id!)
  );

  for (const hardTask of hardDeadlineTasks) {
    if (!scheduledTaskRefIds.has(hardTask.id)) {
      errors.push(`Same-day hard-deadline task '${hardTask.title}' (ID: ${hardTask.id}) was omitted from the plan.`);
    }
  }

  // Rule 4: Required nudges present (eat, hydrate, move, rest)
  if (input.nudge_requirements.length > 0) {
    const scheduledNudgeTypes = new Set(
      plan.items.filter((i) => i.type === 'nudge' && i.nudge_type).map((i) => i.nudge_type!)
    );
    for (const reqNudge of input.nudge_requirements) {
      if (!scheduledNudgeTypes.has(reqNudge)) {
        errors.push(`Required nudge '${reqNudge}' is missing from the plan.`);
      }
    }
  }

  // Rule 5: Time window & overlap checks
  const wakeTime = parseTimeOnDate(input.date, input.user_preferences.wake_time);
  const sleepTime = parseTimeOnDate(input.date, input.user_preferences.sleep_time);

  // Convert plan items to intervals and check boundaries
  const parsedItems = plan.items.map((item, idx) => {
    const start = new Date(item.scheduled_time);
    const duration = item.duration_minutes || 15;
    const end = new Date(start.getTime() + duration * 60 * 1000);
    return { idx, item, start, end };
  });

  for (const { item, start, end } of parsedItems) {
    if (isNaN(start.getTime())) {
      errors.push(`Invalid scheduled_time format for item: ${item.reasoning_short}`);
      continue;
    }
    // Check inside wake_time - sleep_time window
    if (start < wakeTime) {
      errors.push(`Item scheduled before wake time (${input.user_preferences.wake_time}): ${start.toISOString()}`);
    }
    if (end > sleepTime) {
      errors.push(`Item finishes after sleep time (${input.user_preferences.sleep_time}): ${end.toISOString()}`);
    }
  }

  // Check overlaps by sorting by start time
  const sortedItems = [...parsedItems].sort((a, b) => a.start.getTime() - b.start.getTime());
  for (let i = 0; i < sortedItems.length - 1; i++) {
    const current = sortedItems[i];
    const next = sortedItems[i + 1];
    if (current.end > next.start) {
      errors.push(
        `Overlapping schedule detected between '${current.item.reasoning_short}' (ends ${current.end.toISOString()}) and '${next.item.reasoning_short}' (starts ${next.start.toISOString()}).`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
