// AI enrichment for a campus row in /admin/v2/campus-marketing.
// Generates identity (short_name/mascot/cheer/city/state/etc), branding,
// a Survive-Accounting-friendly theme JSON, and course code mappings.
// Saves results to `campuses` and upserts `campus_courses`.
// Never publishes a campus.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-4-20250514";

// ---------- Course mapping (slug -> our canonical SA label) ----------
const SA_COURSES: Record<string, string> = {
  "intro-accounting-1": "Intro to Financial Accounting",
  "intro-accounting-2": "Intro to Managerial Accounting",
  "intermediate-accounting-1": "Intermediate Accounting I",
  "intermediate-accounting-2": "Intermediate Accounting II",
};

// ---------- Tool schema for Anthropic ----------
const ENRICH_TOOL = {
  name: "save_campus_enrichment",
  description: "Return structured enrichment data for a US university campus.",
  input_schema: {
    type: "object",
    properties: {
      identity: {
        type: "object",
        properties: {
          short_name: { type: "string", description: "Casual name used by students, e.g. 'Ole Miss', 'UT Austin'." },
          mascot: { type: "string" },
          cheer: { type: "string", description: "Short school cheer if widely known. Empty string if unknown." },
          city: { type: "string" },
          state: { type: "string", description: "Two-letter US state code." },
          school_type: { type: "string", enum: ["public_university", "private_university", "community_college", "liberal_arts", "technical", "other"] },
          business_school_name: { type: "string", description: "e.g. 'Patterson School of Accountancy'. Empty if unknown." },
          accounting_department_name: { type: "string", description: "Empty if unknown." },
          subreddit: { type: "string", description: "The university's primary subreddit name WITHOUT the r/ prefix, e.g. 'olemiss', 'UTAustin', 'aggies'. Return empty string if you are not confident a real subreddit exists." },
          subreddit_confidence: { type: "integer", minimum: 0, maximum: 100, description: "0-100 confidence the subreddit name is real and active." },
        },
        required: ["short_name", "mascot", "city", "state", "school_type"],
      },
      branding: {
        type: "object",
        properties: {
          color_primary: { type: "string", description: "Hex like #14213D — official primary school color." },
          color_secondary: { type: "string", description: "Hex." },
          color_tertiary: { type: "string", description: "Hex." },
        },
        required: ["color_primary"],
      },
      theme: {
        type: "object",
        description:
          "Survive-Accounting-friendly theme derived from school colors. Do NOT use raw bright school colors as large backgrounds. Prefer school colors as accents, buttons, borders, gradients, badges. Keep text readable. Use dark navy neutrals when school colors are too bright. Avoid yellow/gold as a large background unless darkened.",
        properties: {
          brand: {
            type: "object",
            properties: {
              primary: { type: "string" },
              secondary: { type: "string" },
              tertiary: { type: "string" },
            },
            required: ["primary", "secondary", "tertiary"],
          },
          ui: {
            type: "object",
            properties: {
              background: { type: "string", description: "Page background. Usually a dark neutral." },
              surface: { type: "string", description: "Card surface." },
              surface_alt: { type: "string" },
              text_primary: { type: "string" },
              text_secondary: { type: "string" },
              cta: { type: "string", description: "Primary CTA button background." },
              cta_text: { type: "string", description: "Text on CTA — must contrast cta." },
              border: { type: "string" },
              accent_soft: { type: "string" },
            },
            required: ["background", "surface", "surface_alt", "text_primary", "text_secondary", "cta", "cta_text", "border", "accent_soft"],
          },
          theme_mode: { type: "string", enum: ["dark", "light", "hybrid"] },
          contrast_notes: { type: "string" },
          safe_to_use: { type: "boolean" },
        },
        required: ["brand", "ui", "theme_mode", "contrast_notes", "safe_to_use"],
      },
      course_codes: {
        type: "array",
        description: "Local course codes/names for the four Survive Accounting courses. Omit any you genuinely don't know — do NOT invent codes.",
        items: {
          type: "object",
          properties: {
            sa_course: {
              type: "string",
              enum: [
                "intro-accounting-1",
                "intro-accounting-2",
                "intermediate-accounting-1",
                "intermediate-accounting-2",
              ],
            },
            local_course_code: { type: "string", description: "e.g. ACCY 201, ACCT 2010" },
            local_course_name: { type: "string" },
            confidence: { type: "integer", minimum: 0, maximum: 100 },
            notes: { type: "string" },
          },
          required: ["sa_course", "confidence"],
        },
      },
      confidence_notes: { type: "string", description: "Notes on overall confidence and anything uncertain." },
    },
    required: ["identity", "branding", "theme", "course_codes"],
  },
};

