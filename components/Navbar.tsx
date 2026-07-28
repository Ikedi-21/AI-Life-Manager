'use client';

import React from 'react';
import { BrandMark } from './BrandMark';

interface NavbarProps {
  userEmail: string | null;
  currentEnergy: 'low' | 'medium' | 'high';
  onOpenEnergyModal: () => void;
  onOpenTaskModal: () => void;
  onOpenRecapModal?: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  userEmail,
  currentEnergy,
  onOpenEnergyModal,
  onOpenTaskModal,
  onOpenRecapModal,
  onSignOut,
}) => {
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
              ALIM
            </h1>
            <p className="text-[10px] font-mono text-slate-light uppercase tracking-[0.08em]">
              Energy-Aware Planning
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onOpenEnergyModal}
            className={`px-2.5 py-1 text-xs font-mono font-medium rounded-lg border flex items-center space-x-1 transition-colors ${
              energyColors[currentEnergy] || energyColors.medium
            }`}
          >
            <span className="uppercase text-[10px] tracking-wider">Energy:</span>
            <span className="capitalize font-semibold">{currentEnergy}</span>
          </button>

          {onOpenRecapModal && (
            <button
              type="button"
              onClick={onOpenRecapModal}
              className="p-1.5 bg-ink-light hover:bg-ink-hover text-brass rounded-lg text-xs font-medium flex items-center justify-center transition-colors border border-slate-ui/15"
              title="Daily Recap"
            >
              🌙
            </button>
          )}

          <button
            type="button"
            onClick={onOpenTaskModal}
            className="p-1.5 bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-medium flex items-center justify-center transition-colors"
            title="Add Task"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>

          {userEmail && (
            <button
              type="button"
              onClick={onSignOut}
              className="p-1.5 bg-ink-light hover:bg-ink-hover text-slate-light hover:text-parchment rounded-lg text-xs transition-colors border border-slate-ui/15"
              title="Sign Out"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
