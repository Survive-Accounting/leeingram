## Goal
Add a dictation tool to the CEQ Create screen so you can ramble through ideas and have AI turn them into draft CEQ(s). Two modes: focused (one CEQ) and brainstorm (multiple CEQs from one ramble).

## Recommended workflow
- **Focused mode (default):** Pick core asset → open Create → optionally type a starter prompt → hit mic → talk through one CEQ (what's tricky, why it matters, common trap, the test angle) → Stop → AI merges into the current draft using the existing **fill-blanks-only** merge so your typed notes survive.
- **Brainstorm mode:** Same mic, but on Stop the AI splits the ramble into multiple CEQ seeds and creates them as new `drafted` rows in the switcher. You review/approve/delete.

One-CEQ-at-a-time gives higher quality. Brainstorm is the speed valve.

## 1. Dictation UI — small, lives inside the CEQ form

In `src/pages/ceq/CeqCreate.tsx`, add a new card directly above the "Generate with AI" button:

- Header: **"Talk it out"**
- Mode toggle (radio): **Focused (one CEQ)** / **Brainstorm (split into N CEQs)**
- Mic button with three visual states: idle, recording (red pulse, timer), transcribing (spinner)
- Live transcript area that fills as Whisper returns — editable so you can fix typos before sending to AI
- "Use this dictation" button (label changes by mode):
  - Focused → **"Fill this CEQ from my dictation"**
  - Brainstorm → **"Split into N CEQ drafts"** (with same 1/3/5 count selector as variants)

Recording uses `MediaRecorder` with `audio/webm;codecs=opus` (broad browser support). Stop emits a Blob, posted to a new edge function.

## 2. New edge function: `ceq-transcribe`

`supabase/functions/ceq-transcribe/index.ts`
- Accepts `multipart/form-data` with one `audio` file
- Posts to `https://api.openai.com/v1/audio/transcriptions` with `model: "whisper-1"`, language `en`, and a `prompt` priming it for accounting jargon ("debit, credit, accrual, APIC, LIFO, FIFO, accumulated depreciation, contra account…")
- Returns `{ text }`
- Uses existing `OPENAI_API_KEY`. No new secrets.
- CORS + size guard (~25 MB Whisper limit; reject larger with a clear message)

## 3. Extend `ceq-generate` with a `dictation` mode

Already has `single` and `variants` modes. Add `dictation`:
- Body: `{ mode: "dictation", teachingAssetId, dictation, splitInto, focusParts?, currentDraft? }`
- `splitInto = 1` → returns `{ ceq: {...} }` shaped like the single mode response. Prompt: "Use Lee's dictation as the primary source of intent. Build ONE CEQ that captures the test angle he described. Preserve any fields already filled in `currentDraft`."
- `splitInto > 1` → returns `{ ceqs: [...] }` shaped like variants. Prompt: "Lee dictated several CEQ ideas in one ramble. Split into exactly N distinct CEQs."
- Source problem + focus parts included as today.

## 4. Frontend wiring

- New `src/ceq/api.ts` helpers:
  - `transcribeAudio(blob: Blob): Promise<{ text: string }>` → invokes `ceq-transcribe`
  - `generateCEQFromDictation({ teachingAssetId, dictation, splitInto, focusParts, currentDraft })` → invokes `ceq-generate` with `mode: "dictation"`
- In `CeqCreate.tsx`:
  - On Stop → upload blob → fill transcript textarea
  - On "Fill this CEQ" (Focused) → call dictation API with `splitInto: 1` → run through the existing `mergeAi(draft, result, mergeMode)` so fill-blanks-only still protects typed notes
  - On "Split into N CEQ drafts" (Brainstorm) → call dictation API with `splitInto: N` → loop `createCEQ` for each, refresh switcher, toast count

## 5. Small UX polish
- Show recording time mm:ss while live
- Auto-stop at 5 minutes (warn at 4:30) — keeps transcript quality high and avoids huge uploads
- Mic-permission denied → friendly toast pointing at browser settings
- Transcript persists in component state until the next recording, so you can edit before sending
- "Clear transcript" link

## Files touched
- `src/pages/ceq/CeqCreate.tsx` — Talk-it-out card, recording state, calls
- `src/ceq/api.ts` — `transcribeAudio`, `generateCEQFromDictation`
- `supabase/functions/ceq-transcribe/index.ts` — new
- `supabase/functions/ceq-generate/index.ts` — add `dictation` branch

## Out of scope
- No realtime streaming transcription (cost + complexity for little gain at this length)
- No new secrets, no ElevenLabs
- No saved audio files — transcripts only
- No new DB tables

## Result
- Pick QS 12-1 → mic → "Okay this one's about classifying current vs noncurrent — students miss it because they assume any A/R is current, but a long-term note receivable is noncurrent. I want a short answer where they have to sort five items…" → Stop → click Fill → draft populated, your typed notes preserved → Save → optionally spin off variants.
- Or in Brainstorm mode: ramble four ideas in one breath → "Split into 4 drafts" → review chips.
