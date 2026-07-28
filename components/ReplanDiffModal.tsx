'use client';

import React from 'react';
import { PlanItem } from './PlanItemList';

interface ReplanDiffModalProps {
  isOpen: boolean;
  aiNotes?: string | null;
  oldItems: PlanItem[];
  newItems: PlanItem[];
  onClose: () => void;
  onApply?: () => void;
  onKeepCurrent?: () => void;
}

export const ReplanDiffModal: React.FC<ReplanDiffModalProps> = ({
  isOpen,
  aiNotes,
  oldItems,
  newItems,
  onClose,
  onApply,
  onKeepCurrent,
}) => {
  if (!isOpen) return null;

  const handleApply = () => {
    if (onApply) onApply();
    onClose();
  };

  const handleKeepCurrent = () => {
    if (onKeepCurrent) onKeepCurrent();
    onClose();
  };

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/85">
      <div className="bg-ink-light border border-slate-ui/15 rounded-2xl w-full max-w-lg p-5 space-y-4 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-ui/15 pb-3 shrink-0">
          <h2 className="text-base font-display font-bold text-parchment flex items-center space-x-2">
            <span className="font-mono text-brass">⟳</span>
            <span>Review Schedule Adjustments</span>
          </h2>
          <button type="button" onClick={onClose} className="text-slate-ui hover:text-parchment text-lg transition-colors">
            ✕
          </button>
        </div>

        {aiNotes && (
          <div className="p-3 bg-brass/6 border border-brass/15 rounded-lg text-xs text-parchment shrink-0">
            <span className="font-mono text-[10px] font-semibold text-brass uppercase tracking-wider">Strategy: </span>
            {aiNotes}
          </div>
        )}

        <div className="overflow-y-auto space-y-4 flex-1 pr-1">
          {/* Old vs New Comparison Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Old Pending Schedule */}
            <div className="space-y-2">
              <h3 className="text-[10px] font-mono font-bold text-sienna uppercase tracking-wider flex items-center space-x-1">
                <span>◀</span>
                <span>Previous Schedule ({oldItems.length})</span>
              </h3>
              {oldItems.length === 0 ? (
                <p className="text-xs text-slate-ui italic">No previous pending items.</p>
              ) : (
                <div className="space-y-1.5">
                  {oldItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-lg border border-sienna/20 bg-sienna/6 text-slate-light text-xs space-y-0.5 line-through opacity-70"
                    >
                      <div className="text-[10px] text-sienna font-mono font-semibold">
                        {formatTime(item.scheduled_start)} – {formatTime(item.scheduled_end)}
                      </div>
                      <div className="font-medium text-parchment/70">{item.title}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* New Replanned Schedule */}
            <div className="space-y-2">
              <h3 className="text-[10px] font-mono font-bold text-moss uppercase tracking-wider flex items-center space-x-1">
                <span>▶</span>
                <span>Replanned Schedule ({newItems.length})</span>
              </h3>
              {newItems.length === 0 ? (
                <p className="text-xs text-slate-ui italic">No items scheduled for remaining window.</p>
              ) : (
                <div className="space-y-1.5">
                  {newItems.map((item) => (
                    <div
                      key={item.id || item.scheduled_start}
                      className="p-2.5 rounded-lg border border-moss/25 bg-moss/8 text-parchment text-xs space-y-0.5"
                    >
                      <div className="text-[10px] text-moss font-mono font-semibold">
                        {formatTime(item.scheduled_start)} – {formatTime(item.scheduled_end)}
                      </div>
                      <div className="font-semibold text-parchment">{item.title}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-ui/15 flex items-center justify-between space-x-3 shrink-0">
          <button
            type="button"
            onClick={handleKeepCurrent}
            className="px-4 py-2 bg-ink hover:bg-ink-hover text-slate-light rounded-lg text-xs font-semibold border border-slate-ui/15 transition-colors"
          >
            Keep Current Plan
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-5 py-2 bg-moss hover:bg-moss/90 text-parchment rounded-lg text-xs font-bold transition-colors"
          >
            Apply Changes
          </button>
        </div>
      </div>
    </div>
  );
};
