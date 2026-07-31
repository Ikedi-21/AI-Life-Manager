export interface TaskCompletion {
  id: string;
  user_id: string;
  task_id: string;
  estimated_effort_minutes: number;
  actual_effort_minutes: number;
  task_energy_requirement: 'low' | 'medium' | 'high';
  completed_at: string;
}

export interface CalibrationResult {
  ratio: number;
  calibratedMinutes: number;
  completionsCount: number;
}

/**
 * Calculates calibrated effort minutes for a pending task based on historical completions.
 * 
 * Rules:
 * 1. Filter completions matching the task's energy requirement.
 * 2. Only calculate if there are at least 5 completions in that group.
 * 3. Cap the ratio between 0.5x and 2.5x.
 * 4. Round the calibrated time to the nearest 5 minutes (minimum 5 minutes).
 */
export function calibrateTask(
  completions: TaskCompletion[],
  taskEstimate: number,
  taskEnergy: 'low' | 'medium' | 'high'
): CalibrationResult | null {
  // Filter completions for this energy requirement
  const groupCompletions = completions.filter(
    (c) => c.task_energy_requirement === taskEnergy
  );

  const count = groupCompletions.length;
  if (count < 5) {
    return null; // Insufficient data
  }

  // Calculate averages
  const sumActual = groupCompletions.reduce((sum, c) => sum + c.actual_effort_minutes, 0);
  const sumEstimated = groupCompletions.reduce((sum, c) => sum + c.estimated_effort_minutes, 0);

  if (sumEstimated === 0) {
    return null; // Prevent division by zero
  }

  const avgActual = sumActual / count;
  const avgEstimated = sumEstimated / count;
  
  // Calculate raw ratio
  let ratio = avgActual / avgEstimated;

  // Cap ratio to range [0.5, 2.5]
  ratio = Math.max(0.5, Math.min(2.5, ratio));

  // Compute calibrated minutes, rounded to nearest 5 minutes, minimum 5 minutes
  const rawCalibrated = taskEstimate * ratio;
  const calibratedMinutes = Math.max(5, Math.round(rawCalibrated / 5) * 5);

  return {
    ratio,
    calibratedMinutes,
    completionsCount: count,
  };
}
