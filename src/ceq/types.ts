export type CourseId = "intro1" | "intro2" | "ia1" | "ia2";

export interface Course {
  id: CourseId;
  name: string;
  shortCode: string;
}

export interface Chapter {
  id: string;
  course_id: CourseId;
  chapter_number: number;
  title: string;
}

export type SourceProblemType = "brief_exercise" | "exercise" | "problem";

export interface SourceProblem {
  id: string;
  chapter_id: string;
  type: SourceProblemType;
  problem_number: string;
  source_text: string;
  core_asset?: boolean;
}

export type CEQType = "concept" | "calculation" | "journal_entry" | "analysis";
export type CEQDifficulty = "easy" | "medium" | "hard";
export type CEQStatus =
  | "no_ceq"
  | "drafted"
  | "approved"
  | "ready_to_tutor"
  | "ready_to_film"
  | "published";

export interface CEQ {
  id: string;
  source_problem_id: string;
  title: string;
  ceq_type: CEQType;
  difficulty: CEQDifficulty;
  status: Exclude<CEQStatus, "no_ceq">;
  student_prompt: string;
  answer: string;
  explanation: string;
  teaching_script: string;
  common_mistake: string;
  student_explanation: string;
  admin_notes: string;
  include_formula: boolean;
  include_je: boolean;
  include_t_accounts: boolean;
  progressive_reveal: boolean;
  created_at: string;
  updated_at: string;
}

export const SOURCE_TYPE_LABEL: Record<SourceProblemType, string> = {
  brief_exercise: "Brief Exercises",
  exercise: "Exercises",
  problem: "Problems",
};

export const STATUS_LABEL: Record<CEQStatus, string> = {
  no_ceq: "No CEQ",
  drafted: "CEQ Drafted",
  approved: "CEQ Approved",
  ready_to_tutor: "Ready to Tutor",
  ready_to_film: "Ready to Film",
  published: "Published",
};