// ---------- Color utils ----------
function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function relLuminance([r, g, b]: [number, number, number]): number {
  const toLin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}
function contrastRatio(a: string, b: string): number {
  const ra = hexToRgb(a), rb = hexToRgb(b);
  if (!ra || !rb) return 0;
  const la = relLuminance(ra), lb = relLuminance(rb);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}
function isYellowish(hex: string): boolean {
  const rgb = hexToRgb(hex);
  if (!rgb) return false;
  const [r, g, b] = rgb;
  // high R+G, low B — yellow/gold
  return r > 180 && g > 150 && b < 120;
}
function isLight(hex: string): boolean {
  const rgb = hexToRgb(hex);
  if (!rgb) return false;
  return relLuminance(rgb) > 0.6;
}

// ---------- Theme validation ----------
function validateTheme(theme: any): { ok: boolean; warnings: string[] } {
  const warnings: string[] = [];
  if (!theme?.ui) return { ok: false, warnings: ["theme.ui missing"] };
  const ui = theme.ui;

  const ctaContrast = contrastRatio(ui.cta, ui.cta_text);
  if (ctaContrast < 4.5) warnings.push(`CTA contrast too low (${ctaContrast.toFixed(2)} < 4.5)`);

  const textContrast = contrastRatio(ui.background, ui.text_primary);
  if (textContrast < 4.5) warnings.push(`Hero text contrast too low (${textContrast.toFixed(2)} < 4.5)`);

  if (isYellowish(ui.background) && isLight(ui.background)) {
    warnings.push("Background is bright yellow/gold — darken it");
  }
  if (isLight(ui.background) && theme.theme_mode === "dark") {
    warnings.push("theme_mode=dark but background is light");
  }
  return { ok: warnings.length === 0, warnings };
}

