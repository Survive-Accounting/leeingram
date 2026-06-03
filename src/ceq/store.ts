// Thin React-Query wrappers around src/ceq/api.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "./api";
import type { CEQ } from "./types";

export const ceqKeys = {
  courses: ["ceq", "courses"] as const,
  chapters: ["ceq", "chapters"] as const,
  chapterAssets: (chapterId: string) => ["ceq", "assets", chapterId] as const,
  asset: (id: string) => ["ceq", "asset", id] as const,
  coreFlags: (chapterId?: string) => ["ceq", "coreFlags", chapterId ?? "all"] as const,
  partFocus: (chapterId?: string) => ["ceq", "partFocus", chapterId ?? "all"] as const,
  ceqs: (teachingAssetId?: string) => ["ceq", "ceqs", teachingAssetId ?? "all"] as const,
  allCeqs: ["ceq", "ceqs", "all"] as const,
  ceq: (id: string) => ["ceq", "ceq", id] as const,
};

export function useCourses() {
  return useQuery({ queryKey: ceqKeys.courses, queryFn: api.fetchCourses });
}
export function useChapters() {
  return useQuery({ queryKey: ceqKeys.chapters, queryFn: api.fetchChapters });
}
export function useChapterAssets(chapterId?: string) {
  return useQuery({
    queryKey: ceqKeys.chapterAssets(chapterId ?? ""),
    queryFn: () => api.fetchChapterAssets(chapterId!),
    enabled: !!chapterId,
  });
}
export function useAsset(id?: string) {
  return useQuery({
    queryKey: ceqKeys.asset(id ?? ""),
    queryFn: () => api.fetchAsset(id!),
    enabled: !!id,
  });
}
export function useCoreFlags(chapterId?: string) {
  return useQuery({
    queryKey: ceqKeys.coreFlags(chapterId),
    queryFn: () => api.fetchCoreFlags(chapterId),
  });
}
export function useCEQsForAsset(teachingAssetId?: string) {
  return useQuery({
    queryKey: ceqKeys.ceqs(teachingAssetId),
    queryFn: () => api.fetchCEQs({ teachingAssetId }),
    enabled: !!teachingAssetId,
  });
}
export function useAllCEQs() {
  return useQuery({ queryKey: ceqKeys.allCeqs, queryFn: api.fetchAllCEQs });
}
export function useCEQ(id?: string) {
  return useQuery({
    queryKey: ceqKeys.ceq(id ?? ""),
    queryFn: () => api.fetchCEQ(id!),
    enabled: !!id,
  });
}

export function useToggleCore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ teachingAssetId, isCore }: { teachingAssetId: string; isCore: boolean }) =>
      api.setCoreFlag(teachingAssetId, isCore),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ceq", "coreFlags"] }),
  });
}

export function usePartFocus(chapterId?: string) {
  return useQuery({
    queryKey: ceqKeys.partFocus(chapterId),
    queryFn: () => api.fetchPartFocus(chapterId),
  });
}

export function useTogglePartFocus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      teachingAssetId,
      partIndex,
      partLabel,
      on,
    }: {
      teachingAssetId: string;
      partIndex: number;
      partLabel: string;
      on: boolean;
    }) => api.togglePartFocus(teachingAssetId, partIndex, partLabel, on),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ceq", "partFocus"] }),
  });
}

export function useSaveCEQ() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ceq: Partial<CEQ> & { id: string }) => api.updateCEQ(ceq.id, ceq),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["ceq", "ceqs"] });
      qc.invalidateQueries({ queryKey: ceqKeys.ceq(data.id) });
    },
  });
}

export function useCreateCEQ() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ teachingAssetId, partial }: { teachingAssetId: string; partial?: Partial<CEQ> }) =>
      api.createCEQ(teachingAssetId, partial),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ceq", "ceqs"] }),
  });
}

export function useDuplicateCEQ() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.duplicateCEQ(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ceq", "ceqs"] }),
  });
}

export function useDeleteCEQ() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteCEQ(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ceq", "ceqs"] }),
  });
}
