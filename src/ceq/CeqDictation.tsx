import { useEffect, useRef, useState } from "react";
import { Mic, Square, Loader2, Trash2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { transcribeAudio } from "@/ceq/api";

const MAX_SECONDS = 5 * 60; // 5 min

type Mode = "focused" | "brainstorm";

interface Props {
  disabled?: boolean;
  onUseDictation: (args: { transcript: string; mode: Mode; splitInto: number }) => void | Promise<void>;
  busy?: boolean;
}

export function CeqDictation({ disabled, onUseDictation, busy }: Props) {
  const [mode, setMode] = useState<Mode>("focused");
  const [splitInto, setSplitInto] = useState<number>(3);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [seconds, setSeconds] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => () => stopTimer(), []);

  const stopTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const cleanupStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";
      const mr = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        cleanupStream();
        stopTimer();
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
        chunksRef.current = [];
        if (blob.size === 0) {
          toast.error("No audio captured");
          return;
        }
        setTranscribing(true);
        try {
          const { text } = await transcribeAudio(blob);
          setTranscript((prev) => (prev ? `${prev}\n\n${text}` : text));
          if (!text) toast.warning("Empty transcript — try again");
        } catch (e: any) {
          toast.error(e?.message ?? "Transcription failed");
        } finally {
          setTranscribing(false);
        }
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
      setSeconds(0);
      timerRef.current = window.setInterval(() => {
        setSeconds((s) => {
          const next = s + 1;
          if (next >= MAX_SECONDS) {
            stopRecording();
          } else if (next === MAX_SECONDS - 30) {
            toast.message("30 seconds left in this recording");
          }
          return next;
        });
      }, 1000);
    } catch (e: any) {
      cleanupStream();
      toast.error(
        e?.name === "NotAllowedError"
          ? "Microphone access denied. Enable it in your browser settings."
          : (e?.message ?? "Could not start recording"),
      );
    }
  };

  const stopRecording = () => {
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== "inactive") mr.stop();
    setRecording(false);
  };

  const mmss = (n: number) => {
    const m = Math.floor(n / 60);
    const s = n % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const handleUse = () => {
    if (!transcript.trim()) {
      toast.error("Record or type a dictation first.");
      return;
    }
    onUseDictation({ transcript: transcript.trim(), mode, splitInto });
  };

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-center gap-2">
        <Mic className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold">Talk it out</h3>
      </div>
      <p className="text-xs text-muted-foreground">
        Pick a mode, hit the mic, and talk through the CEQ you want — what's tricky, why it matters,
        the trap. Whisper transcribes it and AI turns it into a polished draft.
      </p>

      <div className="rounded border border-border bg-muted/30 p-2">
        <Label className="text-xs">Mode</Label>
        <div className="mt-1 flex flex-wrap gap-3 text-xs">
          <label className="flex items-center gap-1.5">
            <input type="radio" checked={mode === "focused"} onChange={() => setMode("focused")} />
            <span><strong>Focused</strong> — one CEQ (merges into current draft)</span>
          </label>
          <label className="flex items-center gap-1.5">
            <input type="radio" checked={mode === "brainstorm"} onChange={() => setMode("brainstorm")} />
            <span><strong>Brainstorm</strong> — split into N new CEQ drafts</span>
          </label>
        </div>
        {mode === "brainstorm" && (
          <div className="mt-2 flex items-center gap-2">
            <Label className="text-xs">Split into</Label>
            <Select value={String(splitInto)} onValueChange={(v) => setSplitInto(parseInt(v, 10))}>
              <SelectTrigger className="h-7 w-20"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[2, 3, 4, 5].map((n) => (
                  <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-[11px] text-muted-foreground">new drafts</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        {!recording ? (
          <Button
            type="button"
            onClick={startRecording}
            disabled={disabled || transcribing || busy}
            variant="outline"
            size="sm"
          >
            <Mic className="h-4 w-4" /> Start recording
          </Button>
        ) : (
          <Button type="button" onClick={stopRecording} variant="destructive" size="sm">
            <Square className="h-4 w-4" /> Stop ({mmss(seconds)})
          </Button>
        )}
        {recording && (
          <span className="inline-flex items-center gap-1 text-xs text-destructive">
            <span className="h-2 w-2 animate-pulse rounded-full bg-destructive" />
            Recording…
          </span>
        )}
        {transcribing && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Transcribing…
          </span>
        )}
        {transcript && !recording && !transcribing && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setTranscript("")}
            className="ml-auto text-muted-foreground"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </Button>
        )}
      </div>

      <div>
        <Label className="text-xs">Transcript <span className="text-muted-foreground">(editable)</span></Label>
        <Textarea
          rows={5}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Your dictation will appear here. You can edit it before sending to AI."
          className="text-sm"
        />
      </div>

      <Button
        type="button"
        onClick={handleUse}
        disabled={!transcript.trim() || busy || recording || transcribing}
        className="w-full"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {busy
          ? "Working…"
          : mode === "focused"
            ? "Fill this CEQ from my dictation"
            : `Split into ${splitInto} CEQ drafts`}
      </Button>
    </Card>
  );
}
