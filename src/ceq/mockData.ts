import type { Course, Chapter, SourceProblem, CEQ, SourceProblemType } from "./types";

export const COURSES: Course[] = [
  { id: "intro1", name: "Intro Accounting 1", shortCode: "ACCY 201" },
  { id: "intro2", name: "Intro Accounting 2", shortCode: "ACCY 202" },
  { id: "ia1", name: "Intermediate Accounting 1", shortCode: "ACCY 303" },
  { id: "ia2", name: "Intermediate Accounting 2", shortCode: "ACCY 304" },
];

const CHAPTER_TITLES: Record<string, string[]> = {
  intro1: [
    "Accounting in Business",
    "Analyzing & Recording Transactions",
    "Adjusting Accounts",
    "Completing the Accounting Cycle",
    "Accounting for Merchandising",
  ],
  intro2: [
    "Managerial Accounting Concepts",
    "Job Order Costing",
    "Process Costing",
    "Activity-Based Costing",
    "Cost Behavior & CVP",
  ],
  ia1: [
    "Financial Reporting & Standards",
    "The Accounting Information System",
    "Income Statement & Comprehensive Income",
    "Balance Sheet & Cash Flows",
    "Revenue Recognition",
  ],
  ia2: [
    "Current Liabilities & Contingencies",
    "Long-Term Liabilities",
    "Stockholders' Equity",
    "Dilutive Securities & EPS",
    "Investments",
  ],
};

export const CHAPTERS: Chapter[] = Object.entries(CHAPTER_TITLES).flatMap(
  ([courseId, titles]) =>
    titles.map((title, i) => ({
      id: `${courseId}-ch${i + 1}`,
      course_id: courseId as Course["id"],
      chapter_number: i + 1,
      title,
    })),
);

const TYPE_COUNTS: Record<SourceProblemType, number> = {
  brief_exercise: 4,
  exercise: 3,
  problem: 2,
};

const SAMPLE_TEXT: Record<SourceProblemType, string> = {
  brief_exercise:
    "Record the journal entry for the issuance of 1,000 shares of $1 par common stock at $15 per share.",
  exercise:
    "Survive Company A issued $500,000 of 10-year, 6% bonds at 98 on January 1. Interest is paid semiannually. Prepare entries for issuance and the first interest payment.",
  problem:
    "Survive Company A reports the following stockholders' equity transactions during the year. Prepare all required journal entries and the stockholders' equity section of the balance sheet at year end.",
};

export const SOURCE_PROBLEMS: SourceProblem[] = CHAPTERS.flatMap((ch) =>
  (Object.keys(TYPE_COUNTS) as SourceProblemType[]).flatMap((type) => {
    const prefix = type === "brief_exercise" ? "BE" : type === "exercise" ? "E" : "P";
    return Array.from({ length: TYPE_COUNTS[type] }, (_, i) => ({
      id: `${ch.id}-${prefix}${i + 1}`,
      chapter_id: ch.id,
      type,
      problem_number: `${prefix}${ch.chapter_number}-${i + 1}`,
      source_text: SAMPLE_TEXT[type],
      core_asset: i === 0 && type === "problem",
    }));
  }),
);

// Seed a couple CEQs so dashboard isn't empty
import { emptyThinking } from "./types";

export const SEED_CEQS: CEQ[] = [
  {
    id: "ceq-seed-1",
    source_problem_id: SOURCE_PROBLEMS[0].id,
    title: "Recording stock issuance above par",
    ceq_type: "journal_entry",
    difficulty: "easy",
    status: "approved",
    student_prompt: "What journal entry do you record when stock is issued above par?",
    answer: "Dr Cash 15,000 / Cr Common Stock 1,000 / Cr APIC 14,000",
    explanation: "Cash received goes in at the issue price; par value hits Common Stock; the excess lands in Additional Paid-In Capital.",
    mc_choices: [],
    formula_block: "",
    je_block: "",
    t_account_block: "",
    teaching_script: "Walk through par vs. issue price, then show the three-line entry.",
    common_mistake: "Students dump the whole $15 into Common Stock instead of splitting out APIC.",
    student_explanation: "Par is just a legal label. The real cash split goes par → Common Stock, extra → APIC.",
    admin_notes: "",
    thinking: emptyThinking(),
    include_formula: false,
    include_je: true,
    include_t_accounts: false,
    progressive_reveal: true,
    teaching_flow_notes: "",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];
