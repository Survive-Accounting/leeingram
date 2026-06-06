import { supabase } from "@/integrations/supabase/client";
import type { CEQ, Chapter, Course, TeachingAssetLite } from "./types";
import { compareSourceNumber } from "./slugs";

export async function fetchCourses(): Promise<Course[]> {
  const { data, error } = await supabase
    .from("courses")
    .select("id, course_name, code")
    .order("code");
  if (error) throw error;
  return (data ?? []) as Course[];
}

export async function fetchChapters(): Promise<Chapter[]> {
  const { data, error } = await supabase
    .from("chapters")
    .select("id, course_id, chapter_number, chapter_name")
    .order("chapter_number");
  if (error) throw error;
  return (data ?? []) as Chapter[];
}

export async function fetchChapterAssets(chapterId: string): Promise<TeachingAssetLite[]> {
  const { data, error } = await supabase
    .from("teaching_assets")
    .select("id, chapter_id, asset_name, source_number, source_type, problem_type, survive_problem_text, survive_solution_text, journal_entry_block, solution_screenshot_url, problem_title, instruction_list, instruction_1, instruction_2, instruction_3, instruction_4, instruction_5")
    .eq("chapter_id", chapterId);
  if (error) throw error;
  const rows = (data ?? []) as TeachingAssetLite[];
  return rows.sort((a, b) => compareSourceNumber(a.source_number, b.source_number));
}

export async function fetchAsset(id: string): Promise<TeachingAssetLite | null> {
  const { data, error } = await supabase
    .from("teaching_assets")
    .select("id, chapter_id, asset_name, source_number, source_type, problem_type, survive_problem_text, survive_solution_text, journal_entry_block, solution_screenshot_url, problem_title, instruction_list, instruction_1, instruction_2, instruction_3, instruction_4, instruction_5")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as TeachingAssetLite | null;
}

export async function fetchCoreFlags(chapterId?: string): Promise<Set<string>> {
  let q = supabase.from("teaching_asset_ceq_flags").select("teaching_asset_id, is_core, teaching_assets!inner(chapter_id)");
  if (chapterId) q = q.eq("teaching_assets.chapter_id", chapterId);
  const { data, error } = await q;
  if (error) throw error;
  return new Set((data ?? []).filter((r: any) => r.is_core).map((r: any) => r.teaching_asset_id));
}

export async function setCoreFlag(teachingAssetId: string, isCore: boolean) {
  if (!isCore) {
    const { error } = await supabase
      .from("teaching_asset_ceq_flags")
      .delete()
      .eq("teaching_asset_id", teachingAssetId);
    if (error) throw error;
    return;
  }
  const { error } = await supabase
    .from("teaching_asset_ceq_flags")
    .upsert({ teaching_asset_id: teachingAssetId, is_core: true }, { onConflict: "teaching_asset_id" });
  if (error) throw error;
}

// ---------- Part-level focus (within a core asset) ----------

export interface PartFocusRow {
  teaching_asset_id: string;
  part_index: number;
  part_label: string;
}

export async function fetchPartFocus(chapterId?: string): Promise<PartFocusRow[]> {
  let q = supabase
    .from("teaching_asset_ceq_part_focus")
    .select("teaching_asset_id, part_index, part_label, teaching_assets!inner(chapter_id)");
  if (chapterId) q = q.eq("teaching_assets.chapter_id", chapterId);
  const { data, error } = await q;
  if (error) throw error;
  return ((data ?? []) as any[]).map((r) => ({
    teaching_asset_id: r.teaching_asset_id,
    part_index: r.part_index,
    part_label: r.part_label,
  }));
}

export async function togglePartFocus(
  teachingAssetId: string,
  partIndex: number,
  partLabel: string,
  on: boolean,
) {
  if (!on) {
    const { error } = await supabase
      .from("teaching_asset_ceq_part_focus")
      .delete()
      .eq("teaching_asset_id", teachingAssetId)
      .eq("part_index", partIndex);
    if (error) throw error;
    return;
  }
  const { error } = await supabase
    .from("teaching_asset_ceq_part_focus")
    .upsert(
      { teaching_asset_id: teachingAssetId, part_index: partIndex, part_label: partLabel },
      { onConflict: "teaching_asset_id,part_index" },
    );
  if (error) throw error;
}

