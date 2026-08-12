'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Moon, X } from 'lucide-react';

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
  const t = useTranslations('recapPrompt');

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-full max-w-md px-4">
      <div className="bg-ink-light border border-slate-ui/20 rounded-xl p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-ui/10 border border-slate-ui/15 flex items-center justify-center shrink-0">
            <Moon className="w-4 h-4 text-brass" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-parchment truncate">{t('title')}</p>
            <p className="text-[11px] text-slate-light truncate">
              {t('sub')}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end space-x-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenRecap}
            className="min-h-11 px-3 py-2 bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-bold transition-colors"
          >
            {t('viewRecap')}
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
