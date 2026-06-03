import { useMemo } from "react";
import { useChapters, useCourses, useChapterAssets } from "./store";
import { COURSE_ID_BY_SLUG, parseChapterSlug, assetSlug } from "./slugs";
import type { Chapter, Course, TeachingAssetLite } from "./types";

/** Resolve readable URL params (intro2 / ch12 / ex-12-1) to actual records. */
export function useCeqResolve(params: { courseSlug?: string; chapterSlug?: string; assetSlug?: string }) {
  const courseId = params.courseSlug ? COURSE_ID_BY_SLUG[params.courseSlug.toLowerCase()] : undefined;
  const chapterNumber = parseChapterSlug(params.chapterSlug);

  const { data: courses = [], isLoading: cLoading } = useCourses();
  const { data: chapters = [], isLoading: chLoading } = useChapters();

  const course: Course | undefined = useMemo(
    () => (courseId ? courses.find((c) => c.id === courseId) : undefined),
    [courses, courseId],
  );
  const chapter: Chapter | undefined = useMemo(
    () =>
      course && chapterNumber != null
        ? chapters.find((c) => c.course_id === course.id && c.chapter_number === chapterNumber)
        : undefined,
    [chapters, course, chapterNumber],
  );

  const { data: assets = [], isLoading: aLoading } = useChapterAssets(chapter?.id);

  const asset: TeachingAssetLite | undefined = useMemo(() => {
    if (!params.assetSlug) return undefined;
    const want = params.assetSlug.toLowerCase();
    return assets.find((a) => assetSlug(a) === want);
  }, [assets, params.assetSlug]);

  return {
    course,
    chapter,
    asset,
    assets,
    isLoading: cLoading || chLoading || (!!chapter && aLoading),
  };
}
