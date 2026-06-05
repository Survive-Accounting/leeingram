// CEQ Dictation Transcription — Whisper via OpenAI direct.
// Accepts JSON { audioBase64, mimeType } and returns { text }.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const ACCOUNTING_PROMPT =
  "Accounting tutoring dictation. Common terms: debit, credit, accrual, deferral, APIC, par value, contributed capital, retained earnings, LIFO, FIFO, weighted average, accumulated depreciation, contra account, allowance for doubtful accounts, unearned revenue, deferred revenue, notes payable, bonds payable, discount on bonds payable, premium on bonds payable, present value, effective interest, straight-line, units of production, double-declining balance, lessee, lessor, finance lease, operating lease, deferred tax, EPS, weighted average shares, treasury stock, statement of cash flows, operating, investing, financing.";

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) throw new Error("OPENAI_API_KEY not configured");

    const { audioBase64, mimeType } = await req.json();
    if (!audioBase64 || typeof audioBase64 !== "string") {
      return new Response(JSON.stringify({ error: "audioBase64 required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const bytes = base64ToBytes(audioBase64);
    // Whisper limit ~25 MB
    if (bytes.length > 25 * 1024 * 1024) {
      return new Response(
        JSON.stringify({ error: "Recording too large (max ~25 MB). Try shorter takes." }),
        { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const mt = mimeType || "audio/webm";
    const ext = mt.includes("mp4") ? "mp4"
      : mt.includes("mpeg") ? "mp3"
      : mt.includes("wav") ? "wav"
      : mt.includes("ogg") ? "ogg"
      : "webm";

    const form = new FormData();
    form.append("file", new Blob([bytes], { type: mt }), `dictation.${ext}`);
    form.append("model", "whisper-1");
    form.append("language", "en");
    form.append("prompt", ACCOUNTING_PROMPT);

    const resp = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });

    if (!resp.ok) {
      const t = await resp.text();
      console.error("Whisper error", resp.status, t);
      return new Response(
        JSON.stringify({ error: `Whisper ${resp.status}: ${t}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const data = await resp.json();
    return new Response(JSON.stringify({ text: data.text ?? "" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : String(e) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
