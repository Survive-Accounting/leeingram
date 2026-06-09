import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface StudentLead {
  id: string;
  email: string;
  campus_slug: string | null;
  school_name: string | null;
  course_code: string | null;
  created_at: string;
}

function useStudentLeads() {
  return useQuery({
    queryKey: ["outreach-student-leads"],
    queryFn: async (): Promise<StudentLead[]> => {
      const { data, error } = await supabase
        .from("outreach_student_leads")
        .select("id, email, campus_slug, school_name, course_code, created_at")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as StudentLead[];
    },
  });
}

export default function StudentLeadsPanel() {
  const { data: leads = [], isLoading } = useStudentLeads();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Student Leads <span className="text-sm font-normal text-muted-foreground">({leads.length})</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : leads.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/30 px-6 py-12 text-center text-sm text-muted-foreground">
            No student leads yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Email</th>
                  <th className="py-2 pr-4 font-medium">Campus</th>
                  <th className="py-2 pr-4 font-medium">Course Code</th>
                  <th className="py-2 pr-4 font-medium">Captured</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id} className="border-b border-border/60 last:border-0">
                    <td className="py-2.5 pr-4 font-medium text-foreground">{l.email}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground">
                      {l.school_name ?? l.campus_slug ?? <span className="italic">unknown</span>}
                    </td>
                    <td className="py-2.5 pr-4 text-muted-foreground">
                      {l.course_code ?? <span className="italic">—</span>}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(l.created_at), { addSuffix: true })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
