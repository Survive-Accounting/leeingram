import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const RED = "#CE1126";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CommonExamQuestionsWaitlistModal({ open, onOpenChange }: Props) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Please enter a valid email");
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await (supabase as any)
        .from("exam_questions_waitlist")
        .insert({ email: trimmed, source: "landing_common_exam_questions" });
      if (error) throw error;

      // Notify Lee — non-blocking
      supabase.functions.invoke("send-contact-notification", {
        body: {
          name: "Waitlist Signup",
          email: trimmed,
          subject: "Common Exam Questions waitlist (20% off)",
          message: `New signup for Common Exam Questions waitlist (TikTok-style exam tutorials).\n\nEmail: ${trimmed}`,
        },
      }).catch(() => {});

      setDone(true);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    // Reset after close animation
    setTimeout(() => {
      setEmail("");
      setDone(false);
    }, 250);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {done ? (
          <>
            <DialogHeader>
              <DialogTitle style={{ fontFamily: "'DM Serif Display', serif" }}>
                You're on the list 🎉
              </DialogTitle>
              <DialogDescription>
                We'll email you when Common Exam Questions launches — with your 20% off code locked in.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end pt-2">
              <Button onClick={handleClose}>Close</Button>
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle style={{ fontFamily: "'DM Serif Display', serif" }}>
                Join the waitlist — get 20% off
              </DialogTitle>
              <DialogDescription>
                Common Exam Questions: short, TikTok-style video tutorials showing exactly what
                you'll see on exams. Join the waitlist and we'll email you a 20% off code at launch.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3 pt-2">
              <Input
                type="email"
                placeholder="your.email@school.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
                maxLength={255}
              />
              <Button
                type="submit"
                disabled={submitting}
                style={{ background: RED, color: "white" }}
              >
                {submitting ? "Joining…" : "Join Waitlist for 20% off"}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
