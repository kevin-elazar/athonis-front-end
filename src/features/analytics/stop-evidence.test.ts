import { describe, expect, it } from "vitest";
import type { RouteComparisonStop } from "@/types/domain";
import { stopEvidence } from "./stop-evidence";

const parada = (extra: Partial<RouteComparisonStop> = {}): RouteComparisonStop => ({
  orderId: "1",
  title: "Pedido 1",
  clientName: null,
  address: "Rua A, 10",
  status: "delivered",
  plannedSequence: 1,
  actualSequence: 1,
  plannedArrival: null,
  actualArrival: null,
  completedAt: null,
  delayMin: null,
  serviceMin: null,
  occurrenceType: null,
  notes: null,
  lat: null,
  lng: null,
  recordedLat: null,
  recordedLng: null,
  detectedArrival: null,
  detectedDeparture: null,
  arrivalSource: null,
  completionSource: null,
  ...extra,
});

describe("stopEvidence", () => {
  it("tudo à mão e sem rastro: nada a mostrar", () => {
    expect(stopEvidence(parada({ arrivalSource: "manual", completionSource: "manual" }))).toBeNull();
  });

  it("separa o automático do toque e mostra a permanência no endereço", () => {
    const texto = stopEvidence(
      parada({
        arrivalSource: "auto",
        completionSource: "suggested",
        detectedArrival: "2026-12-08T17:30:00.000Z",
        detectedDeparture: "2026-12-08T17:41:00.000Z",
      }),
    );
    expect(texto).toContain("Chegada registrada pelo GPS");
    expect(texto).toContain("Baixa com a hora de saída sugerida pelo app");
    expect(texto).toMatch(/GPS no endereço \d{2}:\d{2}–\d{2}:\d{2}/);
  });

  it("chegada só detectada (o motorista esqueceu o app)", () => {
    expect(stopEvidence(parada({ arrivalSource: "detected" }))).toBe(
      "Chegada detectada pelo GPS (sem toque no app)",
    );
  });
});