export async function fetchCEQs(filters?: { teachingAssetId?: string; chapterId?: string }): Promise<CEQ[]> {
  let q = supabase.from("ceqs").select("*").order("updated_at", { ascending: false });
  if (filters?.teachingAssetId) q = q.eq("teaching_asset_id", filters.teachingAssetId);
  if (filters?.chapterId) {
    // join via teaching_assets
    q = supabase
      .from("ceqs")
      .select("*, teaching_assets!inner(chapter_id)")
      .eq("teaching_assets.chapter_id", filters.chapterId)
      .order("updated_at", { ascending: false });
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as CEQ[];
}

export async function fetchAllCEQs(): Promise<CEQ[]> {
  const { data, error } = await supabase.from("ceqs").select("*").order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as CEQ[];
}

export async function fetchCEQ(id: string): Promise<CEQ | null> {
  const { data, error } = await supabase.from("ceqs").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as unknown as CEQ | null;
}

export async function createCEQ(teachingAssetId: string, partial?: Partial<CEQ>): Promise<CEQ> {
  const { data, error } = await supabase
    .from("ceqs")
    .insert({ teaching_asset_id: teachingAssetId, ...(partial ?? {}) } as any)
    .select("*")
    .single();
  if (error) throw error;
  return data as unknown as CEQ;
}

export async function updateCEQ(id: string, patch: Partial<CEQ>): Promise<CEQ> {
  const { id: _ignore, created_at, updated_at, ...rest } = patch as any;
  const { data, error } = await supabase
    .from("ceqs")
    .update(rest)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as unknown as CEQ;
}

export async function duplicateCEQ(id: string): Promise<CEQ> {
  const src = await fetchCEQ(id);
  if (!src) throw new Error("CEQ not found");
  const { id: _i, created_at, updated_at, ...rest } = src;
  return await createCEQ(src.teaching_asset_id, {
    ...rest,
    title: src.title ? `Copy of ${src.title}` : "Copy of (untitled)",
    status: "drafted",
  });
}

export async function deleteCEQ(id: string) {
  const { error } = await supabase.from("ceqs").delete().eq("id", id);
  if (error) throw error;
}

export async function generateCEQDraft(input: {
  teachingAssetId: string;
  ceqType: string;
  difficulty: string;
  draftInstruction: string;
  title?: string;
  includeBlocks: Record<string, boolean>;
  focusParts?: { index: number; label: string; text: string }[];
}): Promise<Partial<CEQ>> {
  const { data, error } = await supabase.functions.invoke("ceq-generate", {
    body: { ...input, mode: "single" },
  });
  if (error) throw error;
  return (data?.ceq ?? {}) as Partial<CEQ>;
}

export type VariantStyle =
  | "same_concept_diff_numbers"
  | "diff_ceq_type"
  | "adjacent_concept"
  | "harder"
  | "easier";

export async function generateCEQVariants(input: {
  teachingAssetId: string;
  count: number;
  styles: VariantStyle[];
  seedCeq: Partial<CEQ>;
  focusParts?: { index: number; label: string; text: string }[];
}): Promise<Partial<CEQ>[]> {
  const { data, error } = await supabase.functions.invoke("ceq-generate", {
    body: { ...input, mode: "variants" },
  });
  if (error) throw error;
  return (data?.ceqs ?? []) as Partial<CEQ>[];
}

export async function transcribeAudio(blob: Blob): Promise<{ text: string }> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < buf.length; i += CHUNK) {
    binary += String.fromCharCode.apply(null, Array.from(buf.subarray(i, i + CHUNK)) as any);
  }
  const audioBase64 = btoa(binary);
  const { data, error } = await supabase.functions.invoke("ceq-transcribe", {
    body: { audioBase64, mimeType: blob.type || "audio/webm" },
  });
  if (error) throw error;
  if ((data as any)?.error) throw new Error((data as any).error);
  return { text: (data as any)?.text ?? "" };
}

export async function generateCEQFromDictation(input: {
  teachingAssetId: string;
  dictation: string;
  splitInto: number;
  focusParts?: { index: number; label: string; text: string }[];
  currentDraft?: Partial<CEQ>;
  includeBlocks?: Record<string, boolean>;
  chapterNotes?: string[];
  teachingBlocks?: { type: string; title?: string | null; body: string }[];
}): Promise<{ ceq?: Partial<CEQ>; ceqs?: Partial<CEQ>[] }> {
  const { data, error } = await supabase.functions.invoke("ceq-generate", {
    body: { ...input, mode: "dictation" },
  });
  if (error) throw error;
  return data as { ceq?: Partial<CEQ>; ceqs?: Partial<CEQ>[] };
}


