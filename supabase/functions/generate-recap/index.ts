import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const RECAP_PROMPT = `You are an encouraging, energy-aware productivity coach. 
Analyze the user's daily task completion summary and recent 3-5 day history, and produce 1 to 3 short, action-oriented, encouraging reflections or insights about their pacing, focus, and energy balance today.

STRICT OUTPUT RULES:
- Respond with ONLY valid JSON matching: { "ai_insights": ["short sentence 1", "short sentence 2"] }
- No preamble, no markdown formatting outside JSON.
- Keep each insight under 20 words.`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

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

    // 1. FETCH daily_plan + all plan_items for this user+date
    const { data: dailyPlan, error: planError } = await supabaseClient
      .from('daily_plans')
      .select('id')
      .eq('user_id', user.id)
      .eq('plan_date', dateStr)
      .single();

    if (planError || !dailyPlan) {
      return new Response(
        JSON.stringify({ error: `No daily plan found for date ${dateStr}` }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: planItems } = await supabaseClient
      .from('plan_items')
      .select('*')
      .eq('daily_plan_id', dailyPlan.id)
      .order('order_index', { ascending: true });

    const items = planItems || [];

    // 2. COMPUTE completion_summary (counts of done/skipped tasks, nudges)
    const completedCount = items.filter((i) => i.status === 'completed').length;
    const skippedCount = items.filter((i) => i.status === 'skipped').length;
    const pendingCount = items.filter((i) => i.status === 'pending').length;

    const completionSummary = {
      completed_count: completedCount,
      skipped_count: skippedCount,
      pending_count: pendingCount,
      total_items: items.length,
      items_detail: items.map((i) => ({
        title: i.title,
        item_type: i.item_type,
        status: i.status,
      })),
    };

    // 3. FETCH last 3-5 days of daily_recap summaries (light history)
    const { data: recentRecaps } = await supabaseClient
      .from('daily_recaps')
      .select('recap_date, completed_count, skipped_count')
      .eq('user_id', user.id)
      .neq('recap_date', dateStr)
      .order('recap_date', { ascending: false })
      .limit(5);

    // 4. BUILD Recap Gemini input payload
    const recapPayload = {
      date: dateStr,
      completion_summary: completionSummary,
      recent_history: recentRecaps || [],
    };

    let aiInsights: string[] = [];

    // 5. TRY Gemini call -> PARSE (On failure: fall back to empty array)
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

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
                    { text: RECAP_PROMPT },
                    { text: `RECAP INPUT CONTEXT:\n${JSON.stringify(recapPayload, null, 2)}` },
                  ],
                },
              ],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.3,
              },
            }),
          }
        );

        if (response.ok) {
          const geminiData = await response.json();
          const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = JSON.parse(rawText);
            if (Array.isArray(parsed.ai_insights)) {
              aiInsights = parsed.ai_insights;
            }
          }
        }
      } catch (err) {
        console.warn('Gemini API recap call failed, omitting ai_insights:', err);
        aiInsights = [];
      }
    }

    const summaryNotes = `Completed ${completedCount}/${items.length} items (${skippedCount} skipped, ${pendingCount} pending).`;

    // 6. WRITE daily_recap row with completion_summary + ai_insights
    const { data: existingRecap } = await supabaseClient
      .from('daily_recaps')
      .select('id')
      .eq('user_id', user.id)
      .eq('recap_date', dateStr)
      .single();

    let recapId: string;

    if (existingRecap) {
      recapId = existingRecap.id;
      await supabaseClient
        .from('daily_recaps')
        .update({
          daily_plan_id: dailyPlan.id,
          completed_count: completedCount,
          skipped_count: skippedCount,
          summary_notes: summaryNotes,
          ai_insights: aiInsights,
        })
        .eq('id', recapId);
    } else {
      const { data: newRecap, error: recapInsertErr } = await supabaseClient
        .from('daily_recaps')
        .insert({
          user_id: user.id,
          daily_plan_id: dailyPlan.id,
          recap_date: dateStr,
          completed_count: completedCount,
          skipped_count: skippedCount,
          summary_notes: summaryNotes,
          ai_insights: aiInsights,
        })
        .select('id')
        .single();

      if (recapInsertErr || !newRecap) {
        throw new Error(`Failed to save daily_recap: ${recapInsertErr?.message}`);
      }
      recapId = newRecap.id;
    }

    // 7. RETURN recap to client
    return new Response(
      JSON.stringify({
        success: true,
        recap_id: recapId,
        recap_date: dateStr,
        completed_count: completedCount,
        skipped_count: skippedCount,
        summary_notes: summaryNotes,
        ai_insights: aiInsights,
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
