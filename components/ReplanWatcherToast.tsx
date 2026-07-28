'use client';

import React from 'react';

interface ReplanWatcherToastProps {
  isVisible: boolean;
  flaggedCount: number;
  onReviewChanges: () => void;
  onDismiss: () => void;
}

export const ReplanWatcherToast: React.FC<ReplanWatcherToastProps> = ({
  isVisible,
  flaggedCount,
  onReviewChanges,
  onDismiss,
}) => {
  if (!isVisible || flaggedCount === 0) return null;

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-full max-w-md px-4">
      <div className="bg-ink-light border border-brass/25 rounded-xl p-3.5 flex items-center justify-between space-x-3">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-brass/10 border border-brass/20 flex items-center justify-center text-sm shrink-0">
            ⏳
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-parchment truncate">Your day has shifted</p>
            <p className="text-[11px] text-slate-light truncate">
              {flaggedCount} item{flaggedCount > 1 ? 's' : ''} overran or skipped — want me to adjust the rest?
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-1.5 shrink-0">
          <button
            type="button"
            onClick={onReviewChanges}
            className="px-3 py-1.5 bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-bold transition-colors"
          >
            Review Changes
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
