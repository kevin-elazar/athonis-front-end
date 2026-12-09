"use client";

import { useQuery } from "@tanstack/react-query";
import { fieldAnalyticsApi } from "@/lib/api/resources";
import { formatDateString } from "@/lib/utils/date";

/** Período de `days` dias terminando hoje, no formato que `/analytics/*` espera. */
export function rangeForDays(days: number): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - (days - 1));
  return { from: formatDateString(from), to: formatDateString(to) };
}

/**
 * Tudo o que o painel de execução em campo mostra, numa consulta só: as
 * cinco chamadas dependem do mesmo período e não faz sentido a tela exibir
 * metade delas.
 */
export function useFieldAnalytics(days: number) {
  return useQuery({
    queryKey: ["field-analytics", days],
    refetchInterval: INDICATORS_REFRESH_MS,
    queryFn: async () => {
      const range = rangeForDays(days);
      const [overview, drivers, regions, occurrences, routes] = await Promise.all([
        fieldAnalyticsApi.overview(range),
        fieldAnalyticsApi.drivers(range),
        fieldAnalyticsApi.regions(range),
        fieldAnalyticsApi.occurrences(range),
        fieldAnalyticsApi.routes(range),
      ]);
      return { overview, drivers, regions, occurrences, routes };
    },
  });
}

/**
 * Intervalo de atualização das telas que acompanham rota em andamento. O
 * aplicativo envia o rastro a cada ~20 s; buscar mais rápido que isso só gasta.
 */
export const LIVE_REFRESH_MS = 10_000;

/** Lista de rotas: muda quando o motorista inicia, dá baixa ou encerra. */
export const ROUTES_REFRESH_MS = 15_000;

/**
 * Indicadores (dashboard e execução em campo): cinco chamadas por vez, então
 * com folga. A API limita 100 chamadas por minuto por endereço, e todas as
 * chamadas do painel saem do mesmo servidor Next.
 */
export const INDICATORS_REFRESH_MS = 30_000;

/**
 * Enquanto a rota está em andamento, o trajeto e as baixas mudam com a tela
 * aberta: busca de novo sozinho. Rota planejada também, para virar "em
 * andamento" quando o motorista sai. Rota encerrada não muda, e não precisa.
 */
export function useRouteComparison(routeId: string | null, refetchMs: number = LIVE_REFRESH_MS) {
  return useQuery({
    queryKey: ["route-comparison", routeId],
    queryFn: () => fieldAnalyticsApi.comparison(routeId as string),
    enabled: !!routeId,
    refetchInterval: (query) =>
      query.state.data?.route.status === "completed" ? false : refetchMs,
  });
}

export function useLiveRoutes() {
  return useQuery({
    queryKey: ["live-routes"],
    queryFn: () => fieldAnalyticsApi.live(),
    refetchInterval: LIVE_REFRESH_MS,
  });
}
