'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';

interface AddTaskReplanPromptModalProps {
  isOpen: boolean;
  taskTitle: string;
  onConfirmReplan: () => void;
  onKeepInBacklog: () => void;
}

export const AddTaskReplanPromptModal: React.FC<AddTaskReplanPromptModalProps> = ({
  isOpen,
  taskTitle,
  onConfirmReplan,
  onKeepInBacklog,
}) => {
  const t = useTranslations('addTaskReplan');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/85">
      <div className="bg-ink-light border border-brass/20 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm p-4 sm:p-5 space-y-4 shadow-xl safe-area-bottom">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-brass/10 border border-brass/20 flex items-center justify-center shrink-0">
            <Plus className="w-5 h-5 text-brass" strokeWidth={2.25} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-display font-bold text-parchment">{t('title')}</h3>
          <p className="text-xs text-slate-light font-medium truncate max-w-[65vw] sm:max-w-[200px]">
            &quot;{taskTitle}&quot;
          </p>
          </div>
        </div>

        <p className="text-xs text-slate-light">
          {t('sub')}
        </p>

        <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-ui/15">
          <button type="button" onClick={onKeepInBacklog} className="min-h-11 px-3.5 py-2 bg-ink hover:bg-ink-hover text-slate-light rounded-lg text-xs font-semibold border border-slate-ui/15 transition-colors">
            {t('keepInBacklog')}
          </button>

          <button
            type="button"
            onClick={onConfirmReplan}
            className="min-h-11 px-4 py-2 bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-bold transition-colors"
          >
            {t('replanToday')}
          </button>
        </div>
      </div>
    </div>
  );
};
