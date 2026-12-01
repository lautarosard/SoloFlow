import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { repos, type ComposeInput, type ReportFilters } from '../data';
import type { CreateReportInput, UpdateReportInput } from '../types/report';
import { queryKeys } from './query-keys';

export function useReports(filters: ReportFilters = {}) {
  return useQuery({ queryKey: queryKeys.reports.list(filters), queryFn: () => repos.reports.list(filters) });
}

export function useReport(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.reports.detail(id ?? ''),
    queryFn: () => repos.reports.get(id!),
    enabled: Boolean(id),
  });
}

export function useCreateReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateReportInput) => repos.reports.create(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
      // Report creation marks milestones as 'completed' — refetch them too.
      void qc.invalidateQueries({ queryKey: queryKeys.milestones.all });
      // Grouped logs may have their consolidated_hours recalculated.
      void qc.invalidateQueries({ queryKey: queryKeys.draftLogs.all });
    },
  });
}

export function useUpdateReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateReportInput }) => repos.reports.update(id, input),
    onSuccess: (updated) => {
      // Update the detail cache immediately for snappy UX (e.g. public-link toggle).
      qc.setQueryData(queryKeys.reports.detail(updated.id), updated);
      void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
  });
}

export function useDeleteReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repos.reports.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
      // Linked milestones revert to in_review when report is deleted.
      void qc.invalidateQueries({ queryKey: queryKeys.milestones.all });
    },
  });
}

export function useEnablePublicLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, days }: { id: string; days: number }) => repos.reports.enablePublicLink(id, days),
    onSuccess: (updated) => {
      // Update detail cache immediately so the public link appears without a full refetch.
      qc.setQueryData(queryKeys.reports.detail(updated.id), updated);
      void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
  });
}

export function useCompose() {
  return useMutation({ mutationFn: (input: ComposeInput) => repos.composer.generate(input) });
}
