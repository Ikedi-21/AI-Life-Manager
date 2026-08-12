'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Moon, X, Sparkles, CheckCircle2 } from 'lucide-react';

export interface RecapData {
  recap_date: string;
  completed_count: number;
  skipped_count: number;
  summary_notes: string;
  ai_insights: string[];
}

interface DailyRecapModalProps {
  isOpen: boolean;
  recap: RecapData | null;
  isLoading: boolean;
  onClose: () => void;
}

export const DailyRecapModal: React.FC<DailyRecapModalProps> = ({
  isOpen,
  recap,
  isLoading,
  onClose,
}) => {
  const t = useTranslations('recap');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/85">
      <div className="bg-ink-light border border-slate-ui/15 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm p-4 sm:p-6 space-y-5 max-h-[92dvh] overflow-y-auto safe-area-bottom">
        <div className="flex items-center justify-between border-b border-slate-ui/15 pb-3">
          <h2 className="text-base font-display font-bold text-parchment flex items-center space-x-2">
            <Moon className="w-5 h-5 text-brass" strokeWidth={1.75} />
            <span>{t('title')}</span>
          </h2>
          <button type="button" onClick={onClose} className="min-h-11 min-w-11 text-slate-ui hover:text-parchment p-2 -mr-2 transition-colors">
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {isLoading ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-6 h-6 border-2 border-brass border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-light">{t('loading')}</p>
          </div>
        ) : recap ? (
          <div className="space-y-4">
            {/* Stat Counters */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-moss/10 border border-moss/20 rounded-xl text-center space-y-1">
                <div className="text-2xl font-mono font-bold text-moss">{recap.completed_count}</div>
                <div className="text-[10px] font-mono font-semibold text-moss uppercase tracking-wider">
                  {t('tasksDone')}
                </div>
              </div>

              <div className="p-3 bg-slate-ui/8 border border-slate-ui/15 rounded-xl text-center space-y-1">
                <div className="text-2xl font-mono font-bold text-slate-light">{recap.skipped_count}</div>
                <div className="text-[10px] font-mono font-semibold text-slate-ui uppercase tracking-wider">
                  {t('skipped')}
                </div>
              </div>
            </div>

            {/* Summary Note */}
            <p className="text-xs text-slate-light text-center">{recap.summary_notes}</p>

            {/* Optional AI Insights */}
            {recap.ai_insights && recap.ai_insights.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-ui/15">
                <h3 className="text-[10px] font-mono font-bold text-brass uppercase tracking-wider flex items-center space-x-1">
                  <Sparkles className="w-3.5 h-3.5 text-brass" strokeWidth={1.75} />
                  <span>{t('aiInsightsHeader')}</span>
                </h3>
                <ul className="space-y-1.5">
                  {recap.ai_insights.map((insight, idx) => (
                    <li
                      key={idx}
                      className="p-2.5 bg-brass/6 border border-brass/15 rounded-lg text-xs text-parchment flex items-start space-x-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-brass shrink-0 mt-0.5" strokeWidth={1.75} />
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-slate-ui">{t('noData')}</div>
        )}

        <div className="pt-2 border-t border-slate-ui/15 flex justify-end">
          <button type="button" onClick={onClose} className="min-h-11 w-full py-2.5 bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-semibold transition-colors">
            {t('closeAction')}
          </button>
        </div>
      </div>
    </div>
  );
};
