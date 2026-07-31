import {
  GeneratedPlanOutput,
  PlanItemOutput,
  PlannerInputContext,
  ReplannerInputContext,
  PlannerTask,
  NudgeType,
} from './validator.ts';

function createISOString(dateStr: string, timeStr: string): string {
  const [hours, minutes] = (timeStr || '09:00').split(':').map(Number);
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  date.setUTCHours(hours || 9, minutes || 0, 0, 0);
  return date.toISOString();
}

function addMinutesToISO(isoStr: string, minutes: number): string {
  const date = new Date(isoStr);
  date.setMinutes(date.getMinutes() + minutes);
  return date.toISOString();
}

/**
 * Deterministic fallback planner for Edge Function execution.
 */
export function generateFallbackPlan(input: PlannerInputContext): GeneratedPlanOutput {
  const { date, user_preferences, current_energy, pending_tasks, nudge_requirements } = input;
  const planItems: PlanItemOutput[] = [];

  const workStartISO = createISOString(date, user_preferences.work_start || '09:00');
  const workEndISO = createISOString(date, user_preferences.work_end || '17:00');
  const totalWorkMinutes = (new Date(workEndISO).getTime() - new Date(workStartISO).getTime()) / (60 * 1000);
  const maxCapacityMinutes = Math.floor(totalWorkMinutes * 0.85);

  let scheduledTaskMinutes = 0;

  const sortedTasks = [...pending_tasks].sort((a: PlannerTask, b: PlannerTask) => {
    const aHardToday = a.is_hard_deadline && a.deadline?.startsWith(date) ? 1 : 0;
    const bHardToday = b.is_hard_deadline && b.deadline?.startsWith(date) ? 1 : 0;
    if (aHardToday !== bHardToday) return bHardToday - aHardToday;

    const energyOrder: Record<string, number> = { low: 1, medium: 2, high: 3 };
    const userVal = energyOrder[current_energy.level] || 2;

    const aFit = Math.abs((energyOrder[a.energy_requirement] || 2) - userVal);
    const bFit = Math.abs((energyOrder[b.energy_requirement] || 2) - userVal);
    if (aFit !== bFit) return aFit - bFit;

    const blockOrder: Record<string, number> = { morning: 1, none: 2, afternoon: 3, night: 4 };
    const aBlock = blockOrder[a.preferred_time_block || 'none'] || 2;
    const bBlock = blockOrder[b.preferred_time_block || 'none'] || 2;
    if (aBlock !== bBlock) return aBlock - bBlock;

    const aEffort = a.calibrated_effort_minutes ?? a.estimated_effort_minutes;
    const bEffort = b.calibrated_effort_minutes ?? b.estimated_effort_minutes;
    return aEffort - bEffort;
  });

  const scheduledNudges = new Set<NudgeType>();
  let currentTimeISO = workStartISO;

  const insertNudge = (nudgeType: NudgeType, duration: number, reasoning: string) => {
    planItems.push({
      type: 'nudge',
      ref_id: null,
      nudge_type: nudgeType,
      scheduled_time: currentTimeISO,
      duration_minutes: duration,
      reasoning_short: reasoning,
    });
    scheduledNudges.add(nudgeType);
    currentTimeISO = addMinutesToISO(currentTimeISO, duration + 5);
  };

  if (nudge_requirements.includes('eat')) {
    insertNudge('eat', 20, 'Morning meal break.');
  }

  let lastWasHigh = false;

  for (const task of sortedTasks) {
    const taskDuration = task.calibrated_effort_minutes ?? task.estimated_effort_minutes ?? 30;
    if (scheduledTaskMinutes + taskDuration > maxCapacityMinutes) {
      if (!task.is_hard_deadline || !task.deadline?.startsWith(date)) {
        continue;
      }
    }

    const isHigh = task.energy_requirement === 'high';
    if (lastWasHigh && isHigh && nudge_requirements.includes('rest')) {
      insertNudge('rest', 15, 'Rest buffer between intensive tasks.');
    }

    if (!scheduledNudges.has('move') && nudge_requirements.includes('move') && planItems.length >= 2) {
      insertNudge('move', 15, 'Midday movement break.');
    }

    const duration = task.calibrated_effort_minutes ?? task.estimated_effort_minutes ?? 30;
    planItems.push({
      type: 'task',
      ref_id: task.id,
      nudge_type: null,
      scheduled_time: currentTimeISO,
      duration_minutes: duration,
      reasoning_short: `Scheduled based on deadline and ${current_energy.level} energy level.`,
    });

    scheduledTaskMinutes += duration;
    currentTimeISO = addMinutesToISO(currentTimeISO, duration + 5);
    lastWasHigh = isHigh;

    if (!scheduledNudges.has('hydrate') && nudge_requirements.includes('hydrate')) {
      insertNudge('hydrate', 10, 'Hydration break.');
    }
  }

  for (const reqNudge of nudge_requirements) {
    if (!scheduledNudges.has(reqNudge)) {
      const durations: Record<NudgeType, number> = { eat: 30, hydrate: 10, move: 15, rest: 15 };
      insertNudge(reqNudge, durations[reqNudge], `Required ${reqNudge} health nudge.`);
    }
  }

  return {
    plan_date: date,
    items: planItems,
    ai_notes: `Fallback planner generated schedule for ${current_energy.level} energy state.`,
  };
}

