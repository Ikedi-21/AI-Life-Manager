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
    <header className="sticky top-0 z-30 bg-ink/98 backdrop-blur-0 border-b lg:border-b-0 lg:border-r border-slate-ui/15 px-4 py-4 safe-area-x safe-area-top lg:w-64 lg:h-dvh lg:flex-shrink-0 lg:py-8 lg:px-6 lg:overflow-y-auto">
      <div className="max-w-md mx-auto lg:max-w-none lg:h-full lg:flex lg:flex-col flex flex-col gap-4 lg:gap-0">
        <div className="flex items-center justify-between gap-4 lg:w-full lg:mb-8 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <BrandMark size={32} needlePosition={currentEnergy} />
            <div className="min-w-0">
              <h1 className="font-display font-bold text-sm text-parchment leading-tight tracking-tight mb-0.5">
                {t('title')}
              </h1>
              <p className="text-[10px] font-mono text-slate-light uppercase tracking-[0.08em]">
                {t('subtitle')}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 lg:flex lg:flex-col lg:items-stretch lg:gap-3 lg:w-full lg:h-full">
          <button
            type="button"
            onClick={onOpenEnergyModal}
            className={`min-h-11 px-3.5 py-2.5 lg:px-4 lg:py-3 lg:justify-center text-xs font-mono font-medium rounded-lg border flex items-center justify-between lg:justify-center gap-2 transition-colors shrink-0 col-span-2 lg:col-span-1 ${
              !hasLoggedEnergyToday
                ? 'bg-brass/10 text-brass border-brass/40 animate-pulse'
                : energyColors[currentEnergy] || energyColors.medium
            }`}
          >
            <span className="uppercase text-[10px] tracking-wider">{t('energyLabel')}</span>
            <span className="capitalize font-semibold truncate text-right">
              {!hasLoggedEnergyToday ? t('energyNotSet') : currentEnergy}
            </span>
          </button>

          {onOpenTaskList && (
            <button
              type="button"
              onClick={onOpenTaskList}
              className="min-h-11 px-3.5 py-2.5 lg:px-4 lg:py-2.5 lg:justify-start bg-ink-light hover:bg-ink-hover text-parchment rounded-lg text-xs font-medium flex items-center justify-center lg:justify-start transition-colors border border-slate-ui/15 shrink-0"
              title={t('backlogTooltip')}
            >
              <ClipboardList className="w-4 h-4 text-parchment shrink-0" strokeWidth={1.75} />
              <span className="ml-2 lg:ml-3">Backlog</span>
            </button>
          )}

          {onOpenRecapModal && (
            <button
              type="button"
              onClick={onOpenRecapModal}
              className="min-h-11 px-3.5 py-2.5 lg:px-4 lg:py-2.5 lg:justify-start bg-ink-light hover:bg-ink-hover text-brass rounded-lg text-xs font-medium flex items-center justify-center lg:justify-start transition-colors border border-slate-ui/15 shrink-0"
              title={t('recapTooltip')}
            >
              <Moon className="w-4 h-4 text-brass shrink-0" strokeWidth={1.75} />
              <span className="ml-2 lg:ml-3">Daily Recap</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenTaskModal}
            className="min-h-11 px-3.5 py-2.5 lg:px-4 lg:py-2.5 lg:justify-start bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-bold flex items-center justify-center lg:justify-start transition-colors shrink-0"
            title={t('addTaskTooltip')}
          >
            <Plus className="w-4 h-4 text-ink shrink-0" strokeWidth={2.25} />
            <span className="ml-2 lg:ml-3">Add Task</span>
          </button>

          {/* Flexible Spacer for desktop to push Settings/LogOut to bottom */}
          <div className="hidden lg:block lg:flex-1" />

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-11 px-3.5 py-2.5 lg:px-4 lg:py-2.5 lg:justify-start bg-ink-light hover:bg-ink-hover text-slate-light hover:text-parchment rounded-lg text-xs transition-colors border border-slate-ui/15 flex items-center justify-center lg:justify-start shrink-0 lg:mt-auto"
              title={t('settingsTooltip')}
            >
              <Settings className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span className="ml-2 lg:ml-3 font-medium">Settings</span>
            </button>
          )}

          {userEmail && (
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-11 px-3.5 py-2.5 lg:px-4 lg:py-2.5 lg:justify-start bg-ink-light hover:bg-ink-hover text-slate-light hover:text-parchment rounded-lg text-xs transition-colors border border-slate-ui/15 flex items-center justify-center lg:justify-start shrink-0"
              title={t('signOutTooltip')}
            >
              <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span className="ml-2 lg:ml-3 font-medium">Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
