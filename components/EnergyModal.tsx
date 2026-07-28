'use client';

import React from 'react';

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
  if (!isOpen) return null;

  const levels: Array<{
    key: 'low' | 'medium' | 'high';
    numeric: number;
    title: string;
    description: string;
    icon: string;
    color: string;
    selectedRing: string;
  }> = [
    {
      key: 'low',
      numeric: 2,
      title: 'Low Energy',
      description: 'Feeling tired or depleted. Prefer light, low-friction tasks.',
      icon: '🪫',
      color: 'hover:border-sienna/50 bg-sienna/8 text-sienna',
      selectedRing: 'ring-2 ring-sienna border-sienna',
    },
    {
      key: 'medium',
      numeric: 3,
      title: 'Medium Energy',
      description: 'Balanced state. Steady focus for normal routines.',
      icon: '🔋',
      color: 'hover:border-slate-light/50 bg-slate-ui/8 text-slate-light',
      selectedRing: 'ring-2 ring-slate-light border-slate-light',
    },
    {
      key: 'high',
      numeric: 5,
      title: 'High Energy',
      description: 'Peak focus and drive! Ready to tackle hard high-effort tasks.',
      icon: '⚡',
      color: 'hover:border-moss/50 bg-moss/8 text-moss',
      selectedRing: 'ring-2 ring-moss border-moss',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/85">
      <div className="bg-ink-light border border-slate-ui/15 rounded-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-ui/15 pb-3">
          <h2 className="text-base font-display font-bold text-parchment flex items-center space-x-2">
            <span>⚡</span>
            <span>Log Current Energy</span>
          </h2>
          <button type="button" onClick={onClose} className="text-slate-ui hover:text-parchment text-lg transition-colors">
            ✕
          </button>
        </div>

        <p className="text-xs text-slate-light">
          Your plan adapts dynamically to match your energy state. Select how you feel right now:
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
                <span className="text-2xl">{lvl.icon}</span>
                <div>
                  <h3 className="text-sm font-bold text-parchment">{lvl.title}</h3>
                  <p className="text-xs text-slate-light mt-0.5">{lvl.description}</p>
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
              Skip (Use Medium Default)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
