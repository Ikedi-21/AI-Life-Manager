'use client';

import React from 'react';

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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/85">
      <div className="bg-ink-light border border-brass/20 rounded-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-brass/10 border border-brass/20 flex items-center justify-center text-brass text-lg font-mono font-bold">
            +
          </div>
          <div>
            <h3 className="text-sm font-display font-bold text-parchment">Add to Today&apos;s Plan?</h3>
            <p className="text-xs text-slate-light font-medium truncate max-w-[200px]">
              &quot;{taskTitle}&quot;
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-light">
          A plan is already committed for today. Would you like AI to adjust your remaining schedule to fit this task?
        </p>

        <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-ui/15">
          <button
            type="button"
            onClick={onKeepInBacklog}
            className="px-3.5 py-2 bg-ink hover:bg-ink-hover text-slate-light rounded-lg text-xs font-semibold border border-slate-ui/15 transition-colors"
          >
            No, Keep in Backlog
          </button>

          <button
            type="button"
            onClick={onConfirmReplan}
            className="px-4 py-2 bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-bold transition-colors"
          >
            Yes, Replan Today
          </button>
        </div>
      </div>
    </div>
  );
};
