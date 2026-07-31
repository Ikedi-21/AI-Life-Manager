'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Gauge, BatteryLow, BatteryMedium, Zap, X } from 'lucide-react';

interface EnergyModalProps {
  isOpen: boolean;
  currentLevel: 'low' | 'medium' | 'high';
  onClose: () => void;
  onSelectLevel: (level: 'low' | 'medium' | 'high', numeric: number) => Promise<void>;
  onSkip?: () => Promise<void>;
}

export const EnergyModal: React.FC<EnergyModalProps> = ({
  isOpen,
  currentLevel,
  onClose,
  onSelectLevel,
  onSkip,
}) => {
  const t = useTranslations('energy');

  if (!isOpen) return null;

  const levels: Array<{
    key: 'low' | 'medium' | 'high';
    numeric: number;
    titleKey: string;
    descriptionKey: string;
    icon: React.ReactNode;
    color: string;
    selectedRing: string;
  }> = [
    {
      key: 'low',
      numeric: 2,
      titleKey: 'lowTitle',
      descriptionKey: 'lowSub',
      icon: <BatteryLow className="w-6 h-6 text-sienna" strokeWidth={1.75} />,
      color: 'hover:border-sienna/50 bg-sienna/8 text-sienna',
      selectedRing: 'ring-2 ring-sienna border-sienna',
    },
    {
      key: 'medium',
      numeric: 3,
      titleKey: 'mediumTitle',
      descriptionKey: 'mediumSub',
      icon: <BatteryMedium className="w-6 h-6 text-slate-light" strokeWidth={1.75} />,
      color: 'hover:border-slate-light/50 bg-slate-ui/8 text-slate-light',
      selectedRing: 'ring-2 ring-slate-light border-slate-light',
    },
    {
      key: 'high',
      numeric: 5,
      titleKey: 'highTitle',
      descriptionKey: 'highSub',
      icon: <Zap className="w-6 h-6 text-moss" strokeWidth={1.75} />,
      color: 'hover:border-moss/50 bg-moss/8 text-moss',
      selectedRing: 'ring-2 ring-moss border-moss',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/85">
      <div className="bg-ink-light border border-slate-ui/15 rounded-2xl w-full max-w-sm p-5 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-ui/15 pb-3">
          <h2 className="text-base font-display font-bold text-parchment flex items-center space-x-2">
            <Gauge className="w-5 h-5 text-brass" strokeWidth={1.75} />
            <span>{t('title')}</span>
          </h2>
          <button type="button" onClick={onClose} className="text-slate-ui hover:text-parchment p-1 transition-colors">
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <p className="text-xs text-slate-light">
          {t('sub')}
        </p>

        <div className="space-y-2.5">
          {levels.map((lvl) => {
            const isSelected = currentLevel === lvl.key;
            return (
              <button
                key={lvl.key}
                type="button"
                onClick={async () => {
                  await onSelectLevel(lvl.key, lvl.numeric);
                  onClose();
                }}
                className={`w-full p-3.5 rounded-xl border text-left transition-all flex items-start space-x-3 ${
                  lvl.color
                } ${isSelected ? lvl.selectedRing + ' font-semibold' : 'border-slate-ui/15'}`}
              >
                <div className="shrink-0 mt-0.5">{lvl.icon}</div>
                <div>
                  <h3 className="text-sm font-bold text-parchment">{t(lvl.titleKey)}</h3>
                  <p className="text-xs text-slate-light mt-0.5">{t(lvl.descriptionKey)}</p>
                </div>
              </button>
            );
          })}
        </div>

        {onSkip && (
          <div className="pt-2 border-t border-slate-ui/15 text-center">
            <button
              type="button"
              onClick={async () => {
                await onSkip();
                onClose();
              }}
              className="text-xs text-slate-ui hover:text-parchment underline py-1 transition-colors"
            >
              {t('skipOption')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
