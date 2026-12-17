import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { recordsApi } from "@/services/api";
import type { Kind, Item } from "@shared/index";
import { useAuthStore } from "@/stores/authStore";

export function useLive<T>(key: string, load: () => Promise<T>) {
  const { user, isDemoMode } = useAuthStore();
  return useQuery({
    queryKey: ["live", user?.id, key],
    queryFn: load,
    enabled: !!user && !isDemoMode,
    staleTime: 10000,
  });
}

export function useCollection<K extends Kind>(kind: K) {
  return useLive(kind, async () => {
    const rows: Item<K>[] = [];
    for (let page = 1; ; page++) {
      const batch = await recordsApi.list(kind, { page, limit: 100 });
      rows.push(...batch);
      if (batch.length < 100) return rows;
    }
  });
}

export function useWrite() {
  const client = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: (run: () => Promise<unknown>) => {
      if (!navigator.onLine) throw Error("Internetga qayta ulaning");
      return run();
    },
    onSettled: () => client.invalidateQueries({ queryKey: ["live"] }),
    onError: (err) => toast.error(err.message || "Amal bajarilmadi"),
  });
}
