import type { TeachingAssetLite } from "./types";

/**
 * Parse the instruction parts for an asset. Returns an array of trimmed strings
 * in the same order they appear to the student.
 *
 * Prefers `instruction_list` (newline-separated) when present, otherwise falls
 * back to `instruction_1..instruction_5` fields.
 */
export function getInstructions(a: TeachingAssetLite): string[] {
  if (a.instruction_list && a.instruction_list.trim()) {
    return a.instruction_list
      .split(/\r?\n/)
      .map((s) => s.replace(/^\s*[-•*]\s*/, "").trim())
      .filter(Boolean);
  }
  return [a.instruction_1, a.instruction_2, a.instruction_3, a.instruction_4, a.instruction_5]
    .map((s) => (s ?? "").trim())
    .filter(Boolean);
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
