"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { routesApi } from "@/lib/api/resources";
import { ROUTES_REFRESH_MS } from "@/features/analytics/field-hooks";

const QUERY_KEY = ["routes"] as const;

/**
 * Telas da execução em campo que leem a situação das rotas: acompanhamento ao
 * vivo, indicadores do período e comparação planejado × executado.
 */
const FIELD_KEYS = [["live-routes"], ["field-analytics"], ["route-comparison"]] as const;

export function useRoutes(search?: string) {
  const query = search?.trim().toLowerCase();
  return useQuery({
    queryKey: [...QUERY_KEY, query ?? ""],
    // O motorista inicia, dá baixa e encerra pelo app: a lista acompanha sem F5.
    refetchInterval: ROUTES_REFRESH_MS,
    queryFn: () =>
      routesApi.list(
        query
          ? (route) =>
              route.name.toLowerCase().includes(query) ||
              route.region.toLowerCase().includes(query) ||
              route.driverName.toLowerCase().includes(query)
          : undefined,
      ),
  });
}

/**
 * Rotas não são cadastradas à mão: elas nascem da otimização de um conjunto
 * de pedidos. O retorno traz os pedidos que ficaram de fora, com o motivo,
 * e avisa quando o resultado é simulado (sem a API do Google).
 */
export function useOptimizeRoutes() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderIds, plannedDate }: { orderIds: string[]; plannedDate?: string }) =>
      routesApi.optimize(orderIds, plannedDate),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

/** Checa a elegibilidade dos pedidos antes de gastar chamada de otimização. */
export function useValidateOrdersForRoute() {
  return useMutation({
    mutationFn: (orderIds: string[]) => routesApi.validate(orderIds),
  });
}

export function useDeleteRoute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => routesApi.remove(id),
    onSuccess: () => {
      // Apagar a rota devolve os pedidos para a fila.
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

/**
 * As transições da rota mexem em pedido, motorista e veículo ao mesmo tempo,
 * então invalidamos as quatro listas e as telas de execução em campo: deixar
 * qualquer uma delas velha faz a tela mostrar um motorista disponível que
 * acabou de sair para a rua, ou uma rota encerrada ainda "ao vivo".
 */
function useRouteTransition(mutationFn: (id: string) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      for (const key of [QUERY_KEY, ["orders"], ["drivers"], ["vehicles"], ...FIELD_KEYS]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
}

export function useStartRoute() {
  return useRouteTransition((id) => routesApi.start(id));
}

export function useCompleteRoute() {
  return useRouteTransition((id) => routesApi.complete(id));
}

export function useCancelRoute() {
  return useRouteTransition((id) => routesApi.cancel(id));
}

/** Rota nova a partir das paradas que uma rota cancelada ainda devia. */
export function useDuplicateRoute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: { plannedDate?: string; driverId?: string; vehicleId?: string };
    }) => routesApi.duplicate(id, input),
    onSuccess: () => {
      for (const key of [QUERY_KEY, ["orders"], ...FIELD_KEYS]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
}
