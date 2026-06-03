import { useSyncExternalStore } from "react";
import { SEED_CEQS } from "./mockData";
import { emptyThinking, type CEQ } from "./types";

const KEY = "ceq-store-v1";
const listeners = new Set<() => void>();

function read(): CEQ[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return SEED_CEQS;
}

function write(ceqs: CEQ[]) {
  localStorage.setItem(KEY, JSON.stringify(ceqs));
  listeners.forEach((l) => l());
}

let cache: CEQ[] | null = null;
function getSnapshot(): CEQ[] {
  if (!cache) cache = read();
  return cache;
}
function invalidate() {
  cache = null;
  listeners.forEach((l) => l());
}

export function useCEQs(): CEQ[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getSnapshot,
    () => SEED_CEQS,
  );
}

export function getAllCEQs(): CEQ[] {
  return read();
}

export function saveCEQ(ceq: CEQ) {
  const all = read();
  const idx = all.findIndex((c) => c.id === ceq.id);
  const next = { ...ceq, updated_at: new Date().toISOString() };
  if (idx >= 0) all[idx] = next;
  else all.push(next);
  write(all);
  invalidate();
}

export function deleteCEQ(id: string) {
  write(read().filter((c) => c.id !== id));
  invalidate();
}

export function newCEQ(sourceProblemId: string): CEQ {
  const now = new Date().toISOString();
  return {
    id: `ceq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    source_problem_id: sourceProblemId,
    title: "",
    ceq_type: "short_answer",
    difficulty: "medium",
    status: "drafted",
    student_prompt: "",
    answer: "",
    explanation: "",
    mc_choices: [],
    formula_block: "",
    je_block: "",
    t_account_block: "",
    teaching_script: "",
    common_mistake: "",
    student_explanation: "",
    admin_notes: "",
    thinking: emptyThinking(),
    include_formula: false,
    include_je: false,
    include_t_accounts: false,
    progressive_reveal: false,
    teaching_flow_notes: "",
    created_at: now,
    updated_at: now,
  };
}

export function duplicateCEQ(source: CEQ): CEQ {
  const now = new Date().toISOString();
  return {
    ...source,
    id: `ceq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: source.title ? `${source.title} (copy)` : "(copy)",
    status: "drafted",
    created_at: now,
    updated_at: now,
  };
}
