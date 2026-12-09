import type { RouteComparisonStop } from "@/types/domain";
import { formatClock } from "./format";

/**
 * O que não foi toque do entregador, numa linha: chegada registrada pelo
 * GPS, chegada só detectada, baixa com a hora sugerida e a permanência no
 * endereço segundo o rastro. Vazio quando tudo foi registrado à mão e não há
 * rastro. Serve de prova para a empresa e para o motorista: o horário
 * automático não se confunde com um toque.
 */
export function stopEvidence(stop: RouteComparisonStop): string | null {
  const partes: string[] = [];

  if (stop.arrivalSource === "auto") partes.push("Chegada registrada pelo GPS");
  if (stop.arrivalSource === "detected") partes.push("Chegada detectada pelo GPS (sem toque no app)");
  if (stop.completionSource === "suggested") partes.push("Baixa com a hora de saída sugerida pelo app");

  if (stop.detectedArrival) {
    partes.push(
      stop.detectedDeparture && stop.detectedDeparture !== stop.detectedArrival
        ? `GPS no endereço ${formatClock(stop.detectedArrival)}–${formatClock(stop.detectedDeparture)}`
        : `GPS no endereço desde ${formatClock(stop.detectedArrival)}`,
    );
  }

  return partes.length ? partes.join(" · ") : null;
}
