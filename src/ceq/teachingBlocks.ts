import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type BlockType =
  | "journal_entry"
  | "t_account"
  | "formula"
  | "concept"
  | "real_world"
  | "common_mistake";

export interface TeachingBlock {
  id: string;
  chapter_id: string;
  block_type: BlockType;
  title: string | null;
  body: string;
  source_asset_id: string | null;
  source_note_id: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

const KEY = (chapterId?: string) => ["ceq-teaching-blocks", chapterId];

export function useChapterBlocks(chapterId?: string) {
  return useQuery({
    queryKey: KEY(chapterId),
    enabled: !!chapterId,
    queryFn: async (): Promise<TeachingBlock[]> => {
      const { data, error } = await supabase
        .from("ceq_teaching_blocks" as any)
        .select("*")
        .eq("chapter_id", chapterId!)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as TeachingBlock[];
    },
  });
}

export function useCreateBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      chapter_id: string;
      block_type: BlockType;
      title?: string | null;
      body: string;
      source_asset_id?: string | null;
      source_note_id?: string | null;
    }) => {
      const { data, error } = await supabase
        .from("ceq_teaching_blocks" as any)
        .insert(input as any)
        .select("*")
        .single();
      if (error) throw error;
      return data as unknown as TeachingBlock;
    },
    onSuccess: (row) => {
      qc.invalidateQueries({ queryKey: KEY(row.chapter_id) });
    },
  });
}

export function useUpdateBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; chapter_id: string; title?: string | null; body?: string }) => {
      const { id, chapter_id, ...patch } = input;
      const { data, error } = await supabase
        .from("ceq_teaching_blocks" as any)
        .update(patch as any)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as unknown as TeachingBlock;
    },
    onSuccess: (row) => {
      qc.invalidateQueries({ queryKey: KEY(row.chapter_id) });
    },
  });
}

export function useDeleteBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; chapter_id: string }) => {
      const { error } = await supabase
        .from("ceq_teaching_blocks" as any)
        .delete()
        .eq("id", input.id);
      if (error) throw error;
      return input;
    },
    onSuccess: (input) => {
      qc.invalidateQueries({ queryKey: KEY(input.chapter_id) });
    },
  });
}
