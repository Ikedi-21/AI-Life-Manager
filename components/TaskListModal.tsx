'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { ClipboardList, Trash2, CheckCircle2, X } from 'lucide-react';
import { supabase } from '../lib/supabase/client';

export interface BacklogTask {
  id: string;
  title: string;
  description: string | null;
  estimated_duration: number;
  effort_level: 'low' | 'medium' | 'high';
  energy_required: 'low' | 'medium' | 'high';
  deadline: string | null;
  is_hard_deadline: boolean;
  preferred_time_block: 'morning' | 'afternoon' | 'night' | 'none';
  status: 'pending' | 'completed' | 'cancelled';
  created_at: string;
}

interface TaskListModalProps {
  isOpen: boolean;
  userId: string | null;
  onClose: () => void;
  onRefreshTodayPlan?: () => void;
}

export const TaskListModal: React.FC<TaskListModalProps> = ({
  isOpen,
  userId,
  onClose,
  onRefreshTodayPlan,
}) => {
  const t = useTranslations('backlog');

  const [tasks, setTasks] = useState<BacklogTask[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [confirmDeleteTask, setConfirmDeleteTask] = useState<BacklogTask | null>(null);

  const fetchTasks = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTasks((data || []) as BacklogTask[]);
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (isOpen) {
      fetchTasks();
    }
  }, [isOpen, fetchTasks]);

  if (!isOpen) return null;

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'pending') return t.status === 'pending';
    if (filter === 'completed') return t.status === 'completed' || (t.status as string) === 'done';
    return true;
  });

  const handleDeleteTask = async (task: BacklogTask) => {
    setConfirmDeleteTask(null);
    setDeletingTaskId(task.id);

    try {
      const { error: taskError } = await supabase
        .from('tasks')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', task.id);

      if (taskError) throw taskError;

      await supabase.from('plan_items').delete().eq('ref_id', task.id);

      setTasks((prev) => prev.filter((t) => t.id !== task.id));

      if (onRefreshTodayPlan) {
        onRefreshTodayPlan();
      }
    } catch (err: any) {
      console.error(
        'Failed to soft-delete task:',
        err.message,
        err.details,
        err.hint,
        err.code
      );
    } finally {
      setDeletingTaskId(null);
    }
  };

  const effortColors: Record<string, string> = {
    low: 'bg-moss/10 text-moss border-moss/20',
    medium: 'bg-brass/10 text-brass border-brass/20',
    high: 'bg-sienna/10 text-sienna border-sienna/20',
  };

  const getFilterLabel = (key: 'all' | 'pending' | 'completed') => {
    switch (key) {
      case 'all':
        return t('filterAll');
      case 'pending':
        return t('filterPending');
      case 'completed':
        return t('filterCompleted');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/85">
      <div className="bg-ink-light border border-slate-ui/15 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md p-4 sm:p-5 space-y-4 max-h-[92dvh] sm:max-h-[85vh] flex flex-col shadow-2xl safe-area-bottom">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-ui/15 pb-3 shrink-0">
          <div className="flex items-center space-x-2">
            <ClipboardList className="w-5 h-5 text-brass" strokeWidth={1.75} />
            <h2 className="text-base font-display font-bold text-parchment">
              {t('title')}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="min-h-11 min-w-11 text-slate-ui hover:text-parchment p-2 -mr-2 transition-colors">
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {(['all', 'pending', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-11 px-3 py-2 text-xs font-mono rounded-lg capitalize border transition-colors ${
                filter === tab
                  ? 'bg-brass text-ink font-semibold border-brass'
                  : 'bg-ink hover:bg-ink-hover text-slate-light border-slate-ui/20'
              }`}
            >
              {getFilterLabel(tab)} ({tasks.filter((t) => (tab === 'all' ? true : tab === 'completed' ? (t.status === 'completed' || (t.status as string) === 'done') : t.status === tab)).length})
            </button>
          ))}
        </div>

        {/* Task List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {isLoading ? (
            <div className="py-8 text-center text-xs font-mono text-slate-light flex items-center justify-center space-x-2">
              <div className="w-4 h-4 border-2 border-brass border-t-transparent rounded-full animate-spin" />
              <span>{t('loading')}</span>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono text-slate-light/60 bg-ink/40 rounded-xl border border-dashed border-slate-ui/10">
              {t('empty', { filter: getFilterLabel(filter).toLowerCase() })}
            </div>
          ) : (
            filteredTasks.map((task) => {
              const isCompleted = task.status === 'completed' || (task.status as string) === 'done';
              const isDeleting = deletingTaskId === task.id;

              return (
                <div
                  key={task.id}
                  className={`p-3.5 bg-ink border rounded-xl space-y-2 transition-all duration-300 ${
                    isDeleting
                      ? 'opacity-0 scale-95 transform'
                      : isCompleted
                      ? 'border-moss/20 bg-moss/5'
                      : 'border-slate-ui/15 hover:border-slate-ui/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border uppercase flex items-center space-x-1 ${
                            isCompleted
                              ? 'bg-moss/15 text-moss border-moss/30'
                              : 'bg-slate-ui/10 text-slate-light border-slate-ui/20'
                          }`}
                        >
                          {isCompleted && <CheckCircle2 className="w-3 h-3 text-moss" strokeWidth={2} />}
                          <span>{isCompleted ? t('completedStatus') : t('pendingStatus')}</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-ui">
                          {task.estimated_duration}m
                        </span>
                      </div>
                      <h4
                        className={`text-sm font-semibold mt-1 leading-snug break-words ${
                          isCompleted ? 'line-through text-slate-light' : 'text-parchment'
                        }`}
                      >
                        {task.title}
                      </h4>
                      {task.description && (
                        <p className="text-xs text-slate-light/80 mt-0.5">{task.description}</p>
                      )}
                    </div>

                    {/* Prominent Visible Delete Button */}
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteTask(task)}
                    className="min-h-11 px-2.5 py-2 bg-sienna/15 hover:bg-sienna/30 text-sienna border border-sienna/30 rounded-lg text-xs font-semibold flex items-center space-x-1 shrink-0 transition-colors"
                      title={t('deleteTooltip')}
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>{t('deleteButton')}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-light pt-1 border-t border-slate-ui/10">
                    <div className="flex items-center space-x-1.5">
                      <span className={`px-1.5 py-0.5 rounded border ${effortColors[task.effort_level] || effortColors.medium}`}>
                        {t('effortFormat', { level: task.effort_level })}
                      </span>
                      {task.preferred_time_block !== 'none' && (
                        <span className="px-1.5 py-0.5 bg-ink-light border border-slate-ui/15 rounded text-brass capitalize">
                          {task.preferred_time_block}
                        </span>
                      )}
                    </div>
                    {task.deadline && (
                      <span className="text-sienna">
                        {t('dueFormat', { date: new Date(task.deadline).toLocaleDateString() })}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmDeleteTask && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/90">
          <div className="bg-ink-light border border-sienna/30 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-xs p-4 sm:p-5 space-y-3 shadow-2xl safe-area-bottom">
            <div className="flex items-center space-x-2 text-sienna">
              <Trash2 className="w-5 h-5" strokeWidth={1.75} />
              <h3 className="text-sm font-display font-bold text-parchment">
                {t('confirmTitle')}
              </h3>
            </div>
            <p className="text-xs text-slate-light leading-relaxed">
              {t('confirmBody', { title: confirmDeleteTask.title })}
              <br />
              <span className="text-[11px] text-brass block mt-1">
                {t('confirmNote')}
              </span>
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-ui/15">
              <button
                type="button"
                onClick={() => setConfirmDeleteTask(null)}
              className="min-h-11 px-3 py-2 bg-ink hover:bg-ink-hover text-slate-light rounded-lg text-xs font-semibold border border-slate-ui/15"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={() => handleDeleteTask(confirmDeleteTask)}
              className="min-h-11 px-3.5 py-2 bg-sienna hover:bg-sienna/90 text-parchment rounded-lg text-xs font-semibold transition-colors"
            >
              {t('deleteTask')}
            </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
