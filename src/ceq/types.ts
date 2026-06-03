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
  | "no_ceq"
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

export interface CEQThinking {
  professor_testing: string;
  common_mistakes: string;
  confusing_wording: string;
  simple_explanation: string;
  shortcut_framework: string;
  exam_memory: string;
  teaching_phrase: string;
}

export interface CEQ {
  id: string;
  source_problem_id: string;

  // Metadata
  title: string;
  ceq_type: CEQType;
  difficulty: CEQDifficulty;
  status: Exclude<CEQStatus, "no_ceq">;

  // Core content
  student_prompt: string;
  answer: string;
  explanation: string;
  mc_choices: MCChoice[];

  // Optional teaching blocks
  formula_block: string;
  je_block: string;
  t_account_block: string;
  teaching_script: string;
  common_mistake: string;
  student_explanation: string;
  admin_notes: string;

  // Thinking journal
  thinking: CEQThinking;

  // Whiteboard / tutor placeholders
  include_formula: boolean;
  include_je: boolean;
  include_t_accounts: boolean;
  progressive_reveal: boolean;
  teaching_flow_notes: string;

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

export function emptyThinking(): CEQThinking {
  return {
    professor_testing: "",
    common_mistakes: "",
    confusing_wording: "",
    simple_explanation: "",
    shortcut_framework: "",
    exam_memory: "",
    teaching_phrase: "",
  };
}
