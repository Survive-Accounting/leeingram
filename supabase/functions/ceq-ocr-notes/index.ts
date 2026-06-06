// OCR extraction for tutoring note PDFs uploaded to the ceq-tutoring-notes bucket.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { noteId } = await req.json();
    if (!noteId) {
      return new Response(JSON.stringify({ error: "noteId required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: note, error: noteErr } = await supabase
      .from("ceq_tutoring_notes")
      .select("id, storage_path")
      .eq("id", noteId)
      .single();
    if (noteErr || !note) throw new Error("Note not found");

    await supabase
      .from("ceq_tutoring_notes")
      .update({ ocr_status: "running", ocr_error: null })
      .eq("id", noteId);

    const { data: file, error: dlErr } = await supabase.storage
      .from("ceq-tutoring-notes")
      .download(note.storage_path);
    if (dlErr || !file) throw new Error(`Download failed: ${dlErr?.message || "no data"}`);

    const { extractText } = await import("https://esm.sh/unpdf@0.12.1");
    const buffer = new Uint8Array(await file.arrayBuffer());
    const { text, totalPages } = await extractText(buffer, { mergePages: true });
    const ocrText = Array.isArray(text) ? text.join("\n\n") : String(text || "");

    await supabase
      .from("ceq_tutoring_notes")
      .update({
        ocr_text: ocrText,
        page_count: totalPages ?? null,
        ocr_status: "ready",
      })
      .eq("id", noteId);

    return new Response(
      JSON.stringify({ success: true, pageCount: totalPages, chars: ocrText.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("ceq-ocr-notes error", e);
    try {
      const { noteId } = await req.clone().json().catch(() => ({ noteId: null }));
      if (noteId) {
        const supabase = createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
        );
        await supabase
          .from("ceq_tutoring_notes")
          .update({ ocr_status: "error", ocr_error: e instanceof Error ? e.message : String(e) })
          .eq("id", noteId);
      }
    } catch {}
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : String(e) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
