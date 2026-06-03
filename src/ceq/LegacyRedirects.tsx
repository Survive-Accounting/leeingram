// Legacy UUID → slug redirect handlers for /ceq routes.
import { Navigate, useParams } from "react-router-dom";
import { useCourses, useChapters, useAsset } from "./store";
import { COURSE_SLUG_BY_ID, ceqAssetUrl, ceqChapterUrl } from "./slugs";

export function CeqChapterRedirect() {
  const { courseId, chapterId } = useParams();
  const { data: courses = [], isLoading: cLoading } = useCourses();
  const { data: chapters = [], isLoading: chLoading } = useChapters();
  if (cLoading || chLoading) return null;
  const course = courses.find((c) => c.id === courseId);
  const chapter = chapters.find((c) => c.id === chapterId);
  if (!course || !chapter || !COURSE_SLUG_BY_ID[course.id]) return <Navigate to="/ceq" replace />;
  return <Navigate to={ceqChapterUrl(course, chapter)} replace />;
}

export function CeqCreateRedirect() {
  const { teachingAssetId } = useParams();
  const { data: asset, isLoading: aLoading } = useAsset(teachingAssetId);
  const { data: chapters = [], isLoading: chLoading } = useChapters();
  const { data: courses = [], isLoading: cLoading } = useCourses();
  if (aLoading || chLoading || cLoading) return null;
  if (!asset) return <Navigate to="/ceq" replace />;
  const chapter = chapters.find((c) => c.id === asset.chapter_id);
  const course = chapter ? courses.find((c) => c.id === chapter.course_id) : undefined;
  if (!chapter || !course) return <Navigate to="/ceq" replace />;
  return <Navigate to={ceqAssetUrl(course, chapter, asset)} replace />;
}
