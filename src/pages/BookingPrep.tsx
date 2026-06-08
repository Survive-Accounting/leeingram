import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, X, Upload, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";

const MAX_FILES = 10;
const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25MB

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Enter a valid email").max(255),
  school: z.string().trim().max(200).optional().or(z.literal("")),
  course: z.string().trim().max(200).optional().or(z.literal("")),
  appointment_at: z.string().optional().or(z.literal("")),
  notes: z.string().trim().max(5000).optional().or(z.literal("")),
});

function sanitizeFilename(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 120);
}

export default function BookingPrep() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [school, setSchool] = useState("");
  const [course, setCourse] = useState("");
  const [appointmentAt, setAppointmentAt] = useState("");
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const arr = Array.from(incoming);
    const tooBig = arr.find((f) => f.size > MAX_FILE_BYTES);
    if (tooBig) {
      toast.error(`"${tooBig.name}" exceeds the 25MB limit.`);
      return;
    }
    const merged = [...files, ...arr].slice(0, MAX_FILES);
    if (files.length + arr.length > MAX_FILES) {
      toast.error(`You can attach up to ${MAX_FILES} files.`);
    }
    setFiles(merged);
  };

  const removeFile = (idx: number) =>
    setFiles((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({
      name,
      email,
      school,
      course,
      appointment_at: appointmentAt,
      notes,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check the form.");
      return;
    }

    setSubmitting(true);
    try {
      const tempId = crypto.randomUUID();
      const now = new Date();
      const yyyy = String(now.getFullYear());
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const filePaths: string[] = [];

      for (const file of files) {
        const safe = sanitizeFilename(file.name);
        const path = `${yyyy}/${mm}/${tempId}/${safe}`;
        const { error: upErr } = await supabase.storage
          .from("session-prep-uploads")
          .upload(path, file, { upsert: false, contentType: file.type || undefined });
        if (upErr) throw upErr;
        filePaths.push(path);
      }

      const { error: insErr } = await supabase
        .from("session_prep_submissions")
        .insert({
          name: parsed.data.name,
          email: parsed.data.email,
          school: parsed.data.school || null,
          course: parsed.data.course || null,
          appointment_at: parsed.data.appointment_at
            ? new Date(parsed.data.appointment_at).toISOString()
            : null,
          notes: parsed.data.notes || null,
          file_paths: filePaths,
        });
      if (insErr) throw insErr;

      setSubmitted(true);
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] py-8 px-4 sm:py-12">
      <Helmet>
        <title>Help Lee Prepare for Your Session | Survive Accounting</title>
        <meta
          name="description"
          content="Send Lee your homework, screenshots, review guides, or topics to cover before your Zoom tutoring session."
        />
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="mx-auto max-w-2xl">
        <header className="mb-6 sm:mb-8 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#14213D] tracking-tight">
            Help Lee Prepare for Your Session
          </h1>
          <p className="mt-3 text-base sm:text-lg text-[#14213D]/70">
            Upload any homework, screenshots, review guides, or topics you'd like to cover during our Zoom session.
          </p>
        </header>

        <div className="bg-white rounded-2xl shadow-sm border border-black/5 p-5 sm:p-8">
          {submitted ? (
            <div className="text-center py-8">
              <CheckCircle2 className="mx-auto h-14 w-14 text-[#CE1126]" />
              <h2 className="mt-4 text-xl font-semibold text-[#14213D]">
                Thanks! I've received your materials
              </h2>
              <p className="mt-2 text-[#14213D]/70">
                I'll review them before our session.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Name *</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email *</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={255} />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <Label htmlFor="school">School</Label>
                  <Input id="school" value={school} onChange={(e) => setSchool(e.target.value)} maxLength={200} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="course">Course</Label>
                  <Input id="course" value={course} onChange={(e) => setCourse(e.target.value)} maxLength={200} placeholder="e.g. ACCY 202" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="appointment">Appointment Date / Time</Label>
                <Input
                  id="appointment"
                  type="datetime-local"
                  value={appointmentAt}
                  onChange={(e) => setAppointmentAt(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Files</Label>
                <label
                  htmlFor="files"
                  className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#14213D]/20 hover:border-[#14213D]/40 transition-colors px-4 py-6 cursor-pointer text-center"
                >
                  <Upload className="h-6 w-6 text-[#14213D]/60" />
                  <span className="text-sm text-[#14213D]/80">
                    Tap to add files <span className="text-[#14213D]/50">(up to {MAX_FILES}, 25MB each)</span>
                  </span>
                  <input
                    id="files"
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
                {files.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {files.map((f, i) => (
                      <li
                        key={`${f.name}-${i}`}
                        className="flex items-center justify-between gap-3 rounded-lg bg-[#F2F2EE] px-3 py-2 text-sm"
                      >
                        <span className="truncate text-[#14213D]">{f.name}</span>
                        <button
                          type="button"
                          onClick={() => removeFile(i)}
                          className="text-[#14213D]/60 hover:text-[#CE1126] shrink-0"
                          aria-label={`Remove ${f.name}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notes">Notes / Topics to Cover</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={7}
                  maxLength={5000}
                  placeholder="Tell me what you'd like to work on. Feel free to list topics, chapter numbers, homework problems, exam dates, or anything else you'd like me to prepare before our session."
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#14213D] hover:bg-[#14213D]/90 text-white h-12 text-base font-semibold"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting…
                  </>
                ) : (
                  "Submit Session Prep"
                )}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
