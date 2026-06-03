import type { TeachingAssetLite } from "./types";

/**
 * Parse the instruction parts for an asset. Returns an array of trimmed strings
 * in the same order they appear to the student.
 *
 * Order of preference:
 *   1. `instruction_list` (newline-separated)
 *   2. `instruction_1..instruction_5` fields
 *   3. Lettered/numbered parts embedded inside `survive_problem_text`
 *      (lines that start with `(a)`, `(b)`, `1.`, `2)`, etc.)
 */
export function getInstructions(a: TeachingAssetLite): string[] {
  if (a.instruction_list && a.instruction_list.trim()) {
    return a.instruction_list
      .split(/\r?\n/)
      .map((s) => s.replace(/^\s*[-•*]\s*/, "").trim())
      .filter(Boolean);
  }
  const fromFields = [a.instruction_1, a.instruction_2, a.instruction_3, a.instruction_4, a.instruction_5]
    .map((s) => (s ?? "").trim())
    .filter(Boolean);
  if (fromFields.length > 0) return fromFields;

  const fromText = extractPartsFromText(a.survive_problem_text ?? "");
  if (fromText.length > 0) return fromText;

  // Fallback: surface at least one starrable instruction so the row isn't blank.
  const title = (a.problem_title ?? "").trim();
  return [title || "Full problem"];
}

/**
 * Returns the problem text with any extracted instruction-part lines removed,
 * so the UI doesn't show the same lettered list twice. Only strips when the
 * parts were actually pulled from `survive_problem_text` (i.e. no
 * `instruction_list` / `instruction_*` fields are present).
 */
export function getProblemTextForDisplay(a: TeachingAssetLite): string {
  const text = a.survive_problem_text ?? "";
  if (!text.trim()) return "";
  const hasExplicit =
    (a.instruction_list && a.instruction_list.trim()) ||
    [a.instruction_1, a.instruction_2, a.instruction_3, a.instruction_4, a.instruction_5]
      .some((s) => (s ?? "").trim());
  if (hasExplicit) return text;
  const startRe = /^\s*(?:\(([a-zA-Z]|\d{1,2})\)|([a-zA-Z]|\d{1,2})[\.\)])\s+\S/;
  const lines = text.split(/\r?\n/);
  // Find first line that starts a part; drop it and everything after.
  const firstPartIdx = lines.findIndex((l) => startRe.test(l));
  if (firstPartIdx === -1) return text;
  return lines.slice(0, firstPartIdx).join("\n").trimEnd();
}

/**
 * Walk through the problem text and split it on lines that start a new lettered
 * or numbered instruction part — e.g. `(a)`, `(b)`, `1.`, `2)`. Subsequent
 * non-starting lines are appended to the current part.
 */
export function extractPartsFromText(text: string): string[] {
  if (!text || !text.trim()) return [];
  const lines = text.split(/\r?\n/);
  const startRe = /^\s*(?:\(([a-zA-Z]|\d{1,2})\)|([a-zA-Z]|\d{1,2})[\.\)])\s+\S/;
  const parts: string[] = [];
  let current: string | null = null;
  for (const raw of lines) {
    if (startRe.test(raw)) {
      if (current !== null) parts.push(current.trim());
      current = raw.trim();
    } else if (current !== null) {
      // Continuation line for the in-progress part
      if (raw.trim()) current += " " + raw.trim();
    }
  }
  if (current !== null) parts.push(current.trim());
  // Need at least 2 parts to be considered a multi-part instruction set
  return parts.length >= 2 ? parts : [];
}


/**
 * Try to pull a short label (e.g. "(a)", "1.") from the start of an instruction.
 * Falls back to a numeric label like "(1)".
 */
export function partLabel(instruction: string, index: number): string {
  const trimmed = instruction.trim();
  const m =
    trimmed.match(/^\(([a-zA-Z0-9]{1,3})\)/) ||
    trimmed.match(/^([a-zA-Z0-9]{1,3})[\.\)]/);
  if (m) return `(${m[1].toLowerCase()})`;
  return `(${index + 1})`;
}
