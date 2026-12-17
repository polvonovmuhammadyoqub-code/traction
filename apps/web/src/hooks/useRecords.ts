import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { recordsApi, type ListRecordsParams } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import type { Input, Kind } from '@shared/index';

export function useRecords<K extends Kind>(kind: K, params?: ListRecordsParams) {
  const { isAuthenticated, isDemoMode } = useAuthStore();

  return useQuery({
    queryKey: ['records', kind, params],
    queryFn: () => recordsApi.list(kind, params),
    enabled: isAuthenticated && !isDemoMode,
  });
}

export function useCreateRecord<K extends Kind>(kind: K) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Input<K>) => recordsApi.create(kind, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['records', kind] });
      qc.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useUpdateRecord<K extends Kind>(kind: K) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Input<K> }) =>
      recordsApi.update(kind, id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['records', kind] });
      qc.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useDeleteRecord(kind: Kind) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => recordsApi.remove(kind, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['records', kind] });
      qc.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}
