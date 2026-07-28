'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase/client';
import { Navbar } from '../components/Navbar';
import { PlanItemList, PlanItem } from '../components/PlanItemList';
import { TaskFormModal, CreateTaskPayload } from '../components/TaskFormModal';
import { EnergyModal } from '../components/EnergyModal';
import { AuthForm } from '../components/AuthForm';
import { generateFallbackPlan, generateFallbackReplan } from '../lib/planner/fallback-planner';
import { PlannerInputContext, ReplannerInputContext, EnergyLevel, PlanItemOutput } from '../lib/types/planner';

import { ReplanDiffModal } from '../components/ReplanDiffModal';
import { DailyRecapModal, RecapData } from '../components/DailyRecapModal';
import { EditPlanModal } from '../components/EditPlanModal';
import { ReplanWatcherToast } from '../components/ReplanWatcherToast';
import { RecapPromptToast } from '../components/RecapPromptToast';
import { AddTaskReplanPromptModal } from '../components/AddTaskReplanPromptModal';

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // User state
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel>('medium');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepTime, setSleepTime] = useState('23:00');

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
  const [isEnergyModalOpen, setIsEnergyModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDiffModalOpen, setIsDiffModalOpen] = useState(false);
  const [oldDiffItems, setOldDiffItems] = useState<PlanItem[]>([]);
  const [newDiffItems, setNewDiffItems] = useState<PlanItem[]>([]);

  // Recap state
  const [isRecapModalOpen, setIsRecapModalOpen] = useState(false);
  const [recapData, setRecapData] = useState<RecapData | null>(null);
  const [isRecapLoading, setIsRecapLoading] = useState(false);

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

        if (items) {
          setPlanItems(items as PlanItem[]);
        }
      } else {
        setPlanStatus('none');
        setPlanItems([]);
      }
    } catch (err) {
      console.error('Error loading user data:', err);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      if (user) loadUserData(user);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) loadUserData(currentUser);
    });

    return () => subscription.unsubscribe();
  }, [loadUserData]);

  // Client-Side Overrun Watcher (runs while Today screen is active)
  useEffect(() => {
    const OVERRUN_THRESHOLD_MS = 30 * 60 * 1000; // 30 minutes threshold

    const checkOverruns = () => {
      const now = Date.now();
      const newlyFlagged: string[] = [];

      planItems.forEach((item) => {
        if (item.status === 'pending') {
          const endTime = new Date(item.scheduled_end).getTime();
          if (now > endTime + OVERRUN_THRESHOLD_MS) {
            if (!dismissedFlaggedItemIds.has(item.id)) {
              newlyFlagged.push(item.id);
            }
          }
        }
      });

      if (newlyFlagged.length > 0) {
        setFlaggedOverrunItemIds(newlyFlagged);
        setIsWatcherToastVisible(true);
      }
    };

    checkOverruns();
    const interval = setInterval(checkOverruns, 30000);
    return () => clearInterval(interval);
  }, [planItems, dismissedFlaggedItemIds]);

  // Scheduled Evening Recap Watcher (Trigger A: e.g. 9pm or sleep_time - 1 hour reached)
  useEffect(() => {
    const checkScheduledRecap = () => {
      const now = new Date();
      const currentHour = now.getHours();

      let recapHour = 21; // Default 9pm
      if (sleepTime) {
        const sleepHour = parseInt(sleepTime.split(':')[0], 10);
        if (!isNaN(sleepHour)) {
          recapHour = Math.max(18, sleepHour - 1);
        }
      }

      if (currentHour >= recapHour && planStatus !== 'completed' && !hasDismissedRecapPrompt) {
        setIsRecapPromptVisible(true);
      }
    };

    checkScheduledRecap();
    const interval = setInterval(checkScheduledRecap, 60000);
    return () => clearInterval(interval);
  }, [sleepTime, planStatus, hasDismissedRecapPrompt]);

  // Log energy level & auto-build plan
  const handleSelectEnergy = async (level: EnergyLevel, numeric: number) => {
    setEnergyLevel(level);
    setHasLoggedEnergyToday(true);
    if (user) {
      await supabase.from('energy_logs').insert({
        user_id: user.id,
        energy_level: numeric,
        notes: `Logged via web UI: ${level}`,
      });
    }
    // Step 2 & 3: Auto-trigger plan generation
    await handleRegeneratePlan(level);
  };

  // Skip energy check-in (uses default 'medium')
  const handleSkipEnergy = async () => {
    setEnergyLevel('medium');
    setHasLoggedEnergyToday(true);
    await handleRegeneratePlan('medium');
  };

  // Commit draft plan -> status = "committed"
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

  // Save client-side manual edits (zero AI call)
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

  // Create new task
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
      status: 'pending',
    });

    if (error) throw error;

    // Step 4: Surface lightweight prompt if a plan is committed for today
    if (planStatus === 'committed' || planStatus === 'active') {
      setNewlyAddedTaskTitle(taskPayload.title);
      setIsAddTaskReplanPromptOpen(true);
    }
  };

  // Update Plan Item Status (Completed / Skipped / Pending)
  const handleUpdateItemStatus = async (
    itemId: string,
    newStatus: 'completed' | 'skipped' | 'pending'
  ) => {
    // Optimistic UI update
    setPlanItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, status: newStatus } : item))
    );

    if (user) {
      await supabase.from('plan_items').update({ status: newStatus }).eq('id', itemId);
    }

    // ON user marking any task as "skipped" -> IMMEDIATELY flag for replan (no threshold wait needed)
    if (newStatus === 'skipped' && !dismissedFlaggedItemIds.has(itemId)) {
      setFlaggedOverrunItemIds((prev) => Array.from(new Set([...prev, itemId])));
      setIsWatcherToastVisible(true);
    }
  };

  // ON "Keep current plan" -> dismiss banner & don't ask again for this same set of flagged items
  const handleKeepCurrentPlan = () => {
    setIsWatcherToastVisible(false);
    setIsDiffModalOpen(false);
    setDismissedFlaggedItemIds((prev) => new Set([...prev, ...flaggedOverrunItemIds]));
  };

  // Generate / Regenerate Daily Plan (Supports Mid-Day Replanning)
  const handleRegeneratePlan = async (overrideEnergy?: EnergyLevel) => {
    if (!user) return;
    setIsGenerating(true);

    try {
      // 1. Fetch pending tasks from DB
      const { data: dbTasks } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'pending');

      const pendingTasks = (dbTasks || []).map((t) => ({
        id: t.id,
        title: t.title,
        deadline: t.deadline,
        is_hard_deadline: t.is_hard_deadline,
        estimated_effort_minutes: t.estimated_duration || 30,
        energy_requirement: (t.energy_required as EnergyLevel) || 'medium',
        priority_hint: t.effort_level as 'low' | 'medium' | 'high',
      }));

      // Identify resolved items from existing plan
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

      // Determine remaining nudge requirements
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

      // Capture pending items prior to replan for diff comparison
      const oldRemainingItems = planItems.filter((i) => i.status === 'pending');

      // 2. Attempt Edge Function invoke first
      let success = false;
      try {
        const { data: edgeRes, error: edgeErr } = await supabase.functions.invoke('generate-plan', {
          body: payload,
        });

        if (!edgeErr && edgeRes?.items) {
          const updatedItems = isMidDayReplan ? [...resolvedItems, ...edgeRes.items] : edgeRes.items;
          setPlanItems(updatedItems as PlanItem[]);
          setPlanSource(edgeRes.source || 'ai');
          setAiNotes(edgeRes.ai_notes || null);
          if (!isMidDayReplan) {
            setPlanStatus('draft');
          }

          if (isMidDayReplan) {
            setOldDiffItems(oldRemainingItems);
            setNewDiffItems((edgeRes.new_remaining_items || edgeRes.items) as PlanItem[]);
            setIsDiffModalOpen(true);
          }
          success = true;
        }
      } catch (err) {
        console.warn('Edge function unavailable, using fallback planner:', err);
      }

      // 3. Client Fallback Replanner/Planner
      if (!success) {
        console.log('Running deterministic client fallback planner/replanner...');
        setPlanSource('fallback_rule');
        const fallback = isMidDayReplan
          ? generateFallbackReplan(payload as ReplannerInputContext)
          : generateFallbackPlan(payload as PlannerInputContext);

        const { data: existingPlan } = await supabase
          .from('daily_plans')
          .select('id')
          .eq('user_id', user.id)
          .eq('plan_date', planDate)
          .single();

        let planId = existingPlan?.id;

        if (planId) {
          await supabase
            .from('plan_items')
            .delete()
            .eq('daily_plan_id', planId)
            .eq('status', 'pending');
        } else {
          const { data: newPlan } = await supabase
            .from('daily_plans')
            .insert({ user_id: user.id, plan_date: planDate, status: 'draft', source: 'fallback_rule' })
            .select('id')
            .single();
          planId = newPlan?.id;
        }

        if (planId) {
          const newDbItems = fallback.items.map((item: PlanItemOutput, idx: number) => {
            const start = new Date(item.scheduled_time);
            const duration = item.duration_minutes || (item.type === 'nudge' ? 15 : 30);
            const end = new Date(start.getTime() + duration * 60 * 1000);
            return {
              daily_plan_id: planId,
              user_id: user.id,
              ref_id: item.ref_id || null,
              title: item.reasoning_short,
              item_type: item.type,
              scheduled_start: start.toISOString(),
              scheduled_end: end.toISOString(),
              duration_minutes: duration,
              order_index: (resolvedItems.length || 0) + idx,
              status: 'pending',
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

      // Step 4: UPDATE daily_plan.status -> "completed"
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
      <div className="min-h-screen bg-ink flex items-center justify-center text-slate-light text-sm">
        <div className="flex items-center space-x-3">
          <div className="w-5 h-5 border-2 border-brass border-t-transparent rounded-full animate-spin" />
          <span className="font-mono text-xs uppercase tracking-wider">Loading ALIM…</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthForm onSuccess={() => loadUserData} />;
  }

  return (
    <div className="min-h-screen bg-ink text-parchment flex flex-col pb-12">
      <Navbar
        userEmail={user.email || null}
        currentEnergy={energyLevel}
        onOpenEnergyModal={() => setIsEnergyModalOpen(true)}
        onOpenTaskModal={() => setIsTaskModalOpen(true)}
        onOpenRecapModal={handleOpenRecap}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 max-w-md mx-auto w-full px-4 pt-4">
        <PlanItemList
          planDate={planDate}
          planSource={planSource}
          planStatus={planStatus}
          hasLoggedEnergyToday={hasLoggedEnergyToday}
          aiNotes={aiNotes}
          items={planItems}
          isGenerating={isGenerating}
          onUpdateStatus={handleUpdateItemStatus}
          onRegenerate={handleRegeneratePlan}
          onCommitPlan={handleCommitPlan}
          onEditPlan={() => setIsEditModalOpen(true)}
          onOpenEnergyModal={() => setIsEnergyModalOpen(true)}
        />
      </main>

      <TaskFormModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSubmit={handleCreateTask}
      />

      <EnergyModal
        isOpen={isEnergyModalOpen}
        currentLevel={energyLevel}
        onClose={() => setIsEnergyModalOpen(false)}
        onSelectLevel={handleSelectEnergy}
        onSkip={handleSkipEnergy}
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
    </div>
  );
}
