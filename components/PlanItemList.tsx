'use client';

import React from 'react';

export interface PlanItem {
  id: string;
  daily_plan_id: string;
  ref_id: string | null;
  title: string;
  item_type: 'task' | 'nudge' | 'break';
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  order_index: number;
  status: 'pending' | 'completed' | 'skipped';
}

interface PlanItemListProps {
  planDate: string;
  planSource?: 'ai' | 'fallback_rule';
  planStatus?: 'draft' | 'committed' | 'active' | 'completed' | 'none';
  hasLoggedEnergyToday?: boolean;
  aiNotes?: string | null;
  items: PlanItem[];
  isGenerating: boolean;
  onUpdateStatus: (itemId: string, status: 'completed' | 'skipped' | 'pending') => void;
  onRegenerate: () => void;
  onCommitPlan?: () => void;
  onEditPlan?: () => void;
  onOpenEnergyModal?: () => void;
}

export const PlanItemList: React.FC<PlanItemListProps> = ({
  planDate,
  planSource,
  planStatus = 'committed',
  hasLoggedEnergyToday = true,
  aiNotes,
  items,
  isGenerating,
  onUpdateStatus,
  onRegenerate,
  onCommitPlan,
  onEditPlan,
  onOpenEnergyModal,
}) => {
  const completedCount = items.filter((i) => i.status === 'completed').length;
  const skippedCount = items.filter((i) => i.status === 'skipped').length;
  const totalCount = items.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch {
      return isoString;
    }
  };

  const getNudgeCategory = (title: string): 'eat' | 'hydrate' | 'move' | 'rest' | 'default' => {
    const lower = title.toLowerCase();
    if (lower.includes('eat') || lower.includes('meal') || lower.includes('breakfast') || lower.includes('lunch')) return 'eat';
    if (lower.includes('hydrate') || lower.includes('water') || lower.includes('drink')) return 'hydrate';
    if (lower.includes('move') || lower.includes('walk') || lower.includes('stretch')) return 'move';
    if (lower.includes('rest') || lower.includes('break') || lower.includes('pause')) return 'rest';
    return 'default';
  };

  const nudgeCategoryStyles: Record<string, { bg: string; text: string; icon: string }> = {
    eat: { bg: 'bg-[#C4933620]', text: 'text-[#C49336]', icon: '🥗' },
    hydrate: { bg: 'bg-[#3B7FAA20]', text: 'text-[#3B7FAA]', icon: '💧' },
    move: { bg: 'bg-[#7B6DAA20]', text: 'text-[#7B6DAA]', icon: '🏃' },
    rest: { bg: 'bg-[#8B795E20]', text: 'text-[#8B795E]', icon: '🧘' },
    default: { bg: 'bg-moss/10', text: 'text-moss', icon: '🌱' },
  };

  return (
    <div className="space-y-4">
      {/* Header & Progress Card */}
      <div className="bg-ink-light border border-slate-ui/15 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-xs font-mono text-slate-light uppercase tracking-wider">Daily Plan</h2>
            <p className="text-lg font-display font-bold text-parchment">{planDate}</p>
          </div>

          <button
            type="button"
            onClick={onRegenerate}
            disabled={isGenerating}
            className="px-3 py-1.5 bg-brass hover:bg-brass-hover disabled:opacity-50 text-ink rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            {isGenerating ? (
              <>
                <div className="w-3 h-3 border-2 border-ink/30 border-t-ink rounded-full animate-spin" />
                <span>Generating…</span>
              </>
            ) : (
              <>
                <span className="font-mono text-[10px]">⟳</span>
                <span>Regenerate</span>
              </>
            )}
          </button>
        </div>

        {/* Progress Bar */}
        {totalCount > 0 && (
          <div>
            <div className="flex justify-between text-[11px] font-mono text-slate-light mb-1">
              <span>{progressPercent}% complete</span>
              <span>
                {completedCount} done · {skippedCount} skipped · {totalCount} total
              </span>
            </div>
            <div className="w-full bg-ink rounded-full h-2 overflow-hidden flex">
              <div
                className="bg-moss transition-all duration-300"
                style={{ width: `${(completedCount / totalCount) * 100}%` }}
              />
              <div
                className="bg-slate-skip transition-all duration-300"
                style={{ width: `${(skippedCount / totalCount) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Draft Review Banner */}
        {planStatus === 'draft' && (
          <div className="mt-3 p-3.5 bg-brass/8 border border-brass/20 rounded-xl text-xs text-parchment space-y-2.5">
            <div className="flex items-center space-x-2">
              <span>📋</span>
              <span className="font-semibold text-brass">Draft Plan Pending Review</span>
            </div>
            <div className="flex items-center space-x-2">
              {onCommitPlan && (
                <button
                  type="button"
                  onClick={onCommitPlan}
                  className="flex-1 py-1.5 bg-moss hover:bg-moss/90 text-parchment rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-1"
                >
                  <span>✓</span>
                  <span>Accept Plan</span>
                </button>
              )}
              {onEditPlan && (
                <button
                  type="button"
                  onClick={onEditPlan}
                  className="px-3 py-1.5 bg-ink hover:bg-ink-hover text-parchment border border-slate-ui/20 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1"
                >
                  <span>✏️</span>
                  <span>Edit</span>
                </button>
              )}
              <button
                type="button"
                onClick={onRegenerate}
                disabled={isGenerating}
                className="px-3 py-1.5 bg-ink hover:bg-ink-hover text-brass border border-brass/20 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1"
              >
                <span className="font-mono">⟳</span>
                <span>Regenerate</span>
              </button>
            </div>
          </div>
        )}

        {/* Fallback Banner */}
        {planSource === 'fallback_rule' && (
          <div className="mt-3 p-2.5 bg-slate-ui/8 border border-slate-ui/15 rounded-lg text-xs text-slate-light flex items-center space-x-2">
            <span className="font-mono text-brass">⚙</span>
            <span>Using deterministic sort today (AI unavailable)</span>
          </div>
        )}

        {/* AI Notes */}
        {aiNotes && (
          <div className="mt-3 p-2.5 bg-brass/6 border border-brass/15 rounded-lg text-xs text-parchment">
            <span className="font-semibold text-brass font-mono text-[10px] uppercase tracking-wider">AI Strategy: </span>
            {aiNotes}
          </div>
        )}
      </div>

      {/* Flat Ordered List or Empty Initial State */}
      {items.length === 0 ? (
        <div className="bg-ink-light border border-slate-ui/15 rounded-xl p-8 text-center space-y-4">
          <div className="text-3xl">{!hasLoggedEnergyToday ? '⚡' : '📋'}</div>
          <div>
            <p className="text-sm text-parchment font-medium">
              {!hasLoggedEnergyToday
                ? 'Check in your energy level first'
                : "No plan generated for today yet"}
            </p>
            <p className="text-xs text-slate-light mt-1">
              {!hasLoggedEnergyToday
                ? 'Log how energetic you feel right now so your plan matches your rhythm.'
                : 'Add pending tasks and tap Generate to build an energy-aware schedule.'}
            </p>
          </div>

          {!hasLoggedEnergyToday ? (
            <button
              type="button"
              onClick={onOpenEnergyModal}
              className="px-4 py-2.5 bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-bold transition-colors inline-flex items-center space-x-1.5"
            >
              <span>⚡</span>
              <span>Log Energy Check-in First</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRegenerate}
              disabled={isGenerating}
              className="px-4 py-2 bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-semibold transition-colors"
            >
              Generate Today&apos;s Plan
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => {
            const isNudge = item.item_type === 'nudge' || item.item_type === 'break';
            const isDone = item.status === 'completed';
            const isSkipped = item.status === 'skipped';
            const nudgeCat = isNudge ? getNudgeCategory(item.title) : 'default';
            const nudgeStyle = nudgeCategoryStyles[nudgeCat];

            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border transition-all flex items-start justify-between space-x-3 ${
                  isDone
                    ? 'bg-moss/8 border-moss/20 text-slate-light'
                    : isSkipped
                    ? 'bg-ink-light border-slate-ui/10 opacity-55'
                    : isNudge
                    ? `${nudgeStyle.bg} border-slate-ui/10 text-parchment`
                    : 'bg-ink-light border-slate-ui/15 hover:border-slate-ui/30 text-parchment'
                }`}
              >
                <div className="flex items-start space-x-3 min-w-0">
                  <div className={`text-lg pt-0.5 ${isNudge ? nudgeStyle.text : ''}`}>
                    {isNudge ? nudgeStyle.icon : '📌'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="text-[11px] font-mono font-medium text-brass bg-brass/8 border border-brass/15 px-2 py-0.5 rounded">
                        {formatTime(item.scheduled_start)} – {formatTime(item.scheduled_end)}
                      </span>
                      <span className="text-[10px] font-mono text-slate-ui">{item.duration_minutes}m</span>
                    </div>

                    <h3
                      className={`text-sm font-semibold mt-1 leading-snug break-words ${
                        isDone ? 'line-through text-slate-light' : ''
                      }`}
                    >
                      {item.title}
                    </h3>
                  </div>
                </div>

                {/* Status Toggle Buttons */}
                <div className="flex items-center space-x-1.5 shrink-0 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(item.id, isDone ? 'pending' : 'completed')}
                    className={`p-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      isDone
                        ? 'bg-moss text-parchment border-moss'
                        : 'bg-ink hover:bg-ink-hover text-slate-light border-slate-ui/20'
                    }`}
                    title={isDone ? 'Mark Pending' : 'Mark Completed'}
                  >
                    ✓
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateStatus(item.id, isSkipped ? 'pending' : 'skipped')}
                    className={`p-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      isSkipped
                        ? 'bg-slate-ui text-parchment border-slate-ui'
                        : 'bg-ink hover:bg-ink-hover text-slate-ui border-slate-ui/20'
                    }`}
                    title={isSkipped ? 'Unskip' : 'Skip Item'}
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
