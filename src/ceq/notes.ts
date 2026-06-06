import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface TutoringNote {
  id: string;
  chapter_id: string;
  file_name: string;
  storage_path: string;
  page_count: number | null;
  ocr_text: string | null;
  ocr_status: "pending" | "running" | "ready" | "error";
  ocr_error: string | null;
  created_at: string;
  updated_at: string;
}

export function useChapterNotes(chapterId?: string) {
  return useQuery({
    queryKey: ["ceq-tutoring-notes", chapterId],
    enabled: !!chapterId,
    queryFn: async (): Promise<TutoringNote[]> => {
      const { data, error } = await supabase
        .from("ceq_tutoring_notes")
        .select("*")
        .eq("chapter_id", chapterId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as TutoringNote[];
    },
    refetchInterval: (query) => {
      const rows = (query.state.data ?? []) as TutoringNote[];
      const anyRunning = rows.some((r) => r.ocr_status === "pending" || r.ocr_status === "running");
      return anyRunning ? 2500 : false;
    },
  });
}

export function useUploadNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ chapterId, file }: { chapterId: string; file: File }) => {
      const ext = file.name.split(".").pop() || "pdf";
      const path = `${chapterId}/${crypto.randomUUID()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("ceq-tutoring-notes")
        .upload(path, file, { contentType: file.type || "application/pdf", upsert: false });
      if (upErr) throw upErr;

      const { data: row, error: insErr } = await supabase
        .from("ceq_tutoring_notes")
        .insert({
          chapter_id: chapterId,
          file_name: file.name,
          storage_path: path,
          ocr_status: "pending",
        })
        .select("*")
        .single();
      if (insErr) throw insErr;

      // Fire-and-forget OCR
      supabase.functions.invoke("ceq-ocr-notes", { body: { noteId: row.id } }).catch((e) => {
        console.error("OCR invoke failed", e);
      });

      return row as TutoringNote;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["ceq-tutoring-notes", vars.chapterId] });
    },
  });
}

export function useDeleteNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (note: TutoringNote) => {
      await supabase.storage.from("ceq-tutoring-notes").remove([note.storage_path]).catch(() => {});
      const { error } = await supabase.from("ceq_tutoring_notes").delete().eq("id", note.id);
      if (error) throw error;
      return note;
    },
    onSuccess: (n) => {
      qc.invalidateQueries({ queryKey: ["ceq-tutoring-notes", n.chapter_id] });
    },
  });
}

export async function getSignedNoteUrl(storagePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from("ceq-tutoring-notes")
    .createSignedUrl(storagePath, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
}
