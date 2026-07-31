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
    <header className="sticky top-0 z-30 bg-ink border-b lg:border-b-0 lg:border-r border-slate-ui/15 px-4 py-3 lg:w-64 lg:h-screen lg:flex-shrink-0 lg:py-8 lg:px-6 lg:overflow-y-auto">
      <div className="max-w-md mx-auto lg:max-w-none lg:h-full lg:flex lg:flex-col flex items-center justify-between">
        <div className="flex items-center space-x-2.5 lg:w-full lg:mb-8 shrink-0">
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

        <div className="flex items-center space-x-2 lg:flex-col lg:items-stretch lg:space-x-0 lg:space-y-3 lg:w-full lg:h-full">
          <button
            type="button"
            onClick={onOpenEnergyModal}
            className={`px-2.5 py-1 lg:px-4 lg:py-3 lg:justify-center text-xs font-mono font-medium rounded-lg border flex items-center space-x-1 transition-colors shrink-0 ${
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
              className="p-1.5 lg:px-4 lg:py-2.5 lg:justify-start bg-ink-light hover:bg-ink-hover text-parchment rounded-lg text-xs font-medium flex items-center justify-center transition-colors border border-slate-ui/15 shrink-0"
              title={t('backlogTooltip')}
            >
              <ClipboardList className="w-4 h-4 text-parchment shrink-0" strokeWidth={1.75} />
              <span className="hidden lg:inline-block ml-3">Backlog</span>
            </button>
          )}

          {onOpenRecapModal && (
            <button
              type="button"
              onClick={onOpenRecapModal}
              className="p-1.5 lg:px-4 lg:py-2.5 lg:justify-start bg-ink-light hover:bg-ink-hover text-brass rounded-lg text-xs font-medium flex items-center justify-center transition-colors border border-slate-ui/15 shrink-0"
              title={t('recapTooltip')}
            >
              <Moon className="w-4 h-4 text-brass shrink-0" strokeWidth={1.75} />
              <span className="hidden lg:inline-block ml-3">Daily Recap</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenTaskModal}
            className="p-1.5 lg:px-4 lg:py-2.5 lg:justify-start bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-bold flex items-center justify-center transition-colors shrink-0"
            title={t('addTaskTooltip')}
          >
            <Plus className="w-4 h-4 text-ink shrink-0" strokeWidth={2.25} />
            <span className="hidden lg:inline-block ml-3">Add Task</span>
          </button>

          {/* Flexible Spacer for desktop to push Settings/LogOut to bottom */}
          <div className="hidden lg:block lg:flex-1" />

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-1.5 lg:px-4 lg:py-2.5 lg:justify-start bg-ink-light hover:bg-ink-hover text-slate-light hover:text-parchment rounded-lg text-xs transition-colors border border-slate-ui/15 flex items-center justify-center shrink-0 lg:mt-auto"
              title={t('settingsTooltip')}
            >
              <Settings className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span className="hidden lg:inline-block ml-3 font-medium">Settings</span>
            </button>
          )}

          {userEmail && (
            <button
              type="button"
              onClick={onSignOut}
              className="p-1.5 lg:px-4 lg:py-2.5 lg:justify-start bg-ink-light hover:bg-ink-hover text-slate-light hover:text-parchment rounded-lg text-xs transition-colors border border-slate-ui/15 flex items-center justify-center shrink-0"
              title={t('signOutTooltip')}
            >
              <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span className="hidden lg:inline-block ml-3 font-medium">Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
