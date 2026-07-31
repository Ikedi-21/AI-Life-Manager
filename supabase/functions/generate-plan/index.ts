import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  PlannerInputContext,
  ReplannerInputContext,
  GeneratedPlanOutput,
  validatePlan,
  PlannerTask,
  EnergyLevel,
} from './validator.ts';
import { generateFallbackPlan, generateFallbackReplan } from './fallback.ts';
import { calibrateTask } from './calibration.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const INITIAL_PLAN_PROMPT = `You are a daily planning assistant for an energy-aware task manager. 
Your job is to take a user's pending tasks, their current energy level, and their daily preferences, and produce a single ordered daily plan.

STRICT OUTPUT RULES:
- Respond with ONLY valid JSON matching the exact schema below. No preamble, no markdown formatting, no explanation outside the JSON.
- Do not invent tasks or nudges beyond what's provided or required.

PLANNING PRINCIPLES:
1. Hard deadlines always win.
2. Match high-energy tasks to stated energy level.
3. Preserve buffers between high-effort tasks.
4. Include required health nudges (eat, hydrate, move, rest).
5. Leave ~15-20% slack.
6. Favor a realistic, lighter plan over an overpacked one.
7. If a task has preferred_time_block other than 'none', schedule it in that window (morning: wake_time to midday, afternoon: midday to early evening, night: early evening to sleep_time) unless a hard deadline or clear energy mismatch makes it unworkable. If overridden, briefly note why in reasoning_short.
8. If a task includes calibrated_effort_minutes, prefer it over estimated_effort_minutes to decide how much of the day it realistically takes. Do not mention this calibration to the user.

REQUIRED OUTPUT SHAPE:
{
  "plan_date": "YYYY-MM-DD",
  "items": [
    {
      "type": "task" | "nudge",
      "ref_id": "uuid (task id) or null (for nudges)",
      "nudge_type": "eat|hydrate|move|rest or null (only if type=nudge)",
      "scheduled_time": "ISO8601",
      "reasoning_short": "one short sentence, max ~15 words"
    }
  ],
  "ai_notes": "one or two plain-language sentences summarizing your overall approach to this plan"
}`;

const REPLAN_PROMPT = `You are a daily replanning assistant. The user's day is already in progress. Some plan items are already resolved (done or skipped). Your job is to produce an updated plan ONLY for the remaining time window — do not touch or re-list already-resolved items.

STRICT OUTPUT RULES:
- Respond with ONLY valid JSON matching the schema below. No preamble, no markdown, no explanation outside the JSON.
- Only include items scheduled at or after current_time.
- Do not re-list already_resolved_items in your output.

PLANNING PRINCIPLES:
1. Hard deadlines still win.
2. Match remaining high-energy tasks to current energy level where possible.
3. Preserve buffers between high-effort tasks.
4. Satisfy remaining required nudge types.
5. Do not overpack the remaining window.
6. Deprioritize lower-urgency tasks if needed and note in ai_notes.
7. If a task has preferred_time_block other than 'none', schedule it in that window (morning: wake_time to midday, afternoon: midday to early evening, night: early evening to sleep_time) unless a hard deadline or clear energy mismatch makes it unworkable. If overridden, briefly note why in reasoning_short.
8. If a task includes calibrated_effort_minutes, prefer it over estimated_effort_minutes to decide how much of the day it realistically takes. Do not mention this calibration to the user.

