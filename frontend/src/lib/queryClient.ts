/**
 * Global TanStack Query client.
 *
 * Default staleTime 30s. Cards that need live data (services, hermes, etc.)
 * override with their own refetchInterval per useQuery call.
 */
import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});
