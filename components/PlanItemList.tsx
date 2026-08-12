'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  CheckCircle2,
  CircleSlash,
  Trash2,
  Utensils,
  GlassWater,
  Activity,
  Moon,
  Sunrise,
  Sun,
  RotateCw,
  Pencil,
  ClipboardList,
  Sparkles,
  Check,
  Pin,
  Lightbulb,
} from 'lucide-react';
import { EnergyDial } from './EnergyDial';
import {
  getTimeBlockSection,
  calculateSectionSlack,
  SECTION_METADATA,
  SectionType,
} from '../lib/planner/time-sections';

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
  reasoning_short?: string | null;
}

interface PlanItemListProps {
  planDate: string;
  planSource?: 'ai' | 'fallback_rule';
  planStatus?: 'draft' | 'committed' | 'active' | 'completed' | 'none';
  hasLoggedEnergyToday?: boolean;
  aiNotes?: string | null;
  items: PlanItem[];
  isGenerating: boolean;
  wakeTime?: string;
  sleepTime?: string;
  userTimezone?: string;
  onUpdateStatus: (itemId: string, status: 'completed' | 'skipped' | 'pending') => void;
  onRegenerate: () => void;
  onCommitPlan?: () => void;
  onEditPlan?: () => void;
  onOpenEnergyModal?: () => void;
  currentEnergy: 'low' | 'medium' | 'high';
  onCommitEnergy: (level: 'low' | 'medium' | 'high') => Promise<void>;
  onDeleteTask?: (itemId: string, taskRefId: string) => void;
}

