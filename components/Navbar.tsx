'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { ClipboardList, Moon, Settings, Plus, LogOut } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface NavbarProps {
  userEmail: string | null;
  currentEnergy: 'low' | 'medium' | 'high';
  onOpenEnergyModal: () => void;
  onOpenTaskModal: () => void;
  onOpenTaskList?: () => void;
  onOpenRecapModal?: () => void;
  onSignOut: () => void;
  hasLoggedEnergyToday?: boolean;
  onOpenSettings?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  userEmail,
  currentEnergy,
  onOpenEnergyModal,
  onOpenTaskModal,
  onOpenTaskList,
  onOpenRecapModal,
  onSignOut,
  hasLoggedEnergyToday = true,
  onOpenSettings,
}) => {
  const t = useTranslations('navbar');

  const energyColors: Record<string, string> = {
    low: 'bg-sienna/10 text-sienna border-sienna/30',
    medium: 'bg-slate-ui/10 text-slate-light border-slate-ui/30',
    high: 'bg-moss/15 text-moss border-moss/30',
  };

  return (
    <header className="sticky top-0 z-30 bg-ink border-b border-slate-ui/15 px-4 py-3">
      <div className="max-w-md mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <BrandMark size={32} needlePosition={currentEnergy} />
          <div>
            <h1 className="font-display font-bold text-sm text-parchment leading-tight tracking-tight">
              {t('title')}
            </h1>
            <p className="text-[10px] font-mono text-slate-light uppercase tracking-[0.08em]">
              {t('subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onOpenEnergyModal}
            className={`px-2.5 py-1 text-xs font-mono font-medium rounded-lg border flex items-center space-x-1 transition-colors ${
              !hasLoggedEnergyToday
                ? 'bg-brass/10 text-brass border-brass/40 animate-pulse'
                : energyColors[currentEnergy] || energyColors.medium
            }`}
          >
            <span className="uppercase text-[10px] tracking-wider">{t('energyLabel')}</span>
            <span className="capitalize font-semibold">
              {!hasLoggedEnergyToday ? t('energyNotSet') : currentEnergy}
            </span>
          </button>

          {onOpenTaskList && (
            <button
              type="button"
              onClick={onOpenTaskList}
              className="p-1.5 bg-ink-light hover:bg-ink-hover text-parchment rounded-lg text-xs font-medium flex items-center justify-center transition-colors border border-slate-ui/15"
              title={t('backlogTooltip')}
            >
              <ClipboardList className="w-4 h-4 text-parchment" strokeWidth={1.75} />
            </button>
          )}

          {onOpenRecapModal && (
            <button
              type="button"
              onClick={onOpenRecapModal}
              className="p-1.5 bg-ink-light hover:bg-ink-hover text-brass rounded-lg text-xs font-medium flex items-center justify-center transition-colors border border-slate-ui/15"
              title={t('recapTooltip')}
            >
              <Moon className="w-4 h-4 text-brass" strokeWidth={1.75} />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenTaskModal}
            className="p-1.5 bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-medium flex items-center justify-center transition-colors"
            title={t('addTaskTooltip')}
          >
            <Plus className="w-4 h-4 text-ink" strokeWidth={2.25} />
          </button>

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-1.5 bg-ink-light hover:bg-ink-hover text-slate-light hover:text-parchment rounded-lg text-xs transition-colors border border-slate-ui/15"
              title={t('settingsTooltip')}
            >
              <Settings className="w-4 h-4 text-slate-light" strokeWidth={1.75} />
            </button>
          )}

          {userEmail && (
            <button
              type="button"
              onClick={onSignOut}
              className="p-1.5 bg-ink-light hover:bg-ink-hover text-slate-light hover:text-parchment rounded-lg text-xs transition-colors border border-slate-ui/15"
              title={t('signOutTooltip')}
            >
              <LogOut className="w-4 h-4 text-slate-light" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
