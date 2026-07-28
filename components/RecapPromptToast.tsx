'use client';

import React from 'react';

interface RecapPromptToastProps {
  isVisible: boolean;
  onOpenRecap: () => void;
  onDismiss: () => void;
}

export const RecapPromptToast: React.FC<RecapPromptToastProps> = ({
  isVisible,
  onOpenRecap,
  onDismiss,
}) => {
  if (!isVisible) return null;

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-full max-w-md px-4">
      <div className="bg-ink-light border border-slate-ui/20 rounded-xl p-3.5 flex items-center justify-between space-x-3">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-ui/10 border border-slate-ui/15 flex items-center justify-center text-sm shrink-0">
            🌙
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-parchment truncate">Day Wrap-Up</p>
            <p className="text-[11px] text-slate-light truncate">
              Ready for today&apos;s recap?
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenRecap}
            className="px-3 py-1.5 bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-bold transition-colors"
          >
            View Recap
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="p-1.5 text-slate-ui hover:text-parchment text-xs transition-colors"
            title="Dismiss"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
};
