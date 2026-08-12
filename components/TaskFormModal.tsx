'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Plus, X } from 'lucide-react';

export interface CreateTaskPayload {
  title: string;
  description?: string;
  estimated_duration: number;
  effort_level: 'low' | 'medium' | 'high';
  energy_required: 'low' | 'medium' | 'high';
  deadline?: string | null;
  is_hard_deadline: boolean;
  preferred_time_block: 'morning' | 'afternoon' | 'night' | 'none';
}

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (task: CreateTaskPayload) => Promise<void>;
}

export const TaskFormModal: React.FC<TaskFormModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const t = useTranslations('newTask');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [estimatedDuration, setEstimatedDuration] = useState(30);
  const [effortLevel, setEffortLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const [energyRequired, setEnergyRequired] = useState<'low' | 'medium' | 'high'>('medium');
  const [deadline, setDeadline] = useState('');
  const [isHardDeadline, setIsHardDeadline] = useState(false);
  const [preferredTimeBlock, setPreferredTimeBlock] = useState<'morning' | 'afternoon' | 'night' | 'none'>('none');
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
        preferred_time_block: preferredTimeBlock,
      });
      setTitle('');
      setDescription('');
      setEstimatedDuration(30);
      setEffortLevel('medium');
      setEnergyRequired('medium');
      setDeadline('');
      setIsHardDeadline(false);
      setPreferredTimeBlock('none');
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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/85">
      <div className="bg-ink-light border border-slate-ui/15 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md p-4 sm:p-5 space-y-4 max-h-[92dvh] overflow-y-auto safe-area-bottom">
        <div className="flex items-center justify-between border-b border-slate-ui/15 pb-3">
          <h2 className="text-base font-display font-bold text-parchment flex items-center space-x-2">
            <Plus className="w-5 h-5 text-brass" strokeWidth={2} />
            <span>{t('title')}</span>
          </h2>
          <button type="button" onClick={onClose} className="min-h-11 min-w-11 text-slate-ui hover:text-parchment p-2 -mr-2 transition-colors">
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className={labelClasses}>{t('titleLabel')}</label>
            <input
              type="text"
              required
              placeholder={t('titlePlaceholder')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClasses}
            />
          </div>

          <div>
            <label className={labelClasses}>{t('descriptionLabel')}</label>
            <textarea
              rows={2}
              placeholder={t('descriptionPlaceholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClasses}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClasses}>{t('durationLabel')}</label>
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
              <label className={labelClasses}>{t('effortLabel')}</label>
              <select
                value={effortLevel}
                onChange={(e) => setEffortLevel(e.target.value as 'low' | 'medium' | 'high')}
                className={inputClasses}
              >
                <option value="low">{t('effortLow')}</option>
                <option value="medium">{t('effortMedium')}</option>
                <option value="high">{t('effortHigh')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClasses}>{t('energyLabel')}</label>
              <select
                value={energyRequired}
                onChange={(e) => setEnergyRequired(e.target.value as 'low' | 'medium' | 'high')}
                className={inputClasses}
              >
                <option value="low">{t('energyLow')}</option>
                <option value="medium">{t('energyMedium')}</option>
                <option value="high">{t('energyHigh')}</option>
              </select>
            </div>

            <div>
              <label className={labelClasses}>{t('deadlineLabel')}</label>
              <input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className={`${inputClasses} text-xs font-mono`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClasses}>{t('timeBlockLabel')}</label>
              <select
                value={preferredTimeBlock}
                onChange={(e) => setPreferredTimeBlock(e.target.value as 'morning' | 'afternoon' | 'night' | 'none')}
                className={inputClasses}
              >
                <option value="none">{t('noPreference')}</option>
                <option value="morning">{t('morning')}</option>
                <option value="afternoon">{t('afternoon')}</option>
                <option value="night">{t('night')}</option>
              </select>
            </div>

            <div className="flex items-end pb-1">
              <label className="flex items-center space-x-2 text-xs font-medium text-parchment cursor-pointer">
                <input
                  type="checkbox"
                  checked={isHardDeadline}
                  onChange={(e) => setIsHardDeadline(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-ui/30 bg-ink text-brass focus:ring-brass accent-brass"
                />
                <span>
                  {t('hardDeadlineLabel')} <span className="text-sienna font-mono text-[10px]">{t('hardDeadlineSub')}</span>
                </span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-ui/15">
            <button type="button" onClick={onClose} className="min-h-11 px-4 py-2 bg-ink hover:bg-ink-hover text-slate-light rounded-lg text-xs font-semibold border border-slate-ui/15 transition-colors">
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title.trim()}
              className="min-h-11 px-5 py-2 bg-brass hover:bg-brass-hover disabled:opacity-50 text-ink rounded-lg text-xs font-semibold transition-colors"
            >
              {isSubmitting ? t('saving') : t('createAction')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
