import {
  selectKpiEligibleSamples,
  validateSignalBatch,
  type PlantSignalSample,
  type TagDefinition,
  type ValidationResult,
} from "./data-contract";

export type ConnectorKind = "PLC" | "DCS" | "SCADA" | "Historian" | "LIMS" | "ERP" | "CMMS" | "simulation";
export type ConnectorHealthState = "healthy" | "degraded" | "offline" | "not_configured";

export type ConnectorHealth = {
  connectorId: string;
  displayName: string;
  kind: ConnectorKind;
  state: ConnectorHealthState;
  checkedAt: string;
  lastSuccessfulReadAt?: string;
  latencyMs?: number;
  message: string;
};

export type ConnectorReadResult = {
  samples: PlantSignalSample[];
  sourceTimestamp: string;
};

export interface PlantDataConnector {
  readonly id: string;
  readonly displayName: string;
  readonly kind: ConnectorKind;
  readBatch(): Promise<ConnectorReadResult>;
}

export type IngestionCycleReport = {
  connector: ConnectorHealth;
  validation: ValidationResult;
  kpiEligibleSamples: PlantSignalSample[];
  startedAt: string;
  completedAt: string;
  durationMs: number;
};

/** Health is based on successful read recency and current-cycle validation outcomes. */
export function assessConnectorHealth(input: {
  connectorId: string;
  displayName: string;
  kind: ConnectorKind;
  checkedAt: Date;
  lastSuccessfulReadAt?: Date;
  latencyMs?: number;
  validation?: ValidationResult;
  error?: string;
  staleAfterSeconds?: number;
}): ConnectorHealth {
  const checkedAt = input.checkedAt;
  if (input.error) {
    return {
      connectorId: input.connectorId,
      displayName: input.displayName,
      kind: input.kind,
      state: "offline",
      checkedAt: checkedAt.toISOString(),
      lastSuccessfulReadAt: input.lastSuccessfulReadAt?.toISOString(),
      latencyMs: input.latencyMs,
      message: input.error,
    };
  }

  if (!input.lastSuccessfulReadAt) {
    return {
      connectorId: input.connectorId,
      displayName: input.displayName,
      kind: input.kind,
      state: "not_configured",
      checkedAt: checkedAt.toISOString(),
      latencyMs: input.latencyMs,
      message: "هنوز دریافت موفقی ثبت نشده است.",
    };
  }

  const ageSeconds = (checkedAt.getTime() - input.lastSuccessfulReadAt.getTime()) / 1000;
  const staleAfter = input.staleAfterSeconds ?? 300;
  const hasRejected = (input.validation?.summary.rejected ?? 0) > 0;
  const hasWarnings = (input.validation?.summary.warnings ?? 0) > 0;
  const state: ConnectorHealthState =
    ageSeconds > staleAfter ? "offline" : hasRejected || hasWarnings ? "degraded" : "healthy";

  return {
    connectorId: input.connectorId,
    displayName: input.displayName,
    kind: input.kind,
    state,
    checkedAt: checkedAt.toISOString(),
    lastSuccessfulReadAt: input.lastSuccessfulReadAt.toISOString(),
    latencyMs: input.latencyMs,
    message: state === "healthy"
      ? "دریافت داده برقرار و کنترل‌های کیفیت بدون هشدار هستند."
      : state === "degraded"
        ? "دریافت برقرار است، اما بخشی از داده‌ها نیازمند بررسی کیفیت هستند."
        : "دریافت داده از حد مجاز کهنگی عبور کرده است.",
  };
}

/**
 * Executes one read-only ingestion cycle. The connector contract intentionally exposes
 * no write/command method; this layer can only request a batch of samples.
 */
export async function runIngestionCycle(
  connector: PlantDataConnector,
  tagDefinitions: TagDefinition[],
  now: Date = new Date()
): Promise<IngestionCycleReport> {
  const started = Date.now();
  const startedAt = now.toISOString();

  try {
    const result = await connector.readBatch();
    const completed = Date.now();
    const completedAt = new Date(completed).toISOString();
    const validation = validateSignalBatch(result.samples, tagDefinitions, new Date(completed));
    const connectorHealth = assessConnectorHealth({
      connectorId: connector.id,
      displayName: connector.displayName,
      kind: connector.kind,
      checkedAt: new Date(completed),
      lastSuccessfulReadAt: new Date(result.sourceTimestamp),
      latencyMs: completed - started,
      validation,
    });

    return {
      connector: connectorHealth,
      validation,
      kpiEligibleSamples: selectKpiEligibleSamples(validation),
      startedAt,
      completedAt,
      durationMs: completed - started,
    };
  } catch (error) {
    const completed = Date.now();
    const message = error instanceof Error ? error.message : "خطای ناشناخته در دریافت داده";
    const validation = validateSignalBatch([], tagDefinitions, new Date(completed));
    return {
      connector: assessConnectorHealth({
        connectorId: connector.id,
        displayName: connector.displayName,
        kind: connector.kind,
        checkedAt: new Date(completed),
        error: message,
      }),
      validation,
      kpiEligibleSamples: [],
      startedAt,
      completedAt: new Date(completed).toISOString(),
      durationMs: completed - started,
    };
  }
}

/** Demo connector only. Replace with an approved read-only gateway adapter during integration. */
export function createSimulationConnector(samples: PlantSignalSample[]): PlantDataConnector {
  return {
    id: "simulation-demo",
    displayName: "جریان داده نمایشی",
    kind: "simulation",
    async readBatch() {
      return { samples, sourceTimestamp: new Date().toISOString() };
    },
  };
}
