import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Loader2, Check } from "lucide-react";
import { toast } from "sonner";

interface School {
  id: string;
  school_name: string;
  slug: string;
  course_codes: string[];
  mascot: string | null;
  school_colors: string[];
}

export default function OutreachSchoolLanding() {
  const { slug } = useParams<{ slug: string }>();
  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", course: "", need_help_with: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      const { data, error } = await (supabase as any)
        .from("campuses")
        .select("id, name, slug, course_codes_json, mascot, color_primary, color_secondary, color_tertiary")
        .eq("slug", slug)
        .maybeSingle();
      if (!error && data) {
        const raw = data.course_codes_json;
        const order = ["intro-accounting-1", "intro-accounting-2", "intermediate-accounting-1", "intermediate-accounting-2"];
        let codes: string[] = [];
        if (Array.isArray(raw)) {
          codes = raw.map((x: any) => (typeof x === "string" ? x : x?.local_course_code ?? x?.code ?? "")).filter(Boolean);
        } else if (raw && typeof raw === "object") {
          const seen = new Set<string>();
          for (const k of order) {
            const v = raw[k]?.local_course_code;
            if (v) { codes.push(v); seen.add(k); }
          }
          for (const [k, v] of Object.entries(raw)) {
            if (seen.has(k)) continue;
            const code = (v as any)?.local_course_code;
            if (code) codes.push(code);
          }
        }
        const colors = [data.color_primary, data.color_secondary, data.color_tertiary].filter(Boolean) as string[];
        setSchool({
          id: data.id,
          school_name: data.name ?? "",
          slug: data.slug ?? "",
          course_codes: codes,
          mascot: data.mascot ?? null,
          school_colors: colors,
        });
      }
      setLoading(false);
    })();
  }, [slug]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!school) return;
    if (!form.name.trim() || !form.email.trim()) {
      toast.error("Name and email required");
      return;
    }
    setSubmitting(true);
    const { error } = await (supabase as any).from("outreach_waitlist_signups").insert({
      school_id: school.id,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      course: form.course.trim() || null,
      need_help_with: form.need_help_with.trim() || null,
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSubmitted(true);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  if (!school) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        School not found.
      </div>
    );
  }

  const colorsMode = new URLSearchParams(window.location.search).get("colors");
  const primary = colorsMode === "default" ? "#14213D" : (school.school_colors[0] || "#14213D");

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border" style={{ background: primary }}>
        <div className="mx-auto max-w-3xl px-6 py-10 text-white">
          <div className="text-xs uppercase tracking-widest opacity-70">Survive Accounting</div>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            Accounting Help for {school.school_name}
          </h1>
          <p className="mt-3 text-base text-white/85 sm:text-lg">
            Get virtual tutoring and exam-prep support for Introductory and Intermediate Accounting.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-10">
        {school.course_codes.length > 0 && (
          <section className="mb-10">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Helping students in courses like:
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {school.course_codes.map((c) => (
                <span
                  key={c}
                  className="rounded-full border border-border bg-card px-3 py-1 text-sm font-medium"
                >
                  {c}
                </span>
              ))}
            </div>
          </section>
        )}

        <Card className="p-6">
          <h2 className="text-xl font-bold">Join the waitlist</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tell us a bit about what you're working on and we'll get back to you.
          </p>

          {submitted ? (
            <div className="mt-6 flex items-center gap-2 rounded-md bg-emerald-500/10 px-4 py-3 text-emerald-700">
              <Check className="h-4 w-4" />
              You're on the waitlist. Lee will reach out soon.
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="course">Course</Label>
                <Input
                  id="course"
                  placeholder={school.course_codes[0] ?? "e.g. ACCY 201"}
                  value={form.course}
                  onChange={(e) => setForm({ ...form, course: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="need">What do you need help with?</Label>
                <Textarea
                  id="need"
                  rows={4}
                  value={form.need_help_with}
                  onChange={(e) => setForm({ ...form, need_help_with: e.target.value })}
                />
              </div>
              <Button
                type="submit"
                disabled={submitting}
                style={{ background: "#CE1126" }}
                className="text-white hover:opacity-90"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Join Waitlist"}
              </Button>
            </form>
          )}
        </Card>
      </main>
    </div>
  );
}
