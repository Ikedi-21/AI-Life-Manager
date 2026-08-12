'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Clock, X } from 'lucide-react';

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
  const t = useTranslations('replanWatcher');

  if (!isVisible || flaggedCount === 0) return null;

  return (
    <div className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-full max-w-md px-4">
      <div className="bg-ink-light border border-brass/25 rounded-xl p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-brass/10 border border-brass/20 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4 text-brass" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-parchment truncate">{t('dayShiftedTitle')}</p>
            <p className="text-[11px] text-slate-light truncate">
              {t('dayShiftedSub', { count: flaggedCount, plural: flaggedCount > 1 ? 's' : '' })}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end space-x-1.5 shrink-0">
          <button
            type="button"
            onClick={onReviewChanges}
            className="min-h-11 px-3 py-2 bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-bold transition-colors"
          >
            {t('reviewChanges')}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-11 min-w-11 p-2 text-slate-ui hover:text-parchment text-xs transition-colors"
            title={t('dismissTooltip')}
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  );
};
