'use client';

import React, { useState } from 'react';
import { EnergyDial } from '../../components/EnergyDial';

type Level = 'low' | 'medium' | 'high' | null;

export default function SandboxPage() {
  const [value, setValue] = useState<Level>(null);
  const [ghostValue, setGhostValue] = useState<Level>(null);
  const [logEvents, setLogEvents] = useState<string[]>([]);

  const addLog = (msg: string) => {
    setLogEvents((prev) => [
      `[${new Date().toLocaleTimeString()}] ${msg}`,
      ...prev.slice(0, 19),
    ]);
  };

  const handleCommit = (val: 'low' | 'medium' | 'high') => {
    setValue(val);
    addLog(`Committed value: "${val}"`);
  };

  const handleReset = () => {
    setValue(null);
    addLog('Reset dial to Idle state');
  };

  return (
    <div className="min-h-screen bg-ink text-parchment p-8 flex flex-col items-center justify-start space-y-8 font-sans">
      <div className="max-w-md w-full text-center space-y-2">
        <h1 className="font-display font-bold text-2xl text-brass">Energy Dial Sandbox</h1>
        <p className="text-xs text-slate-light">
          Test interactive pointer dragging, keyboard arrows/space/enter, snapping, settle animations, and onboarding tooltips in isolation.
        </p>
      </div>

      {/* Main Container */}
      <div className="bg-ink-light border border-slate-ui/15 rounded-2xl p-8 max-w-sm w-full flex flex-col items-center space-y-6">
        <EnergyDial
          value={value}
          ghostValue={ghostValue}
          onCommit={handleCommit}
          size={160}
        />

        {/* Info panel */}
        <div className="w-full border-t border-slate-ui/15 pt-4 text-xs font-mono space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-ui">Committed State:</span>
            <span className={value ? 'text-brass font-bold' : 'text-slate-light'}>
              {value === null ? 'null (Idle)' : `"${value}"`}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-ui">Ghost Value:</span>
            <span className="text-slate-light">
              {ghostValue === null ? 'null' : `"${ghostValue}"`}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive controls */}
      <div className="max-w-md w-full grid grid-cols-2 gap-3 text-xs">
        <button
          type="button"
          onClick={handleReset}
          className="p-2.5 bg-ink-light border border-slate-ui/20 hover:border-slate-ui/40 rounded-xl text-center transition-colors font-semibold"
        >
          Reset to Idle (null)
        </button>

        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined') {
              localStorage.removeItem('alim_energy_dial_onboarded');
              handleReset();
              addLog('Cleared localStorage onboarding flag & reset');
              // Force page reload or state change to trigger tooltip check
              window.location.reload();
            }
          }}
          className="p-2.5 bg-ink-light border border-brass-muted hover:border-brass rounded-xl text-center text-brass transition-colors font-semibold"
        >
          Reset Onboarding Tooltip
        </button>

        <div className="col-span-2 bg-ink-light border border-slate-ui/15 rounded-xl p-3.5 space-y-2">
          <span className="font-mono text-[10px] uppercase text-slate-ui tracking-wider">Set Simulated Ghost Value (Visible during drag only):</span>
          <div className="grid grid-cols-4 gap-2">
            {(['null', 'low', 'medium', 'high'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  const target = lvl === 'null' ? null : lvl;
                  setGhostValue(target);
                  addLog(`Set simulated ghost value to: ${target}`);
                }}
                className={`py-1 rounded border text-center transition-colors ${
                  ghostValue === (lvl === 'null' ? null : lvl)
                    ? 'bg-brass text-ink border-brass font-bold'
                    : 'bg-ink border-slate-ui/25 hover:border-slate-ui/40 text-slate-light'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Log events */}
      <div className="max-w-md w-full bg-ink-light border border-slate-ui/15 rounded-xl p-4 flex flex-col space-y-2">
        <h3 className="font-mono text-xs text-slate-ui uppercase tracking-wider">Interaction Logs</h3>
        <div className="font-mono text-[11px] text-slate-light h-36 overflow-y-auto space-y-1 pr-2">
          {logEvents.length === 0 ? (
            <p className="italic text-slate-ui">No events recorded. Start dragging or pressing keys!</p>
          ) : (
            logEvents.map((evt, idx) => (
              <p key={idx} className="truncate">
                {evt}
              </p>
            ))
          )}
        </div>
      </div>

      <a
        href="/"
        className="text-xs font-mono text-brass hover:underline transition-all"
      >
        ← Back to App
      </a>
    </div>
  );
}
