// CEQ slug helpers — readable, SEO-friendly URLs.
// Course UUIDs are stable; only 4 courses ever, so we hard-code the mapping.

import type { Chapter, Course, TeachingAssetLite } from "./types";

export const COURSE_SLUG_BY_ID: Record<string, string> = {
  "11111111-1111-1111-1111-111111111111": "intro1",
  "22222222-2222-2222-2222-222222222222": "intro2",
  "33333333-3333-3333-3333-333333333333": "ia1",
  "44444444-4444-4444-4444-444444444444": "ia2",
};

export const COURSE_ID_BY_SLUG: Record<string, string> = Object.fromEntries(
  Object.entries(COURSE_SLUG_BY_ID).map(([id, slug]) => [slug, id]),
);

export const COURSE_LABEL_BY_SLUG: Record<string, string> = {
  intro1: "Intro 1",
  intro2: "Intro 2",
  ia1: "IA1",
  ia2: "IA2",
};

export function courseSlug(course: Pick<Course, "id">): string {
  return COURSE_SLUG_BY_ID[course.id] ?? course.id;
}

export function chapterSlug(chapter: Pick<Chapter, "chapter_number">): string {
  return `ch${chapter.chapter_number}`;
}

export function parseChapterSlug(slug: string | undefined): number | null {
  if (!slug) return null;
  const m = slug.match(/^ch(\d+)$/i);
  return m ? parseInt(m[1], 10) : null;
}

/** "Ex 12-10A" -> "ex-12-10a" */
export function assetSlug(a: Pick<TeachingAssetLite, "source_number" | "asset_name">): string {
  const raw = (a.source_number || a.asset_name || "").trim();
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Build the chapter URL (admin or student view). */
export function ceqChapterUrl(course: Pick<Course, "id">, chapter: Pick<Chapter, "chapter_number">) {
  return `/ceq/${courseSlug(course)}/${chapterSlug(chapter)}`;
}

/** Build the per-asset creator URL. */
export function ceqAssetUrl(
  course: Pick<Course, "id">,
  chapter: Pick<Chapter, "chapter_number">,
  asset: Pick<TeachingAssetLite, "source_number" | "asset_name">,
) {
  return `${ceqChapterUrl(course, chapter)}/p/${assetSlug(asset)}`;
}

/** Natural sort key for source numbers like "Ex 12-10A" so 12-2 < 12-10. */
export function sourceNumberSortKey(s: string | null | undefined): [string, number, number, string] {
  const raw = (s ?? "").trim();
  // Split prefix letters from the chapter-problem-suffix portion.
  // Examples: "Ex 12-10A" -> prefix "EX", 12, 10, "A"
  //           "QS 12-1"   -> "QS", 12, 1, ""
  //           "P 13-5"    -> "P", 13, 5, ""
  const m = raw.match(/^([A-Za-z]+)\s*(\d+)\s*-\s*(\d+)\s*([A-Za-z]*)/);
  if (!m) return [raw.toUpperCase(), 0, 0, ""];
  return [m[1].toUpperCase(), parseInt(m[2], 10), parseInt(m[3], 10), m[4].toUpperCase()];
}

export function compareSourceNumber(a: string | null | undefined, b: string | null | undefined): number {
  const ka = sourceNumberSortKey(a);
  const kb = sourceNumberSortKey(b);
  if (ka[0] !== kb[0]) return ka[0] < kb[0] ? -1 : 1;
  if (ka[1] !== kb[1]) return ka[1] - kb[1];
  if (ka[2] !== kb[2]) return ka[2] - kb[2];
  if (ka[3] !== kb[3]) return ka[3] < kb[3] ? -1 : 1;
  return 0;
}