/**
 * Mid-day deterministic fallback replanner for Edge Function.
 */
export function generateFallbackReplan(input: ReplannerInputContext): GeneratedPlanOutput {
  const { date, current_time, current_energy, pending_tasks, nudge_requirements_remaining, remaining_window, already_resolved_items } = input;
  const planItems: PlanItemOutput[] = [];

  const startTimeISO = current_time > remaining_window.start ? current_time : remaining_window.start;
  const windowEnd = new Date(remaining_window.end).getTime();

  let currentTimeISO = startTimeISO;

  const resolvedRefIds = new Set((already_resolved_items || []).map((r) => r.ref_id).filter(Boolean));
  const remainingPendingTasks = pending_tasks.filter((t) => !resolvedRefIds.has(t.id));

  const sorted = [...remainingPendingTasks].sort((a, b) => {
    const aHard = a.is_hard_deadline && a.deadline?.startsWith(date) ? 1 : 0;
    const bHard = b.is_hard_deadline && b.deadline?.startsWith(date) ? 1 : 0;
    if (aHard !== bHard) return bHard - aHard;

    const energyOrder: Record<string, number> = { low: 1, medium: 2, high: 3 };
    const userVal = energyOrder[current_energy.level] || 2;

    const aFit = Math.abs((energyOrder[a.energy_requirement] || 2) - userVal);
    const bFit = Math.abs((energyOrder[b.energy_requirement] || 2) - userVal);
    if (aFit !== bFit) return aFit - bFit;

    const blockOrder: Record<string, number> = { morning: 1, none: 2, afternoon: 3, night: 4 };
    const aBlock = blockOrder[a.preferred_time_block || 'none'] || 2;
    const bBlock = blockOrder[b.preferred_time_block || 'none'] || 2;
    if (aBlock !== bBlock) return aBlock - bBlock;

    const aEffort = a.calibrated_effort_minutes ?? a.estimated_effort_minutes;
    const bEffort = b.calibrated_effort_minutes ?? b.estimated_effort_minutes;
    return aEffort - bEffort;
  });

  const scheduledNudges = new Set<NudgeType>();
  const deprioritizedTasks: string[] = [];

  const insertNudge = (nudgeType: NudgeType, duration: number, reasoning: string) => {
    const nextEnd = new Date(currentTimeISO).getTime() + duration * 60 * 1000;
    if (nextEnd <= windowEnd) {
      planItems.push({
        type: 'nudge',
        ref_id: null,
        nudge_type: nudgeType,
        scheduled_time: currentTimeISO,
        duration_minutes: duration,
        reasoning_short: reasoning,
      });
      scheduledNudges.add(nudgeType);
      currentTimeISO = addMinutesToISO(currentTimeISO, duration + 5);
    }
  };

  let lastWasHigh = false;

  for (const task of sorted) {
    const duration = task.calibrated_effort_minutes ?? task.estimated_effort_minutes ?? 30;
    const itemEndTime = new Date(currentTimeISO).getTime() + duration * 60 * 1000;

    if (itemEndTime > windowEnd) {
      deprioritizedTasks.push(task.title);
      continue;
    }

    const isHigh = task.energy_requirement === 'high';
    if (lastWasHigh && isHigh && nudge_requirements_remaining.includes('rest')) {
      insertNudge('rest', 15, 'Rest buffer in remaining afternoon.');
    }

    planItems.push({
      type: 'task',
      ref_id: task.id,
      nudge_type: null,
      scheduled_time: currentTimeISO,
      duration_minutes: duration,
      reasoning_short: `Replanned for remaining day based on ${current_energy.level} energy state.`,
    });

    currentTimeISO = addMinutesToISO(currentTimeISO, duration + 5);
    lastWasHigh = isHigh;

    if (!scheduledNudges.has('hydrate') && nudge_requirements_remaining.includes('hydrate')) {
      insertNudge('hydrate', 10, 'Replanned hydration check.');
    }
  }

  for (const reqNudge of nudge_requirements_remaining) {
    if (!scheduledNudges.has(reqNudge)) {
      const durations: Record<NudgeType, number> = { eat: 30, hydrate: 10, move: 15, rest: 15 };
      insertNudge(reqNudge, durations[reqNudge], `Replanned ${reqNudge} health nudge.`);
    }
  }

  const aiNotes = deprioritizedTasks.length > 0
    ? `Replanned schedule starting at ${startTimeISO.slice(11, 16)}. Deprioritized ${deprioritizedTasks.length} task(s) due to remaining time constraints: ${deprioritizedTasks.join(', ')}.`
    : `Replanned schedule starting at ${startTimeISO.slice(11, 16)} for ${current_energy.level} energy state.`;

  return {
    plan_date: date,
    items: planItems,
    ai_notes: aiNotes,
  };
}