// ---------- Anthropic call ----------
async function callAnthropic(campus: any): Promise<any> {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY not set");

  const ctx = [
    `University name: ${campus.name}`,
    campus.short_name && `Short name (existing): ${campus.short_name}`,
    campus.email_domain && `Email domain: ${campus.email_domain}`,
    campus.domains?.length && `Other domains: ${campus.domains.join(", ")}`,
    campus.website_url && `Website: ${campus.website_url}`,
    campus.state && `State (existing): ${campus.state}`,
    campus.city && `City (existing): ${campus.city}`,
    campus.country && `Country: ${campus.country}`,
  ].filter(Boolean).join("\n");

  const prompt = `You are enriching a US university record for "Survive Accounting", a study platform.

Context:
${ctx}

Return ALL fields via the save_campus_enrichment tool. Rules:
- Be honest. If you don't actually know the mascot/cheer/department names, return an empty string rather than guessing.
- Use the school's real official primary/secondary colors (hex).
- For SUBREDDIT: suggest the university's primary student subreddit (without the r/ prefix). Examples: University of Mississippi -> "olemiss", University of Texas at Austin -> "UTAustin", Texas A&M -> "aggies", Penn State -> "PennStateUniversity". Only return a name if you are confident the subreddit actually exists and is the main school sub. If unsure, return "" and confidence 0. Do NOT invent subreddit names.
- For the THEME: do NOT just slap raw school colors everywhere. Build a Survive-Accounting-friendly theme:
  * Dark navy or near-black backgrounds when school colors are too bright (yellow, gold, lime, hot pink, neon).
  * School colors are best used as accents: CTA buttons, borders, badges, gradients, highlights.
  * CTA text must have contrast ratio ≥ 4.5 against CTA background.
  * Hero text_primary must have contrast ≥ 4.5 against background.
  * Avoid yellow/gold as a large background unless darkened.
  * Set safe_to_use=false if you had to compromise heavily.
- For course_codes: only include the four SA courses you can confidently map to a real course at this school. Skip any you don't know. Do not invent course numbers. confidence is 0-100.
- For schools where you don't know specific course codes, return course_codes as an empty array.`;

  const r = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 4096,
      messages: [{ role: "user", content: prompt }],
      tools: [ENRICH_TOOL],
      tool_choice: { type: "tool", name: "save_campus_enrichment" },
    }),
    signal: AbortSignal.timeout(90000),
  });

  if (!r.ok) {
    const t = await r.text();
    throw new Error(`Anthropic ${r.status}: ${t.slice(0, 400)}`);
  }
  const data = await r.json();
  const toolUse = (data.content || []).find((c: any) => c.type === "tool_use");
  if (!toolUse?.input) {
    throw new Error(`No tool_use in Anthropic response: ${JSON.stringify(data).slice(0, 400)}`);
  }
  return toolUse.input;
}

