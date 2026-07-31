'use client';

import React, { useState } from 'react';
import { calibrateTask, TaskCompletion } from '../../../supabase/functions/generate-plan/calibration';

export default function CalibrationSandboxPage() {
  const [completions, setCompletions] = useState<TaskCompletion[]>([
    // Group: Low (4 completions)
    { id: '1', user_id: 'u1', task_id: 't1', estimated_effort_minutes: 30, actual_effort_minutes: 45, task_energy_requirement: 'low', completed_at: '' },
    { id: '2', user_id: 'u1', task_id: 't2', estimated_effort_minutes: 20, actual_effort_minutes: 30, task_energy_requirement: 'low', completed_at: '' },
    { id: '3', user_id: 'u1', task_id: 't3', estimated_effort_minutes: 45, actual_effort_minutes: 60, task_energy_requirement: 'low', completed_at: '' },
    { id: '4', user_id: 'u1', task_id: 't4', estimated_effort_minutes: 30, actual_effort_minutes: 50, task_energy_requirement: 'low', completed_at: '' },
    // Group: Medium (5 completions) - Ratio = (60+45+90+30+80)/(30+30+60+30+60) = 305 / 210 = 1.45x
    { id: '5', user_id: 'u1', task_id: 't5', estimated_effort_minutes: 30, actual_effort_minutes: 60, task_energy_requirement: 'medium', completed_at: '' },
    { id: '6', user_id: 'u1', task_id: 't6', estimated_effort_minutes: 30, actual_effort_minutes: 45, task_energy_requirement: 'medium', completed_at: '' },
    { id: '7', user_id: 'u1', task_id: 't7', estimated_effort_minutes: 60, actual_effort_minutes: 90, task_energy_requirement: 'medium', completed_at: '' },
    { id: '8', user_id: 'u1', task_id: 't8', estimated_effort_minutes: 30, actual_effort_minutes: 30, task_energy_requirement: 'medium', completed_at: '' },
    { id: '9', user_id: 'u1', task_id: 't9', estimated_effort_minutes: 60, actual_effort_minutes: 80, task_energy_requirement: 'medium', completed_at: '' },
    // Group: High (6 completions) - Ratio = (30+15+20+15+35+25)/(60+60+60+60+60+60) = 140 / 360 = 0.38x -> Clamps to 0.5x
    { id: '10', user_id: 'u1', task_id: 't10', estimated_effort_minutes: 60, actual_effort_minutes: 30, task_energy_requirement: 'high', completed_at: '' },
    { id: '11', user_id: 'u1', task_id: 't11', estimated_effort_minutes: 60, actual_effort_minutes: 15, task_energy_requirement: 'high', completed_at: '' },
    { id: '12', user_id: 'u1', task_id: 't12', estimated_effort_minutes: 60, actual_effort_minutes: 20, task_energy_requirement: 'high', completed_at: '' },
    { id: '13', user_id: 'u1', task_id: 't13', estimated_effort_minutes: 60, actual_effort_minutes: 15, task_energy_requirement: 'high', completed_at: '' },
    { id: '14', user_id: 'u1', task_id: 't14', estimated_effort_minutes: 60, actual_effort_minutes: 35, task_energy_requirement: 'high', completed_at: '' },
    { id: '15', user_id: 'u1', task_id: 't15', estimated_effort_minutes: 60, actual_effort_minutes: 25, task_energy_requirement: 'high', completed_at: '' },
  ]);

  // Form states for adding completion record
  const [newEst, setNewEst] = useState(30);
  const [newAct, setNewAct] = useState(45);
  const [newEnergy, setNewEnergy] = useState<'low' | 'medium' | 'high'>('medium');

  // Form states for the pending task
  const [taskEst, setTaskEst] = useState(30);
  const [taskEnergy, setTaskEnergy] = useState<'low' | 'medium' | 'high'>('medium');

  const addCompletion = (e: React.FormEvent) => {
    e.preventDefault();
    const id = (completions.length + 1).toString();
    const record: TaskCompletion = {
      id,
      user_id: 'u1',
      task_id: `t${id}`,
      estimated_effort_minutes: Number(newEst),
      actual_effort_minutes: Number(newAct),
      task_energy_requirement: newEnergy,
      completed_at: new Date().toISOString(),
    };
    setCompletions([record, ...completions]);
  };

  const deleteCompletion = (id: string) => {
    setCompletions(completions.filter((c) => c.id !== id));
  };

  // Run calibration logic
  const calibration = calibrateTask(completions, taskEst, taskEnergy);

  const groupCompletions = completions.filter((c) => c.task_energy_requirement === taskEnergy);
  const completionsCount = groupCompletions.length;

  const sumActual = groupCompletions.reduce((sum, c) => sum + c.actual_effort_minutes, 0);
  const sumEstimated = groupCompletions.reduce((sum, c) => sum + c.estimated_effort_minutes, 0);
  const rawRatio = sumEstimated > 0 ? sumActual / sumEstimated : 0;

  return (
    <div className="min-h-screen bg-ink text-parchment p-8 flex flex-col items-center justify-start space-y-8 font-sans">
      <div className="max-w-2xl w-full text-center space-y-2">
        <h1 className="font-display font-bold text-2xl text-brass">Effort Calibration Sandbox</h1>
        <p className="text-xs text-slate-light">
          Verify task estimation calibration logic. Compares historical estimates vs. actuals, groups by energy fit, clamps the calibration ratio to [0.5x - 2.5x], and outputs rounded calibrated task times.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl w-full">
        {/* Left Side: Pending Task Input & Calibration Result */}
        <div className="space-y-6">
          <div className="bg-ink-light border border-slate-ui/15 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-mono text-brass uppercase tracking-wider">1. Test Pending Task</h2>
            
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-light mb-1">Estimated Effort (Minutes)</label>
                <input
                  type="number"
                  min={5}
                  max={480}
                  step={5}
                  value={taskEst}
                  onChange={(e) => setTaskEst(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-ink border border-slate-ui/20 rounded-lg text-parchment font-mono focus:outline-none focus:border-brass"
                />
              </div>

              <div>
                <label className="block text-slate-light mb-1">Task Energy Requirement</label>
                <select
                  value={taskEnergy}
                  onChange={(e) => setTaskEnergy(e.target.value as 'low' | 'medium' | 'high')}
                  className="w-full px-3 py-2 bg-ink border border-slate-ui/20 rounded-lg text-parchment focus:outline-none focus:border-brass"
                />
              </div>
            </div>
          </div>

          <div className="bg-ink-light border border-slate-ui/15 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-mono text-brass uppercase tracking-wider">2. Calibration Result</h2>
            
            <div className="font-mono text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-ui">Completions in "{taskEnergy}" group:</span>
                <span className={completionsCount >= 5 ? 'text-moss font-bold' : 'text-sienna font-bold'}>
                  {completionsCount} (requires &ge; 5)
                </span>
              </div>

              {completionsCount > 0 && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-ui">Total Estimated / Actual:</span>
                    <span className="text-slate-light">{sumEstimated}m / {sumActual}m</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-ui">Raw Group Ratio:</span>
                    <span className="text-slate-light">{rawRatio.toFixed(2)}x</span>
                  </div>
                </>
              )}

              <div className="border-t border-slate-ui/15 pt-2 flex justify-between items-center text-sm">
                <span className="text-slate-light font-bold">Calibrated Effort:</span>
                {calibration ? (
                  <div className="text-right">
                    <span className="text-brass font-bold text-base">{calibration.calibratedMinutes} mins</span>
                    <p className="text-[10px] text-slate-ui">Capped Ratio: {calibration.ratio.toFixed(2)}x</p>
                  </div>
                ) : (
                  <span className="text-slate-ui italic">Omitted (No calibration applied)</span>
                )}
              </div>
            </div>
          </div>

          {/* Add Mock Record */}
          <form onSubmit={addCompletion} className="bg-ink-light border border-slate-ui/15 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-mono text-brass uppercase tracking-wider">3. Add History Record</h2>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block text-slate-ui mb-1">Estimate</label>
                <input
                  type="number"
                  min={5}
                  value={newEst}
                  onChange={(e) => setNewEst(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-ink border border-slate-ui/20 rounded-lg font-mono text-parchment"
                />
              </div>
              <div>
                <label className="block text-slate-ui mb-1">Actual</label>
                <input
                  type="number"
                  min={1}
                  value={newAct}
                  onChange={(e) => setNewAct(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-ink border border-slate-ui/20 rounded-lg font-mono text-parchment"
                />
              </div>
              <div>
                <label className="block text-slate-ui mb-1">Energy</label>
                <select
                  value={newEnergy}
                  onChange={(e) => setNewEnergy(e.target.value as 'low' | 'medium' | 'high')}
                  className="w-full px-2 py-1.5 bg-ink border border-slate-ui/20 rounded-lg text-parchment"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2 bg-brass hover:bg-brass-hover text-ink text-xs font-semibold rounded-lg transition-colors"
            >
              Add Completed Task to History
            </button>
          </form>
        </div>

        {/* Right Side: Mock Completion History List */}
        <div className="bg-ink-light border border-slate-ui/15 rounded-2xl p-5 space-y-3 flex flex-col h-[480px]">
          <h2 className="text-sm font-mono text-brass uppercase tracking-wider">Mock Completion History</h2>
          
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 font-mono text-xs">
            {completions.map((c) => (
              <div key={c.id} className="p-2.5 bg-ink rounded-lg border border-slate-ui/10 flex items-center justify-between">
                <div>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase ${
                    c.task_energy_requirement === 'low'
                      ? 'bg-sienna-muted text-sienna'
                      : c.task_energy_requirement === 'medium'
                      ? 'bg-slate-muted text-slate-light'
                      : 'bg-moss-muted text-moss'
                  }`}>
                    {c.task_energy_requirement}
                  </span>
                  <span className="text-slate-light ml-2">Est: {c.estimated_effort_minutes}m | Act: {c.actual_effort_minutes}m</span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCompletion(c.id)}
                  className="text-sienna hover:text-sienna/80 font-bold p-1 text-[11px]"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <a href="/" className="text-xs font-mono text-brass hover:underline">
        ← Back to App
      </a>
    </div>
  );
}
