'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { NextIntlClientProvider } from 'next-intl';
import { getMessagesForLocale } from '../lib/i18n/config';
import { supabase } from '../lib/supabase/client';
import { Navbar } from '../components/Navbar';
import { PlanItemList, PlanItem } from '../components/PlanItemList';
import { TaskFormModal, CreateTaskPayload } from '../components/TaskFormModal';
import { AuthForm } from '../components/AuthForm';
import { generateFallbackPlan, generateFallbackReplan } from '../lib/planner/fallback-planner';
import { PlannerInputContext, ReplannerInputContext, EnergyLevel, PlanItemOutput } from '../lib/types/planner';

import { ReplanDiffModal } from '../components/ReplanDiffModal';
import { DailyRecapModal, RecapData } from '../components/DailyRecapModal';
import { EditPlanModal } from '../components/EditPlanModal';
import { ReplanWatcherToast } from '../components/ReplanWatcherToast';
import { RecapPromptToast } from '../components/RecapPromptToast';
import { AddTaskReplanPromptModal } from '../components/AddTaskReplanPromptModal';
import { SettingsModal } from '../components/SettingsModal';
import { TaskListModal } from '../components/TaskListModal';
import { Bell, X } from 'lucide-react';

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // User state
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel>('medium');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepTime, setSleepTime] = useState('23:00');
  const [energyProfile, setEnergyProfile] = useState('balanced');
  const [reminderTone, setReminderTone] = useState('chime');
  const [timezone, setTimezone] = useState('UTC');
  const [language, setLanguage] = useState('en');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isTaskListOpen, setIsTaskListOpen] = useState(false);

  // Reminders / Notification state
  const [remindedItemIds, setRemindedItemIds] = useState<Set<string>>(new Set());
  const [activeReminder, setActiveReminder] = useState<{ id: string; title: string; item_type: string } | null>(null);

  // Plan state
  const [planDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [planItems, setPlanItems] = useState<PlanItem[]>([]);
  const [planSource, setPlanSource] = useState<'ai' | 'fallback_rule'>('ai');
  const [planStatus, setPlanStatus] = useState<'draft' | 'committed' | 'active' | 'completed' | 'none'>('none');
  const [hasLoggedEnergyToday, setHasLoggedEnergyToday] = useState(false);
  const [aiNotes, setAiNotes] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Overrun Watcher state
  const [dismissedFlaggedItemIds, setDismissedFlaggedItemIds] = useState<Set<string>>(new Set());
  const [flaggedOverrunItemIds, setFlaggedOverrunItemIds] = useState<string[]>([]);
  const [isWatcherToastVisible, setIsWatcherToastVisible] = useState(false);

  // Evening Recap Prompt state (Trigger A)
  const [isRecapPromptVisible, setIsRecapPromptVisible] = useState(false);
  const [hasDismissedRecapPrompt, setHasDismissedRecapPrompt] = useState(false);

  // Add Task Replan Prompt state
  const [newlyAddedTaskTitle, setNewlyAddedTaskTitle] = useState<string | null>(null);
  const [isAddTaskReplanPromptOpen, setIsAddTaskReplanPromptOpen] = useState(false);

  // Modals
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDiffModalOpen, setIsDiffModalOpen] = useState(false);
  const [oldDiffItems, setOldDiffItems] = useState<PlanItem[]>([]);
  const [newDiffItems, setNewDiffItems] = useState<PlanItem[]>([]);

  // Recap state
  const [isRecapModalOpen, setIsRecapModalOpen] = useState(false);
  const [recapData, setRecapData] = useState<RecapData | null>(null);
  const [isRecapLoading, setIsRecapLoading] = useState(false);

  const messages = getMessagesForLocale(language);

  // Check auth & fetch initial data
  const loadUserData = useCallback(async (currentUser: User) => {
    try {
      const todayStr = new Date().toISOString().slice(0, 10);

      // 1. Fetch Profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .single();

      if (profile) {
        if (profile.wake_time) setWakeTime(profile.wake_time.slice(0, 5));
        if (profile.sleep_time) setSleepTime(profile.sleep_time.slice(0, 5));
        if (profile.energy_profile) setEnergyProfile(profile.energy_profile);
        if (profile.reminder_tone) setReminderTone(profile.reminder_tone);
        if (profile.timezone) setTimezone(profile.timezone);
        if (profile.language) setLanguage(profile.language);
      }

      // 2. Check if energy log exists for today
      const { data: todayLogs } = await supabase
        .from('energy_logs')
        .select('energy_level, created_at')
        .eq('user_id', currentUser.id)
        .gte('created_at', `${todayStr}T00:00:00.000Z`)
        .order('created_at', { ascending: false });

      const loggedToday = (todayLogs || []).length > 0;
      setHasLoggedEnergyToday(loggedToday);

      if (loggedToday && todayLogs && todayLogs[0]?.energy_level) {
        const num = todayLogs[0].energy_level;
        setEnergyLevel(num <= 2 ? 'low' : num >= 4 ? 'high' : 'medium');
      }

      // 3. CHECK: does a daily_plan already exist for (user_id, today)?
      const { data: existingPlan } = await supabase
        .from('daily_plans')
        .select('id, source, status')
        .eq('user_id', currentUser.id)
        .eq('plan_date', todayStr)
        .single();

      if (existingPlan) {
        setPlanStatus(existingPlan.status as 'draft' | 'committed' | 'active');
        if (existingPlan.source) {
          setPlanSource(existingPlan.source as 'ai' | 'fallback_rule');
        }
        const { data: items } = await supabase
          .from('plan_items')
          .select('*')
          .eq('daily_plan_id', existingPlan.id)
          .order('order_index', { ascending: true });

        setPlanItems((items || []) as PlanItem[]);
      } else {
        setPlanStatus('none');
        setPlanItems([]);
      }
    } catch (err) {
      console.error('Failed to load user data:', err);
    }
  }, [planDate]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) loadUserData(u);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) loadUserData(u);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [loadUserData]);

  // Audio reminder player helper
  const playReminderAudio = (tone: string) => {
    if (tone === 'none') return;
    try {
      const audio = new Audio(`/audio/${tone}.wav`);
      audio.play().catch((err) => {
        console.warn('Audio playback waiting for user interaction:', err);
      });
    } catch (e) {
      console.error('Audio play error:', e);
    }
  };

  // Client-Side Active Reminder Scheduler & Watcher
  useEffect(() => {
    if (planItems.length === 0) return;

    const interval = setInterval(() => {
      const now = new Date();

      planItems.forEach((item) => {
        if (item.status === 'completed' || item.status === 'skipped') return;
        if (remindedItemIds.has(item.id)) return;

        const scheduledTime = new Date(item.scheduled_start);
        const timeDiffMs = now.getTime() - scheduledTime.getTime();

        if (timeDiffMs >= 0 && timeDiffMs <= 120000) {
          setActiveReminder({ id: item.id, title: item.title, item_type: item.item_type });
          setRemindedItemIds((prev) => new Set(prev).add(item.id));
          playReminderAudio(reminderTone);
        }
      });
    }, 15000);

    return () => clearInterval(interval);
  }, [planItems, remindedItemIds, reminderTone]);

  // Overrun Watcher: Check if any item has overrun by > 15 minutes
  useEffect(() => {
    if (planItems.length === 0) return;

    const checkOverruns = () => {
      const now = new Date();
      const newlyFlagged: string[] = [];

      planItems.forEach((item) => {
        if (item.status === 'completed' || item.status === 'skipped') return;
        if (dismissedFlaggedItemIds.has(item.id)) return;

        const scheduledEnd = new Date(item.scheduled_end);
        const overrunMs = now.getTime() - scheduledEnd.getTime();
        const overrunMins = overrunMs / 60000;

        if (overrunMins > 15) {
          newlyFlagged.push(item.id);
        }
      });

      if (newlyFlagged.length > 0) {
        setFlaggedOverrunItemIds(newlyFlagged);
        setIsWatcherToastVisible(true);
      }
    };

    checkOverruns();
    const interval = setInterval(checkOverruns, 60000);
    return () => clearInterval(interval);
  }, [planItems, dismissedFlaggedItemIds]);

  // Scheduled Evening Recap Trigger
  useEffect(() => {
    if (planStatus === 'completed' || hasDismissedRecapPrompt) return;

    const checkScheduledRecap = () => {
      const now = new Date();
      const [sleepH, sleepM] = sleepTime.split(':').map((v) => parseInt(v, 10));
      const targetMin = sleepH * 60 + sleepM - 30;
      const currentMin = now.getHours() * 60 + now.getMinutes();

      if (currentMin >= targetMin && currentMin < targetMin + 60) {
        setIsRecapPromptVisible(true);
      }
    };

    checkScheduledRecap();
    const interval = setInterval(checkScheduledRecap, 60000);
    return () => clearInterval(interval);
  }, [sleepTime, planStatus, hasDismissedRecapPrompt]);

  // Log energy level & auto-build plan
  const handleCommitEnergy = async (level: EnergyLevel) => {
    const numericMap = { low: 2, medium: 3, high: 5 };
    const numeric = numericMap[level];
    
    const prevLogged = hasLoggedEnergyToday;
    setEnergyLevel(level);
    setHasLoggedEnergyToday(true);

    if (user) {
      const context = prevLogged ? 'on_demand' : `initial: ${level}`;
      await supabase.from('energy_logs').insert({
        user_id: user.id,
        energy_level: numeric,
        notes: context,
      });
    }

    if (!prevLogged) {
      await handleRegeneratePlan(level);
    }
  };

  const handleFocusEnergyDial = () => {
    const el = document.getElementById('today-energy-dial');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const dial = el.querySelector('[role="slider"]') as HTMLDivElement;
      if (dial) {
        dial.focus();
      }
    }
  };

  const handleCommitPlan = async () => {
    if (!user) return;
    const todayStr = new Date().toISOString().slice(0, 10);
    await supabase
      .from('daily_plans')
      .update({ status: 'committed' })
      .eq('user_id', user.id)
      .eq('plan_date', todayStr);

    setPlanStatus('committed');
  };

  const handleSaveManualEdits = async (updatedItems: PlanItem[]) => {
    if (!user) return;
    setPlanItems(updatedItems);

    for (let idx = 0; idx < updatedItems.length; idx++) {
      const item = updatedItems[idx];
      await supabase
        .from('plan_items')
        .update({
          title: item.title,
          duration_minutes: item.duration_minutes,
          order_index: idx,
        })
        .eq('id', item.id);
    }
  };

  const handleCreateTask = async (taskPayload: CreateTaskPayload) => {
    if (!user) return;
    const { error } = await supabase.from('tasks').insert({
      user_id: user.id,
      title: taskPayload.title,
      description: taskPayload.description,
      estimated_duration: taskPayload.estimated_duration,
      effort_level: taskPayload.effort_level,
      energy_required: taskPayload.energy_required,
      deadline: taskPayload.deadline,
      is_hard_deadline: taskPayload.is_hard_deadline,
      preferred_time_block: taskPayload.preferred_time_block || 'none',
      status: 'pending',
    });

    if (error) throw error;

    if (planStatus === 'committed' || planStatus === 'active') {
      setNewlyAddedTaskTitle(taskPayload.title);
      setIsAddTaskReplanPromptOpen(true);
    }
  };

  const handleUpdateItemStatus = async (
    itemId: string,
    newStatus: 'completed' | 'skipped' | 'pending'
  ) => {
    const item = planItems.find((i) => i.id === itemId);

    setPlanItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, status: newStatus } : item))
    );

    if (user) {
      await supabase
        .from('plan_items')
        .update({ status: newStatus })
        .eq('id', itemId);

      if (item && item.ref_id) {
        if (newStatus === 'completed') {
          await supabase.from('tasks').update({ status: 'completed' }).eq('id', item.ref_id);

          await supabase.from('task_completions').insert({
            user_id: user.id,
            task_id: item.ref_id,
            actual_duration: item.duration_minutes,
            energy_level_at_completion: energyLevel === 'low' ? 2 : energyLevel === 'high' ? 5 : 3,
          });
        } else if (newStatus === 'pending') {
          await supabase.from('tasks').update({ status: 'pending' }).eq('id', item.ref_id);
          await supabase.from('task_completions').delete().eq('task_id', item.ref_id);
        }
      }
    }
  };

  const handleSaveSettings = async (settings: {
    wakeTime: string;
    sleepTime: string;
    energyProfile: string;
    reminderTone: string;
    timezone: string;
    language: string;
  }) => {
    if (!user) return;
    const { error } = await supabase
      .from('profiles')
      .update({
        wake_time: `${settings.wakeTime}:00`,
        sleep_time: `${settings.sleepTime}:00`,
        energy_profile: settings.energyProfile,
        timezone: settings.timezone,
        language: settings.language,
      })
      .eq('id', user.id);

    if (error) throw error;

    setWakeTime(settings.wakeTime);
    setSleepTime(settings.sleepTime);
    setEnergyProfile(settings.energyProfile);
    setReminderTone(settings.reminderTone);
    setTimezone(settings.timezone);
    setLanguage(settings.language);
  };

  const handleDeleteTask = async (itemId: string, taskRefId: string) => {
    setPlanItems((prev) => prev.filter((item) => item.id !== itemId));

    if (user) {
      if (taskRefId) {
        const { error: taskError } = await supabase
          .from('tasks')
          .update({ deleted_at: new Date().toISOString() })
          .eq('id', taskRefId);
          
        if (taskError) {
          console.error(
            'Failed to soft-delete task:',
            (taskError as any).message,
            (taskError as any).details,
            (taskError as any).hint,
            (taskError as any).code
          );
        }
      }

      const { error: itemError } = await supabase
        .from('plan_items')
        .delete()
        .eq('id', itemId);
        
      if (itemError) {
        console.error('Failed to delete plan item:', itemError);
      }
    }
  };

  const handleKeepCurrentPlan = () => {
    setIsWatcherToastVisible(false);
    setIsDiffModalOpen(false);
    setDismissedFlaggedItemIds((prev) => new Set([...prev, ...flaggedOverrunItemIds]));
  };

  const handleRegeneratePlan = async (overrideEnergy?: EnergyLevel) => {
    if (!user) return;
    setIsGenerating(true);

    try {
      const { data: dbTasks } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'pending')
        .is('deleted_at', null);

      const pendingTasks = (dbTasks || []).map((t) => ({
        id: t.id,
        title: t.title,
        deadline: t.deadline,
        is_hard_deadline: t.is_hard_deadline,
        estimated_effort_minutes: t.estimated_duration || 30,
        energy_requirement: (t.energy_required as EnergyLevel) || 'medium',
        priority_hint: t.effort_level as 'low' | 'medium' | 'high',
        preferred_time_block: t.preferred_time_block || 'none',
      }));

      const resolvedItems = planItems.filter((i) => i.status === 'completed' || i.status === 'skipped');
      const isMidDayReplan = resolvedItems.length > 0;
      const currentTimeISO = new Date().toISOString();

      const userPreferences = {
        work_start: '09:00',
        work_end: '17:00',
        wake_time: wakeTime,
        sleep_time: sleepTime,
        meal_windows: [
          { label: 'Breakfast', start: '08:00', end: '08:30' },
          { label: 'Lunch', start: '12:30', end: '13:30' },
        ],
      };

      const activeEnergy = overrideEnergy || energyLevel;
      const currentEnergyObj = {
        level: activeEnergy,
        logged_at: currentTimeISO,
      };

      const resolvedNudgeTypes = new Set(
        resolvedItems
          .filter((i) => i.item_type === 'nudge' || i.item_type === 'break')
          .map((i) => {
            const titleLower = i.title.toLowerCase();
            if (titleLower.includes('eat')) return 'eat';
            if (titleLower.includes('hydrate')) return 'hydrate';
            if (titleLower.includes('move')) return 'move';
            if (titleLower.includes('rest')) return 'rest';
            return null;
          })
          .filter(Boolean)
      );

      const allNudges: ('eat' | 'hydrate' | 'move' | 'rest')[] = ['eat', 'hydrate', 'move', 'rest'];
      const nudgeRequirementsRemaining = allNudges.filter((n) => !resolvedNudgeTypes.has(n));

      const payload = isMidDayReplan
        ? {
            date: planDate,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            current_time: currentTimeISO,
            user_preferences: userPreferences,
            current_energy: currentEnergyObj,
            remaining_window: {
              start: currentTimeISO,
              end: `${planDate}T${sleepTime}:00.000Z`,
            },
            already_resolved_items: resolvedItems.map((r) => ({
              ref_id: r.ref_id,
              type: r.item_type === 'task' ? ('task' as const) : ('nudge' as const),
              status: r.status as 'completed' | 'skipped',
              original_scheduled_time: r.scheduled_start,
            })),
            pending_tasks: pendingTasks,
            nudge_requirements_remaining: nudgeRequirementsRemaining,
          }
        : {
            date: planDate,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            user_preferences: userPreferences,
            current_energy: currentEnergyObj,
            pending_tasks: pendingTasks,
            yesterday_summary: null,
            nudge_requirements: allNudges,
          };

      const functionName = isMidDayReplan ? 'replan-day' : 'generate-daily-plan';

      const { data: edgeRes, error: edgeErr } = await supabase.functions.invoke(functionName, {
        body: payload,
      });

      const rawItems: any[] = edgeRes?.schedule || edgeRes?.items || [];

      if (!edgeErr && edgeRes && rawItems.length > 0) {
        const aiStrategyNotes: string = edgeRes.ai_notes || edgeRes.replan_strategy_notes || '';

        const { data: planRecord } = await supabase
          .from('daily_plans')
          .upsert(
            {
              user_id: user.id,
              plan_date: planDate,
              status: isMidDayReplan ? planStatus : 'draft',
              source: 'ai',
            },
            { onConflict: 'user_id,plan_date' }
          )
          .select('id')
          .single();

        if (planRecord) {
          const planId = planRecord.id;

          const oldRemainingItems = planItems.filter(
            (i) => i.status !== 'completed' && i.status !== 'skipped'
          );

          if (isMidDayReplan) {
            await supabase
              .from('plan_items')
              .delete()
              .eq('daily_plan_id', planId)
              .neq('status', 'completed')
              .neq('status', 'skipped');
          } else {
            await supabase.from('plan_items').delete().eq('daily_plan_id', planId);
          }

          const dbItems = rawItems.map((item: any, idx: number) => {
            const startTime = item.scheduled_time || item.scheduled_start || currentTimeISO;
            const duration = item.duration_minutes || 30;
            const endTime = item.scheduled_end || new Date(new Date(startTime).getTime() + duration * 60000).toISOString();
            const titleStr = item.title || item.reasoning_short || (item.nudge_type ? `Nudge: ${item.nudge_type}` : 'Scheduled Task');

            return {
              daily_plan_id: planId,
              user_id: user.id,
              ref_id: item.ref_id || null,
              title: titleStr,
              item_type: item.type || 'task',
              scheduled_start: startTime,
              scheduled_end: endTime,
              duration_minutes: duration,
              order_index: (resolvedItems.length || 0) + idx,
              status: 'pending',
              reasoning_short: item.reasoning_short || null,
            };
          });

          const { data: insertedItems } = await supabase
            .from('plan_items')
            .insert(dbItems)
            .select('*');

          if (insertedItems) {
            const finalMerged = isMidDayReplan ? [...resolvedItems, ...insertedItems] : insertedItems;

            setPlanItems(finalMerged as PlanItem[]);
            setPlanSource('ai');
            setAiNotes(aiStrategyNotes);
            if (!isMidDayReplan) {
              setPlanStatus('draft');
            }

            if (isMidDayReplan) {
              setOldDiffItems(oldRemainingItems);
              setNewDiffItems(insertedItems as PlanItem[]);
              setIsDiffModalOpen(true);
            }
          }
        }
      } else {
        const fallback = isMidDayReplan
          ? generateFallbackReplan(payload as ReplannerInputContext)
          : generateFallbackPlan(payload as PlannerInputContext);

        const { data: planRecord } = await supabase
          .from('daily_plans')
          .upsert(
            {
              user_id: user.id,
              plan_date: planDate,
              status: isMidDayReplan ? planStatus : 'draft',
              source: 'fallback_rule',
            },
            { onConflict: 'user_id,plan_date' }
          )
          .select('id')
          .single();

        if (planRecord) {
          const planId = planRecord.id;

          const oldRemainingItems = planItems.filter(
            (i) => i.status !== 'completed' && i.status !== 'skipped'
          );

          if (isMidDayReplan) {
            await supabase
              .from('plan_items')
              .delete()
              .eq('daily_plan_id', planId)
              .neq('status', 'completed')
              .neq('status', 'skipped');
          } else {
            await supabase.from('plan_items').delete().eq('daily_plan_id', planId);
          }

          let currentPointer = new Date(currentTimeISO);
          const fallbackSchedule: PlanItemOutput[] = fallback.items || [];
          const newDbItems = fallbackSchedule.map((item: PlanItemOutput, idx: number) => {
            const start = item.scheduled_time ? new Date(item.scheduled_time) : new Date(currentPointer);
            const duration = item.duration_minutes || 30;
            const end = new Date(start.getTime() + duration * 60000);
            currentPointer = end;
            const titleStr = item.reasoning_short || (item.nudge_type ? `Nudge: ${item.nudge_type}` : 'Task');

            return {
              daily_plan_id: planId,
              user_id: user.id,
              ref_id: item.ref_id || null,
              title: titleStr,
              item_type: item.type,
              scheduled_start: start.toISOString(),
              scheduled_end: end.toISOString(),
              duration_minutes: duration,
              order_index: (resolvedItems.length || 0) + idx,
              status: 'pending',
              reasoning_short: item.reasoning_short,
            };
          });

          const { data: inserted } = await supabase
            .from('plan_items')
            .insert(newDbItems)
            .select('*');

          if (inserted) {
            const finalMerged = isMidDayReplan ? [...resolvedItems, ...inserted] : inserted;
            setPlanItems(finalMerged as PlanItem[]);
            setAiNotes(fallback.ai_notes);
            if (!isMidDayReplan) {
              setPlanStatus('draft');
            }

            if (isMidDayReplan) {
              setOldDiffItems(oldRemainingItems);
              setNewDiffItems(inserted as PlanItem[]);
              setIsDiffModalOpen(true);
            }
          }
        }
      }
    } catch (err) {
      console.error('Error generating plan:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOpenRecap = async () => {
    if (!user) return;
    setIsRecapPromptVisible(false);
    setIsRecapModalOpen(true);
    setIsRecapLoading(true);

    try {
      const { data: edgeRes, error: edgeErr } = await supabase.functions.invoke('generate-recap', {
        body: { date: planDate },
      });

      if (!edgeErr && edgeRes?.recap_date) {
        setRecapData(edgeRes as RecapData);
      } else {
        const completedCount = planItems.filter((i) => i.status === 'completed').length;
        const skippedCount = planItems.filter((i) => i.status === 'skipped').length;
        setRecapData({
          recap_date: planDate,
          completed_count: completedCount,
          skipped_count: skippedCount,
          summary_notes: `Completed ${completedCount}/${planItems.length} items (${skippedCount} skipped).`,
          ai_insights: [],
        });
      }

      await supabase
        .from('daily_plans')
        .update({ status: 'completed' })
        .eq('user_id', user.id)
        .eq('plan_date', planDate);

      setPlanStatus('completed');
    } catch {
      const completedCount = planItems.filter((i) => i.status === 'completed').length;
      const skippedCount = planItems.filter((i) => i.status === 'skipped').length;
      setRecapData({
        recap_date: planDate,
        completed_count: completedCount,
        skipped_count: skippedCount,
        summary_notes: `Completed ${completedCount}/${planItems.length} items (${skippedCount} skipped).`,
        ai_insights: [],
      });
      setPlanStatus('completed');
    } finally {
      setIsRecapLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  if (loading) {
    return (
      <NextIntlClientProvider locale={language} messages={messages} timeZone={timezone}>
        <div className="min-h-screen bg-ink flex items-center justify-center text-slate-light text-sm">
          <div className="flex items-center space-x-3">
            <div className="w-5 h-5 border-2 border-brass border-t-transparent rounded-full animate-spin" />
            <span className="font-mono text-xs uppercase tracking-wider">Loading ALIM…</span>
          </div>
        </div>
      </NextIntlClientProvider>
    );
  }

  if (!user) {
    return (
      <NextIntlClientProvider locale={language} messages={messages} timeZone={timezone}>
        <AuthForm onSuccess={() => loadUserData} />
      </NextIntlClientProvider>
    );
  }

  return (
    <NextIntlClientProvider locale={language} messages={messages} timeZone={timezone}>
      <div className="min-h-dvh bg-ink text-parchment flex flex-col lg:flex-row pb-20 safe-area-bottom lg:pb-0 lg:h-dvh lg:overflow-hidden">
        <Navbar
          userEmail={user.email || null}
          currentEnergy={energyLevel}
          onOpenEnergyModal={handleFocusEnergyDial}
          onOpenTaskModal={() => setIsTaskModalOpen(true)}
          onOpenTaskList={() => setIsTaskListOpen(true)}
          onOpenRecapModal={handleOpenRecap}
          onSignOut={handleSignOut}
          hasLoggedEnergyToday={hasLoggedEnergyToday}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        <main className="flex-1 max-w-6xl mx-auto w-full px-4 pt-4 safe-area-x lg:pt-8 lg:px-8 lg:h-dvh lg:overflow-y-auto">
          <PlanItemList
            planDate={planDate}
            planSource={planSource}
            planStatus={planStatus}
            hasLoggedEnergyToday={hasLoggedEnergyToday}
            aiNotes={aiNotes}
            items={planItems}
            isGenerating={isGenerating}
            wakeTime={wakeTime}
            sleepTime={sleepTime}
            userTimezone={timezone}
            onUpdateStatus={handleUpdateItemStatus}
            onRegenerate={handleRegeneratePlan}
            onCommitPlan={handleCommitPlan}
            onEditPlan={() => setIsEditModalOpen(true)}
            onOpenEnergyModal={handleFocusEnergyDial}
            currentEnergy={energyLevel}
            onCommitEnergy={handleCommitEnergy}
            onDeleteTask={handleDeleteTask}
          />
        </main>

        <TaskFormModal
          isOpen={isTaskModalOpen}
          onClose={() => setIsTaskModalOpen(false)}
          onSubmit={handleCreateTask}
        />

        <EditPlanModal
          isOpen={isEditModalOpen}
          items={planItems}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleSaveManualEdits}
        />

        <ReplanDiffModal
          isOpen={isDiffModalOpen}
          aiNotes={aiNotes}
          oldItems={oldDiffItems}
          newItems={newDiffItems}
          onClose={() => setIsDiffModalOpen(false)}
          onApply={handleCommitPlan}
          onKeepCurrent={handleKeepCurrentPlan}
        />

        <DailyRecapModal
          isOpen={isRecapModalOpen}
          recap={recapData}
          isLoading={isRecapLoading}
          onClose={() => setIsRecapModalOpen(false)}
        />

        <ReplanWatcherToast
          isVisible={isWatcherToastVisible}
          flaggedCount={flaggedOverrunItemIds.length}
          onReviewChanges={() => {
            setIsWatcherToastVisible(false);
            handleRegeneratePlan();
          }}
          onDismiss={handleKeepCurrentPlan}
        />

        <RecapPromptToast
          isVisible={isRecapPromptVisible}
          onOpenRecap={handleOpenRecap}
          onDismiss={() => {
            setIsRecapPromptVisible(false);
            setHasDismissedRecapPrompt(true);
          }}
        />

        <AddTaskReplanPromptModal
          isOpen={isAddTaskReplanPromptOpen}
          taskTitle={newlyAddedTaskTitle || ''}
          onConfirmReplan={() => {
            setIsAddTaskReplanPromptOpen(false);
            handleRegeneratePlan();
          }}
          onKeepInBacklog={() => {
            setIsAddTaskReplanPromptOpen(false);
          }}
        />

        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          initialWakeTime={wakeTime}
          initialSleepTime={sleepTime}
          initialEnergyProfile={energyProfile}
          initialReminderTone={reminderTone}
          initialTimezone={timezone}
          initialLanguage={language}
          onSave={handleSaveSettings}
        />

        <TaskListModal
          isOpen={isTaskListOpen}
          userId={user?.id || null}
          onClose={() => setIsTaskListOpen(false)}
          onRefreshTodayPlan={() => user && loadUserData(user)}
        />

        {/* Active Reminder Toast Banner */}
        {activeReminder && (
          <div className="fixed top-[max(1rem,env(safe-area-inset-top))] left-4 right-4 z-50 p-4 bg-ink-light border-2 border-brass rounded-2xl flex items-center justify-between shadow-2xl animate-fade-in">
            <div className="flex items-start space-x-3">
              <Bell className="w-5 h-5 text-brass mt-0.5 shrink-0" strokeWidth={2} />
              <div>
                <span className="text-[10px] font-mono text-brass uppercase tracking-wider">
                  Reminder: {activeReminder.item_type}
                </span>
                <h4 className="text-xs font-semibold text-parchment leading-tight">
                  {activeReminder.title}
                </h4>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveReminder(null)}
              className="text-slate-ui hover:text-parchment text-sm p-1 transition-colors"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}
      </div>
    </NextIntlClientProvider>
  );
}