// ---------- Main per-campus processor ----------
async function processOne(supabase: any, campusId: string) {
  const { data: campus, error: cErr } = await supabase
    .from("campuses")
    .select("id, name, short_name, email_domain, domains, website_url, country, state, city")
    .eq("id", campusId)
    .single();
  if (cErr || !campus) throw new Error(cErr?.message || "Campus not found");

  let result: any;
  try {
    result = await callAnthropic(campus);
  } catch (e) {
    await supabase.from("campuses").update({
      ai_enrichment_status: "failed",
      ai_enrichment_raw_json: { error: (e as Error).message, attempted_at: new Date().toISOString() },
    }).eq("id", campusId);
    return { campus_id: campusId, status: "failed", error: (e as Error).message };
  }

  const id = result.identity || {};
  const br = result.branding || {};
  const theme = result.theme || {};
  const codes = Array.isArray(result.course_codes) ? result.course_codes : [];

  const themeCheck = validateTheme(theme);
  const aiStatus = themeCheck.ok ? "enriched" : "needs_review";

  // Build course_codes_json summary
  const summary: Record<string, any> = {};
  for (const c of codes) {
    summary[c.sa_course] = {
      sa_label: SA_COURSES[c.sa_course],
      local_course_code: c.local_course_code || null,
      local_course_name: c.local_course_name || null,
      confidence: c.confidence ?? 0,
      notes: c.notes || null,
    };
  }

  const update: Record<string, unknown> = {
    short_name: id.short_name || campus.short_name || null,
    mascot: id.mascot || null,
    cheer: id.cheer || null,
    city: id.city || campus.city || null,
    state: id.state || campus.state || null,
    school_type: id.school_type || null,
    business_school_name: id.business_school_name || null,
    accounting_department_name: id.accounting_department_name || null,
    subreddit: (id.subreddit && String(id.subreddit).trim()) ? String(id.subreddit).trim().replace(/^r\//i, "") : null,
    subreddit_confidence: typeof id.subreddit_confidence === "number" ? id.subreddit_confidence : null,
    color_primary: br.color_primary || null,
    color_secondary: br.color_secondary || null,
    color_tertiary: br.color_tertiary || null,
    generated_theme_json: theme,
    course_codes_json: summary,
    ai_enrichment_status: aiStatus,
    ai_enrichment_raw_json: {
      raw: result,
      theme_validation: themeCheck,
      generated_at: new Date().toISOString(),
      model: MODEL,
    },
    enrichment_confidence_notes: result.confidence_notes || null,
    enriched_at: new Date().toISOString(),
  };

  const { error: uErr } = await supabase.from("campuses").update(update).eq("id", campusId);
  if (uErr) throw new Error(uErr.message);

  // Upsert campus_courses for each suggested mapping
  if (codes.length) {
    const { data: courseRows } = await supabase
      .from("courses")
      .select("id, slug")
      .in("slug", Object.keys(SA_COURSES));
    const courseBySlug = new Map<string, string>(
      (courseRows || []).map((r: any) => [r.slug, r.id]),
    );

    for (let i = 0; i < codes.length; i++) {
      const c = codes[i];
      const courseId = courseBySlug.get(c.sa_course);
      if (!courseId) continue;

      const { data: existing } = await supabase
        .from("campus_courses")
        .select("id")
        .eq("campus_id", campusId)
        .eq("course_id", courseId)
        .maybeSingle();

      const row = {
        campus_id: campusId,
        course_id: courseId,
        local_course_code: c.local_course_code || null,
        local_course_name: c.local_course_name || null,
        display_order: i,
        course_match_confidence: c.confidence ?? 0,
        course_match_notes: c.notes || null,
        source: "ai_enrichment",
        is_active: true,
      };

      if (existing?.id) {
        await supabase.from("campus_courses").update(row).eq("id", existing.id);
      } else {
        await supabase.from("campus_courses").insert(row);
      }
    }
  }

  return {
    campus_id: campusId,
    status: aiStatus,
    theme_warnings: themeCheck.warnings,
    course_count: codes.length,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json().catch(() => ({}));
    const { campus_id, campus_ids, wait } = body as { campus_id?: string; campus_ids?: string[]; wait?: boolean };
    const allIds = campus_ids?.length ? campus_ids : (campus_id ? [campus_id] : []);
    if (!allIds.length) {
      return new Response(JSON.stringify({ error: "campus_id or campus_ids required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Cap each invocation so EdgeRuntime.waitUntil can finish before the runtime
    // is recycled. Anything beyond MAX_PER_INVOCATION is relayed to a fresh
    // invocation so each Edge instance only owns a small batch.
    const MAX_PER_INVOCATION = 25;
    const ids = allIds.slice(0, MAX_PER_INVOCATION);
    const overflow = allIds.slice(MAX_PER_INVOCATION);

    // Mark this batch as processing immediately so the UI / polling can react
    await supabase
      .from("campuses")
      .update({ ai_enrichment_status: "processing" })
      .in("id", ids);

    const runAll = async () => {
      for (const id of ids) {
        try {
          await processOne(supabase, id);
        } catch (e) {
          console.error("campus-ai-enrichment processOne failed", id, (e as Error).message);
          try {
            await supabase.from("campuses").update({
              ai_enrichment_status: "failed",
              ai_enrichment_raw_json: { error: (e as Error).message, attempted_at: new Date().toISOString() },
            }).eq("id", id);
          } catch (_) { /* ignore */ }
        }
        await new Promise((r) => setTimeout(r, 300));
      }
    };

    const relayOverflow = async () => {
      if (!overflow.length) return;
      try {
        await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/campus-ai-enrichment`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
            "apikey": Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
          },
          body: JSON.stringify({ campus_ids: overflow }),
        });
      } catch (e) {
        console.error("campus-ai-enrichment overflow relay failed", (e as Error).message);
      }
    };

    // Synchronous mode for tests/cron debugging; default is background.
    if (wait) {
      await runAll();
      await relayOverflow();
      return new Response(JSON.stringify({ status: "completed", count: ids.length, relayed: overflow.length }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // @ts-ignore EdgeRuntime is provided by Supabase edge runtime
    EdgeRuntime.waitUntil((async () => { await runAll(); await relayOverflow(); })());

    return new Response(JSON.stringify({ status: "queued", count: ids.length, relayed: overflow.length, campus_ids: ids }), {
      status: 202,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