export const PlanItemList: React.FC<PlanItemListProps> = ({
  planDate,
  planSource,
  planStatus = 'committed',
  hasLoggedEnergyToday = true,
  aiNotes,
  items,
  isGenerating,
  wakeTime = '07:00',
  sleepTime = '23:00',
  userTimezone = 'UTC',
  onUpdateStatus,
  onRegenerate,
  onCommitPlan,
  onEditPlan,
  onOpenEnergyModal,
  currentEnergy,
  onCommitEnergy,
  onDeleteTask,
}) => {
  const t = useTranslations('today');
  const tSec = useTranslations('sections');

  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null);
  const [confirmDeleteModalItem, setConfirmDeleteModalItem] = useState<{
    itemId: string;
    taskRefId: string;
    title: string;
  } | null>(null);

  const completedCount = items.filter((i) => i.status === 'completed').length;
  const skippedCount = items.filter((i) => i.status === 'skipped').length;
  const totalCount = items.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: userTimezone,
      });
    } catch {
      return isoString;
    }
  };

  const getNudgeCategory = (title: string): 'eat' | 'hydrate' | 'move' | 'rest' | 'default' => {
    const lower = title.toLowerCase();
    if (
      lower.includes('eat') ||
      lower.includes('meal') ||
      lower.includes('breakfast') ||
      lower.includes('lunch')
    )
      return 'eat';
    if (lower.includes('hydrate') || lower.includes('water') || lower.includes('drink'))
      return 'hydrate';
    if (lower.includes('move') || lower.includes('walk') || lower.includes('stretch'))
      return 'move';
    if (lower.includes('rest') || lower.includes('break') || lower.includes('pause'))
      return 'rest';
    return 'default';
  };

  const getNudgeIcon = (cat: string) => {
    switch (cat) {
      case 'eat':
        return <Utensils className="w-4 h-4 text-[#C49336]" strokeWidth={1.75} />;
      case 'hydrate':
        return <GlassWater className="w-4 h-4 text-[#3B7FAA]" strokeWidth={1.75} />;
      case 'move':
        return <Activity className="w-4 h-4 text-[#7B6DAA]" strokeWidth={1.75} />;
      case 'rest':
        return <Moon className="w-4 h-4 text-[#8B795E]" strokeWidth={1.75} />;
      default:
        return <Sparkles className="w-4 h-4 text-moss" strokeWidth={1.75} />;
    }
  };

  const getSectionHeaderIcon = (iconKey: string) => {
    switch (iconKey) {
      case 'sunrise':
        return <Sunrise className="w-4 h-4 text-moss" strokeWidth={1.75} />;
      case 'sun':
        return <Sun className="w-4 h-4 text-brass" strokeWidth={1.75} />;
      case 'moon':
        return <Moon className="w-4 h-4 text-sienna" strokeWidth={1.75} />;
      default:
        return <Sun className="w-4 h-4 text-brass" strokeWidth={1.75} />;
    }
  };

  const nudgeCategoryStyles: Record<string, { bg: string; text: string }> = {
    eat: { bg: 'bg-[#C4933620]', text: 'text-[#C49336]' },
    hydrate: { bg: 'bg-[#3B7FAA20]', text: 'text-[#3B7FAA]' },
    move: { bg: 'bg-[#7B6DAA20]', text: 'text-[#7B6DAA]' },
    rest: { bg: 'bg-[#8B795E20]', text: 'text-[#8B795E]' },
    default: { bg: 'bg-moss/10', text: 'text-moss' },
  };

  const sections: Record<SectionType, PlanItem[]> = {
    morning: [],
    afternoon: [],
    night: [],
  };

  const sortedItems = [...items].sort(
    (a, b) => new Date(a.scheduled_start).getTime() - new Date(b.scheduled_start).getTime()
  );

  sortedItems.forEach((item) => {
    const section = getTimeBlockSection(item.scheduled_start, wakeTime, sleepTime, userTimezone);
    sections[section].push(item);
  });

  const handleDeleteClick = (itemId: string, taskRefId: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteModalItem({ itemId, taskRefId, title });
  };

  const confirmDeleteAction = () => {
    if (!confirmDeleteModalItem) return;
    const { itemId, taskRefId } = confirmDeleteModalItem;
    setConfirmDeleteModalItem(null);

    setDeletingItemId(itemId);

    setTimeout(() => {
      if (onDeleteTask) {
        onDeleteTask(itemId, taskRefId);
      }
      setDeletingItemId(null);
    }, 300);
  };

  return (
    <div className="space-y-4 lg:space-y-6 lg:h-full lg:flex lg:flex-col">
      {/* Header & Progress Card */}
      <div className="bg-ink-light border border-slate-ui/15 rounded-xl p-4 lg:shrink-0">
        <div className="flex flex-col gap-4 mb-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3 flex-grow min-w-0">
            <div>
              <h2 className="text-xs font-mono text-slate-light uppercase tracking-wider">{t('title')}</h2>
              <p className="text-lg font-display font-bold text-parchment">{planDate}</p>
            </div>

            <button
              type="button"
              onClick={onRegenerate}
              disabled={isGenerating}
              className="min-h-11 px-3 py-2 bg-brass hover:bg-brass-hover disabled:opacity-50 text-ink rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors"
            >
              {isGenerating ? (
                <>
                  <div className="w-3 h-3 border-2 border-ink/30 border-t-ink rounded-full animate-spin" />
                  <span>{t('generating')}</span>
                </>
              ) : (
                <>
                  <RotateCw className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>{t('regenerate')}</span>
                </>
              )}
            </button>
          </div>

          {/* Interactive Energy Dial */}
          <div id="today-energy-dial" className="shrink-0 pt-1 self-center sm:self-auto">
            <EnergyDial
              value={hasLoggedEnergyToday ? currentEnergy : null}
              ghostValue={hasLoggedEnergyToday ? currentEnergy : null}
              onCommit={onCommitEnergy}
              size={112}
            />
          </div>
        </div>

        {/* Progress Bar */}
        {totalCount > 0 && (
          <div>
            <div className="flex justify-between text-[11px] font-mono text-slate-light mb-1">
              <span>{t('progressComplete', { percent: progressPercent })}</span>
              <span>
                {t('progressStats', { completed: completedCount, skipped: skippedCount, total: totalCount })}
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
              <ClipboardList className="w-4 h-4 text-brass" strokeWidth={1.75} />
              <span className="font-semibold text-brass">{t('draftPending')}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onCommitPlan && (
                <button
                  type="button"
                  onClick={onCommitPlan}
                  className="min-h-11 flex-1 min-w-24 py-2 bg-moss hover:bg-moss/90 text-parchment rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-1"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                  <span>{t('acceptPlan')}</span>
                </button>
              )}
              {onEditPlan && (
                <button
                  type="button"
                  onClick={onEditPlan}
                  className="min-h-11 px-3 py-2 bg-ink hover:bg-ink-hover text-parchment border border-slate-ui/20 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1"
                >
                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{t('editPlan')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onRegenerate}
                disabled={isGenerating}
                className="min-h-11 px-3 py-2 bg-ink hover:bg-ink-hover text-brass border border-brass/20 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1"
              >
                <RotateCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>{t('regenerate')}</span>
              </button>
            </div>
          </div>
        )}

        {/* Fallback Banner */}
        {planSource === 'fallback_rule' && (
          <div className="mt-3 p-2.5 bg-slate-ui/8 border border-slate-ui/15 rounded-lg text-xs text-slate-light flex items-center space-x-2">
            <RotateCw className="w-3.5 h-3.5 text-brass" strokeWidth={1.75} />
            <span>{t('fallbackBanner')}</span>
          </div>
        )}

        {/* AI Notes */}
        {aiNotes && (
          <div className="mt-3 p-2.5 bg-brass/6 border border-brass/15 rounded-lg text-xs text-parchment flex items-start space-x-2">
            <Sparkles className="w-4 h-4 text-brass shrink-0 mt-0.5" strokeWidth={1.75} />
            <div>
              <span className="font-semibold text-brass font-mono text-[10px] uppercase tracking-wider">
                {t('aiStrategyLabel')}{' '}
              </span>
              {aiNotes}
            </div>
          </div>
        )}
      </div>

      {/* Main Container or Empty Initial State */}
      {items.length === 0 ? (
        <div className="bg-ink-light border border-slate-ui/15 rounded-xl p-8 text-center space-y-4">
          <div className="flex justify-center">
            {!hasLoggedEnergyToday ? (
              <Sparkles className="w-8 h-8 text-brass" strokeWidth={1.5} />
            ) : (
              <ClipboardList className="w-8 h-8 text-slate-light" strokeWidth={1.5} />
            )}
          </div>
          <div>
            <p className="text-sm text-parchment font-medium">
              {!hasLoggedEnergyToday
                ? t('emptyNoEnergy')
                : t('emptyNoPlan')}
            </p>
            <p className="text-xs text-slate-light mt-1">
              {!hasLoggedEnergyToday
                ? t('emptyNoEnergySub')
                : t('emptyNoPlanSub')}
            </p>
          </div>

          {!hasLoggedEnergyToday ? (
            <p className="text-xs font-medium text-brass animate-pulse py-2">
              {t('emptySetEnergyPrompt')}
            </p>
          ) : (
            <button
              type="button"
              onClick={onRegenerate}
              disabled={isGenerating}
              className="px-4 py-2 bg-brass hover:bg-brass-hover text-ink rounded-lg text-xs font-semibold transition-colors inline-flex items-center space-x-1.5"
            >
              <RotateCw className="w-3.5 h-3.5" strokeWidth={2} />
              <span>{t('generateTodayPlan')}</span>
            </button>
          )}
        </div>
      ) : (
        /* Three Visual Sections Layout: Morning / Afternoon / Night */
        <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:flex-1 lg:min-h-0">
          {(['morning', 'afternoon', 'night'] as SectionType[]).map((sec) => {
            const meta = SECTION_METADATA[sec];
            const secItems = sections[sec];
            const slackText = calculateSectionSlack(secItems, sec, wakeTime, sleepTime, (key, params) => tSec(key, params));

            return (
              <section
                key={sec}
                className="bg-ink-light/50 border border-slate-ui/10 rounded-xl p-3 lg:flex lg:flex-col lg:h-full lg:overflow-hidden min-w-0"
              >
                {/* Section Header */}
                <div className="flex items-center justify-between mb-3 px-1 lg:shrink-0 border-b border-slate-ui/15 pb-2">
                  <div className="flex items-center space-x-2">
                    <div
                      className={`w-7 h-7 rounded-full border flex items-center justify-center ${meta.colorClass.bg} ${meta.colorClass.border}`}
                      title={tSec(meta.sublabelKey)}
                    >
                      {getSectionHeaderIcon(meta.icon)}
                    </div>
                    <div>
                      <h3 className="text-sm font-display font-bold text-parchment">
                        {tSec(meta.titleKey)}
                      </h3>
                      <p className="text-[10px] text-slate-light font-mono leading-none">
                        {tSec(meta.sublabelKey)}
                      </p>
                    </div>
                  </div>

                  {/* Subtle Monospace Slack Indicator (Flat design) */}
                  <div className="text-xs font-mono text-slate-light tracking-wide bg-ink px-2.5 py-1 rounded-md border border-slate-ui/15 shrink-0">
                    {slackText}
                  </div>
                </div>

                {/* Section Items List or Minimal Empty State */}
                {secItems.length === 0 ? (
                  <div className="py-4 text-center text-xs font-mono text-slate-light/60 bg-ink/40 rounded-lg border border-dashed border-slate-ui/10">
                    {tSec(meta.emptyTextKey)}
                  </div>
                ) : (
                  <div className="space-y-2 lg:overflow-y-auto lg:pr-1 lg:-mr-1 lg:flex-1 custom-scrollbar min-w-0">
                    {secItems.map((item) => {
                      const isNudge = item.item_type === 'nudge' || item.item_type === 'break';
                      const isDone = item.status === 'completed' || (item.status as string) === 'done';
                      const isSkipped = item.status === 'skipped';
                      const isExpanded = expandedItemId === item.id;
                      const isDeleting = deletingItemId === item.id;
                      const nudgeCat = isNudge ? getNudgeCategory(item.title) : 'default';
                      const nudgeStyle = nudgeCategoryStyles[nudgeCat];

                      return (
                        <div
                          key={item.id}
                          onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                          className={`p-3.5 rounded-xl border transition-all duration-300 cursor-pointer ${
                            isDeleting
                              ? 'opacity-0 scale-95 transform'
                              : isDone
                              ? 'bg-moss/8 border-moss/20 text-slate-light'
                              : isSkipped
                              ? 'bg-ink-light border-slate-ui/10 opacity-55'
                              : isNudge
                              ? `${nudgeStyle.bg} border-slate-ui/10 text-parchment`
                              : 'bg-ink border-slate-ui/15 hover:border-slate-ui/30 text-parchment'
                          }`}
                        >
                          <div className="flex items-start justify-between space-x-3">
                            <div className="flex items-start space-x-3 min-w-0">
                              <div className="pt-0.5 shrink-0">
                                {isNudge ? (
                                  getNudgeIcon(nudgeCat)
                                ) : (
                                  <Pin className="w-4 h-4 text-brass" strokeWidth={1.75} />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center space-x-2">
                                  <span className="text-[11px] font-mono font-medium text-brass bg-brass/8 border border-brass/15 px-2 py-0.5 rounded">
                                    {formatTime(item.scheduled_start)} –{' '}
                                    {formatTime(item.scheduled_end)}
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-ui">
                                    {item.duration_minutes}m
                                  </span>
                                </div>

                                <h4
                                  className={`text-sm font-semibold mt-1 leading-snug break-words ${
                                    isDone ? 'line-through text-slate-light' : ''
                                  }`}
                                >
                                  {item.title.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '').trim()}
                                </h4>
                              </div>
                            </div>

                            {/* Actions & Visible Delete Button */}
                            <div className="flex flex-wrap items-center gap-1.5 shrink-0 pt-0.5 justify-end">
                              {/* Confirm Task Deletion - Always Visible */}
                              {onDeleteTask && (
                                <button
                                  type="button"
                                  onClick={(e) =>
                                    handleDeleteClick(item.id, item.ref_id || '', item.title, e)
                                  }
                                  className="min-h-11 px-2 py-2 bg-sienna/15 hover:bg-sienna/30 text-sienna border border-sienna/30 rounded-lg text-xs font-semibold flex items-center space-x-1 transition-colors"
                                  title={t('deleteCompletedTooltip')}
                                >
                                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                                  <span className="text-[10px]">{t('deleteCompleted')}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdateStatus(item.id, isDone ? 'pending' : 'completed');
                                }}
                                className={`min-h-11 min-w-11 p-2 rounded-lg border text-xs font-medium transition-colors ${
                                  isDone
                                    ? 'bg-moss text-parchment border-moss'
                                    : 'bg-ink hover:bg-ink-hover text-slate-light border-slate-ui/20'
                                }`}
                                title={isDone ? t('markPendingTooltip') : t('markCompletedTooltip')}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdateStatus(item.id, isSkipped ? 'pending' : 'skipped');
                                }}
                                className={`min-h-11 min-w-11 p-2 rounded-lg border text-xs font-medium transition-colors ${
                                  isSkipped
                                    ? 'bg-slate-ui text-parchment border-slate-ui'
                                    : 'bg-ink hover:bg-ink-hover text-slate-ui border-slate-ui/20'
                                }`}
                                title={isSkipped ? t('unskipItemTooltip') : t('skipItemTooltip')}
                              >
                                <CircleSlash className="w-3.5 h-3.5" strokeWidth={2} />
                              </button>
                            </div>
                          </div>

                          {/* Tap Interaction: Expandable Reasoning Tooltip */}
                          {isExpanded && (
                            <div className="mt-2.5 pt-2 border-t border-slate-ui/15 text-xs text-slate-light flex items-start space-x-1.5">
                              <Lightbulb className="w-3.5 h-3.5 text-brass shrink-0 mt-0.5" strokeWidth={1.75} />
                              <span className="italic">
                                {item.reasoning_short ||
                                  (isNudge
                                    ? t('defaultNudgeContext')
                                    : t('defaultTaskContext'))}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal for Task Deletion */}
      {confirmDeleteModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80">
          <div className="bg-ink-light border border-sienna/30 rounded-2xl w-full max-w-sm p-5 space-y-4 shadow-xl">
            <div className="flex items-center space-x-2 text-sienna">
              <Trash2 className="w-5 h-5" strokeWidth={1.75} />
              <h3 className="text-base font-display font-bold text-parchment">
                {t('confirmDeleteTitle')}
              </h3>
            </div>
            <p className="text-xs text-slate-light leading-relaxed">
              {t('confirmDeleteBody', { title: confirmDeleteModalItem.title })}
              <br />
              <span className="text-[11px] text-brass block mt-1">
                {t('confirmDeleteIntactNote')}
              </span>
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-ui/15">
              <button
                type="button"
                onClick={() => setConfirmDeleteModalItem(null)}
                className="px-4 py-2 bg-ink hover:bg-ink-hover text-slate-light rounded-lg text-xs font-semibold border border-slate-ui/15 transition-colors"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={confirmDeleteAction}
                className="px-4 py-2 bg-sienna hover:bg-sienna/90 text-parchment rounded-lg text-xs font-semibold transition-colors"
              >
                {t('deleteTask')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
