"use client";

import { useQuery } from "@tanstack/react-query";
import { customersApi, driversApi, ordersApi, routesApi, vehiclesApi } from "@/lib/api/resources";
import { INDICATORS_REFRESH_MS } from "@/features/analytics/field-hooks";

export function useDashboardData() {
  return useQuery({
    queryKey: ["dashboard"],
    refetchInterval: INDICATORS_REFRESH_MS,
    queryFn: async () => {
      const [orders, routes, drivers, vehicles, customers] = await Promise.all([
        ordersApi.list(),
        routesApi.list(),
        driversApi.list(),
        vehiclesApi.list(),
        customersApi.list(),
      ]);
      return { orders, routes, drivers, vehicles, customers };
    },
  });
}
