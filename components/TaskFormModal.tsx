'use client';

import React, { useState } from 'react';

export interface CreateTaskPayload {
  title: string;
  description?: string;
  estimated_duration: number;
  effort_level: 'low' | 'medium' | 'high';
  energy_required: 'low' | 'medium' | 'high';
  deadline?: string | null;
  is_hard_deadline: boolean;
}

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (task: CreateTaskPayload) => Promise<void>;
}

export const TaskFormModal: React.FC<TaskFormModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [estimatedDuration, setEstimatedDuration] = useState(30);
  const [effortLevel, setEffortLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const [energyRequired, setEnergyRequired] = useState<'low' | 'medium' | 'high'>('medium');
  const [deadline, setDeadline] = useState('');
  const [isHardDeadline, setIsHardDeadline] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || undefined,
        estimated_duration: Number(estimatedDuration),
        effort_level: effortLevel,
        energy_required: energyRequired,
        deadline: deadline ? new Date(deadline).toISOString() : null,
        is_hard_deadline: isHardDeadline,
      });
      // Reset form
      setTitle('');
      setDescription('');
      setEstimatedDuration(30);
      setEffortLevel('medium');
      setEnergyRequired('medium');
      setDeadline('');
      setIsHardDeadline(false);
      onClose();
    } catch (err) {
      console.error('Failed to create task:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClasses = "w-full px-3 py-2 bg-ink border border-slate-ui/20 rounded-lg text-sm text-parchment placeholder-slate-ui focus:outline-none focus:border-brass transition-colors";
  const labelClasses = "block text-xs font-semibold text-parchment mb-1";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/85">
      <div className="bg-ink-light border border-slate-ui/15 rounded-2xl w-full max-w-md p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-ui/15 pb-3">
          <h2 className="text-base font-display font-bold text-parchment flex items-center space-x-2">
            <span className="text-brass">+</span>
            <span>New Structured Task</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-ui hover:text-parchment text-lg p-1 transition-colors"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className={labelClasses}>Title *</label>
            <input
              type="text"
              required
              placeholder="e.g., Review project proposal"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClasses}
            />
          </div>

          <div>
            <label className={labelClasses}>Description</label>
            <textarea
              rows={2}
              placeholder="Optional details or context..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClasses}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClasses}>
                Duration <span className="font-mono text-slate-light">(mins)</span>
              </label>
              <input
                type="number"
                min={5}
                max={480}
                step={5}
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(Number(e.target.value))}
                className={`${inputClasses} font-mono`}
              />
            </div>

            <div>
              <label className={labelClasses}>Effort Level</label>
              <select
                value={effortLevel}
                onChange={(e) => setEffortLevel(e.target.value as 'low' | 'medium' | 'high')}
                className={inputClasses}
              >
                <option value="low">Low Effort</option>
                <option value="medium">Medium Effort</option>
                <option value="high">High Effort</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClasses}>
                Energy Required
              </label>
              <select
                value={energyRequired}
                onChange={(e) => setEnergyRequired(e.target.value as 'low' | 'medium' | 'high')}
                className={inputClasses}
              >
                <option value="low">Low Energy</option>
                <option value="medium">Medium Energy</option>
                <option value="high">High Energy</option>
              </select>
            </div>

            <div>
              <label className={labelClasses}>Deadline</label>
              <input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className={`${inputClasses} text-xs font-mono`}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center space-x-2 text-xs font-medium text-parchment cursor-pointer">
              <input
                type="checkbox"
                checked={isHardDeadline}
                onChange={(e) => setIsHardDeadline(e.target.checked)}
                className="w-4 h-4 rounded border-slate-ui/30 bg-ink text-brass focus:ring-brass accent-brass"
              />
              <span>Hard Deadline <span className="text-sienna font-mono text-[10px]">(Must complete today)</span></span>
            </label>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-ui/15">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-ink hover:bg-ink-hover text-slate-light rounded-lg text-xs font-semibold border border-slate-ui/15 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title.trim()}
              className="px-5 py-2 bg-brass hover:bg-brass-hover disabled:opacity-50 text-ink rounded-lg text-xs font-semibold transition-colors"
            >
              {isSubmitting ? 'Saving...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
