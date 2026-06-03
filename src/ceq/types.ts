// CEQ domain types — aligned with public.ceqs / teaching_asset_ceq_flags

export type CEQType =
  | "multiple_choice"
  | "short_answer"
  | "matching"
  | "true_false"
  | "journal_entry"
  | "calculation"
  | "t_account"
  | "fill_in_blank";

export type CEQDifficulty = "easy" | "medium" | "hard";

export type CEQStatus =
  | "drafted"
  | "approved"
  | "ready_to_tutor"
  | "ready_to_film"
  | "published";

export interface MCChoice {
  id: string;
  text: string;
  correct: boolean;
}

export interface CEQ {
  id: string;
  teaching_asset_id: string;
  title: string;
  ceq_type: CEQType;
  difficulty: CEQDifficulty;
  status: CEQStatus;
  draft_instruction: string;
  student_prompt: string;
  answer: string;
  explanation: string;
  mc_choices: MCChoice[];
  formula_block: string;
  je_block: string;
  t_account_block: string;
  teaching_script: string;
  common_mistake: string;
  student_explanation: string;
  admin_notes: string;
  include_formula: boolean;
  include_je: boolean;
  include_t_accounts: boolean;
  include_teaching_script: boolean;
  include_common_mistake: boolean;
  include_student_explanation: boolean;
  progressive_reveal: boolean;
  thinking: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  course_name: string;
  code: string;
}

export interface Chapter {
  id: string;
  course_id: string;
  chapter_number: number;
  chapter_name: string;
}

export interface TeachingAssetLite {
  id: string;
  chapter_id: string;
  asset_name: string;
  source_number: string | null;
  source_type: string | null;
  problem_type: string | null;
  problem_title?: string | null;
  survive_problem_text: string;
  survive_solution_text: string;
  journal_entry_block: string | null;
  solution_screenshot_url?: string | null;
  instruction_list?: string[] | null;
  instruction_1?: string | null;
  instruction_2?: string | null;
  instruction_3?: string | null;
  instruction_4?: string | null;
  instruction_5?: string | null;
}

export const CEQ_TYPE_LABEL: Record<CEQType, string> = {
  multiple_choice: "Multiple Choice",
  short_answer: "Short Answer",
  matching: "Matching",
  true_false: "True/False",
  journal_entry: "Journal Entry",
  calculation: "Calculation",
  t_account: "T-Account",
  fill_in_blank: "Fill in the Blank",
};

export const DIFFICULTY_LABEL: Record<CEQDifficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

export const STATUS_LABEL: Record<CEQStatus, string> = {
  drafted: "Drafted",
  approved: "Approved",
  ready_to_tutor: "Ready to Tutor",
  ready_to_film: "Ready to Film",
  published: "Published",
};

// Bucket source_type / problem_type into the three groups Lee uses
export type SourceGroup = "brief_exercise" | "exercise" | "problem";

export const SOURCE_GROUP_LABEL: Record<SourceGroup, string> = {
  brief_exercise: "Brief Exercises / Quick Studies",
  exercise: "Exercises",
  problem: "Problems",
};

export function classifySource(a: { source_type: string | null; source_number: string | null; problem_type: string | null }): SourceGroup {
  const code = (a.source_number ?? "").toUpperCase();
  const st = (a.source_type ?? "").toUpperCase();
  if (st === "BE" || code.startsWith("BE") || code.startsWith("QS")) return "brief_exercise";
  if (st === "P" || code.startsWith("P")) return "problem";
  return "exercise";
}