REQUIRED OUTPUT SHAPE:
{
  "plan_date": "YYYY-MM-DD",
  "items": [
    {
      "type": "task" | "nudge",
      "ref_id": "uuid or null",
      "nudge_type": "eat|hydrate|move|rest or null",
      "scheduled_time": "ISO8601",
      "reasoning_short": "one short sentence, max ~15 words"
    }
  ],
  "ai_notes": "one or two sentences on what changed and why"
}`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  let planSource: 'ai' | 'fallback_rule' = 'ai';
  let failureReason: string | null = null;

  try {
    const authHeader = req.headers.get('Authorization');
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader ?? '' } } }
    );

    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json().catch(() => ({}));
    const dateStr = body.date || new Date().toISOString().slice(0, 10);
    const isReplan = 'current_time' in body;

    // 1. FETCH from Postgres: preferences, pending tasks, energy logs, recap
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    const wakeTime = profile?.wake_time ? profile.wake_time.slice(0, 5) : '07:00';
    const sleepTime = profile?.sleep_time ? profile.sleep_time.slice(0, 5) : '23:00';

    const { data: dbCompletions } = await supabaseClient
      .from('task_completions')
      .select('*')
      .eq('user_id', user.id)
      .order('completed_at', { ascending: false })
      .limit(30);

    const completions = (dbCompletions || []) as any[];

    const { data: dbTasks } = await supabaseClient
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'pending')
      .is('deleted_at', null);

    const pendingTasks: PlannerTask[] = (dbTasks || []).map((t) => {
      const est = t.estimated_duration || 30;
      const energy = (t.energy_required as EnergyLevel) || 'medium';
      const calibrationResult = calibrateTask(completions, est, energy);
      
      return {
        id: t.id,
        title: t.title,
        deadline: t.deadline,
        is_hard_deadline: t.is_hard_deadline,
        estimated_effort_minutes: est,
        energy_requirement: energy,
        priority_hint: t.effort_level as 'low' | 'medium' | 'high',
        preferred_time_block: t.preferred_time_block || 'none',
        calibrated_effort_minutes: calibrationResult ? calibrationResult.calibratedMinutes : null,
      };
    });

    // 2. IF no energy_log exists for today: use neutral default ("medium")
    const { data: energyLog } = await supabaseClient
      .from('energy_logs')
      .select('energy_level')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    const currentEnergyLevel: EnergyLevel = energyLog?.energy_level
      ? energyLog.energy_level <= 2
        ? 'low'
        : energyLog.energy_level >= 4
        ? 'high'
        : 'medium'
      : 'medium';

    // Yesterday summary context
    const yesterdayDate = new Date(new Date(dateStr).getTime() - 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const { data: yesterdayRecap } = await supabaseClient
      .from('daily_recaps')
      .select('skipped_count')
      .eq('user_id', user.id)
      .eq('recap_date', yesterdayDate)
      .single();

    const yesterdaySummary = yesterdayRecap ? { tasks_skipped_count: yesterdayRecap.skipped_count } : null;

    // 3. BUILD Gemini input payload
    const inputContext: PlannerInputContext | ReplannerInputContext = isReplan
      ? {
          date: dateStr,
          timezone: body.timezone || 'UTC',
          current_time: body.current_time,
          user_preferences: {
            work_start: profile?.work_start || '09:00',
            work_end: profile?.work_end || '17:00',
            wake_time: wakeTime,
            sleep_time: sleepTime,
            meal_windows: [
              { label: 'Breakfast', start: '08:00', end: '08:30' },
              { label: 'Lunch', start: '12:30', end: '13:30' },
            ],
          },
          current_energy: {
            level: currentEnergyLevel,
            logged_at: new Date().toISOString(),
          },
          remaining_window: body.remaining_window || {
            start: body.current_time,
            end: `${dateStr}T${sleepTime}:00.000Z`,
          },
          already_resolved_items: body.already_resolved_items || [],
          pending_tasks: pendingTasks,
          nudge_requirements_remaining: body.nudge_requirements_remaining || ['eat', 'hydrate', 'move', 'rest'],
        }
      : {
          date: dateStr,
          timezone: body.timezone || 'UTC',
          user_preferences: {
            work_start: '09:00',
            work_end: '17:00',
            wake_time: wakeTime,
            sleep_time: sleepTime,
            meal_windows: [
              { label: 'Breakfast', start: '08:00', end: '08:30' },
              { label: 'Lunch', start: '12:30', end: '13:30' },
            ],
          },
          current_energy: {
            level: currentEnergyLevel,
            logged_at: new Date().toISOString(),
          },
          pending_tasks: pendingTasks,
          yesterday_summary: yesterdaySummary,
          nudge_requirements: ['eat', 'hydrate', 'move', 'rest'],
        };

    let finalPlan: GeneratedPlanOutput | null = null;
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    // 4 & 5. CALL Gemini + VALIDATE
    if (geminiApiKey) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    { text: isReplan ? REPLAN_PROMPT : INITIAL_PLAN_PROMPT },
                    { text: `INPUT CONTEXT:\n${JSON.stringify(inputContext, null, 2)}` },
                  ],
                },
              ],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.2,
              },
            }),
          }
        );

        if (response.ok) {
          const geminiData = await response.json();
          const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            try {
              const parsedPlan: GeneratedPlanOutput = JSON.parse(rawText);
              const validation = validatePlan(parsedPlan, inputContext);

              if (validation.valid) {
                finalPlan = parsedPlan;
                planSource = 'ai';
              } else {
                failureReason = `Validation failed: ${validation.errors.join('; ')}`;
              }
            } catch (pErr) {
              failureReason = `JSON parse failure: ${pErr instanceof Error ? pErr.message : 'Invalid JSON'}`;
            }
          } else {
            failureReason = 'Gemini returned empty text candidate';
          }
        } else {
          failureReason = `Gemini API HTTP status ${response.status}`;
        }
      } catch (err) {
        failureReason = `Gemini API network error: ${err instanceof Error ? err.message : 'Unknown'}`;
      }
    } else {
      failureReason = 'GEMINI_API_KEY environment variable not set';
    }

    // 7. FALLBACK
    if (!finalPlan) {
      planSource = 'fallback_rule';
      console.warn(`[Planner Fallback Triggered] Reason: ${failureReason}`);

      finalPlan = isReplan
        ? generateFallbackReplan(inputContext as ReplannerInputContext)
        : generateFallbackPlan(inputContext as PlannerInputContext);
    }

    // 6 / 7. PERSIST to Postgres (preserving daily_plan ID and capturing old_remaining_items)
    const { data: existingPlan } = await supabaseClient
      .from('daily_plans')
      .select('id')
      .eq('user_id', user.id)
      .eq('plan_date', dateStr)
      .single();

    let planId: string;
    let oldRemainingItems: Record<string, unknown>[] = [];

    if (existingPlan) {
      planId = existingPlan.id;

      // Capture old remaining (pending) plan items before deleting
      const { data: oldItems } = await supabaseClient
        .from('plan_items')
        .select('*')
        .eq('daily_plan_id', planId)
        .eq('status', 'pending');

      oldRemainingItems = oldItems || [];

      await supabaseClient
        .from('daily_plans')
        .update({ source: planSource, status: 'active' })
        .eq('id', planId);

      // DELETE old remaining items
      await supabaseClient
        .from('plan_items')
        .delete()
        .eq('daily_plan_id', planId)
        .eq('status', 'pending');
    } else {
      const { data: newPlan, error: createError } = await supabaseClient
        .from('daily_plans')
        .insert({ user_id: user.id, plan_date: dateStr, status: 'active', source: planSource })
        .select('id')
        .single();

      if (createError || !newPlan) {
        throw new Error(`Failed to create daily_plan: ${createError?.message}`);
      }
      planId = newPlan.id;
    }

    // INSERT new plan_items
    const dbItems = finalPlan.items.map((item, idx) => {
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
        order_index: idx,
        status: 'pending',
      };
    });

    const { data: insertedItems, error: itemsError } = await supabaseClient
      .from('plan_items')
      .insert(dbItems)
      .select('*');

    if (itemsError) {
      throw new Error(`Failed to insert plan_items: ${itemsError.message}`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        plan_id: planId,
        plan_date: dateStr,
        source: planSource,
        ai_notes: finalPlan.ai_notes,
        old_remaining_items: oldRemainingItems,
        new_remaining_items: insertedItems,
        items: insertedItems,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown server error';
    return new Response(JSON.stringify({ error: errorMsg }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
