/** Canonical, vendor-neutral ingestion contract. All plant integrations must map into this shape. */
export type SignalQuality = "good" | "uncertain" | "bad";
export type PlantSignalSample = {
  plantId: string;
  tagId: string;
  timestamp: string;
  value: number;
  unit: string;
  quality: SignalQuality;
  source: "PLC" | "DCS" | "SCADA" | "Historian" | "LIMS" | "ERP" | "CMMS" | "simulation";
};

export type TagDefinition = {
  tagId: string;
  equipmentId: string;
  description: string;
  unit: string;
  min?: number;
  max?: number;
  maxAgeSeconds?: number;
};

export type ValidationIssue = {
  index: number;
  tagId: string;
  code: "MISSING_FIELD" | "UNKNOWN_TAG" | "INVALID_TIMESTAMP" | "FUTURE_TIMESTAMP" | "INVALID_VALUE" | "UNIT_MISMATCH" | "BAD_QUALITY" | "OUT_OF_RANGE" | "STALE_DATA" | "DUPLICATE";
  message: string;
  severity: "error" | "warning";
};

export type ValidationResult = {
  accepted: PlantSignalSample[];
  rejected: PlantSignalSample[];
  issues: ValidationIssue[];
  summary: { received: number; accepted: number; rejected: number; warnings: number; errors: number };
};

/**
 * Validates normalized samples before they enter KPI calculations.
 * Pass now explicitly so the same input produces deterministic test results.
 */
export function validateSignalBatch(
  samples: PlantSignalSample[],
  tagDefinitions: TagDefinition[],
  now: Date = new Date()
): ValidationResult {
  const definitions = new Map(tagDefinitions.map((tag) => [tag.tagId, tag]));
  const seen = new Set<string>();
  const accepted: PlantSignalSample[] = [];
  const rejected: PlantSignalSample[] = [];
  const issues: ValidationIssue[] = [];

  const issue = (index: number, tagId: string, code: ValidationIssue["code"], message: string, severity: ValidationIssue["severity"] = "error") => {
    issues.push({ index, tagId, code, message, severity });
  };

  samples.forEach((sample, index) => {
    const before = issues.length;
    const tagId = typeof sample?.tagId === "string" ? sample.tagId : "";
    const required = [sample?.plantId, sample?.tagId, sample?.timestamp, sample?.unit, sample?.quality, sample?.source];
    if (required.some((field) => typeof field !== "string" || field.trim() === "") || typeof sample?.value !== "number") {
      issue(index, tagId, "MISSING_FIELD", "فیلدهای الزامی یا مقدار عددی کامل نیستند.");
    }

    const definition = definitions.get(tagId);
    if (!definition) issue(index, tagId, "UNKNOWN_TAG", "شناسه Tag در فرهنگ داده کارخانه تعریف نشده است.");

    const timestamp = Date.parse(sample?.timestamp ?? "");
    if (!Number.isFinite(timestamp)) {
      issue(index, tagId, "INVALID_TIMESTAMP", "زمان نمونه قابل‌خواندن نیست؛ قالب ISO-8601 لازم است.");
    } else {
      const ageSeconds = (now.getTime() - timestamp) / 1000;
      if (ageSeconds < -60) issue(index, tagId, "FUTURE_TIMESTAMP", "زمان نمونه بیش از ۶۰ ثانیه در آینده است.");
      if (definition?.maxAgeSeconds !== undefined && ageSeconds > definition.maxAgeSeconds) {
        issue(index, tagId, "STALE_DATA", "داده از حداکثر سن مجاز قدیمی‌تر است.", "warning");
      }
    }

    if (!Number.isFinite(sample?.value)) issue(index, tagId, "INVALID_VALUE", "مقدار سیگنال باید عدد محدود و معتبر باشد.");
    if (definition && sample?.unit !== definition.unit) issue(index, tagId, "UNIT_MISMATCH", `واحد دریافتی با واحد مرجع (${definition.unit}) یکسان نیست.`);
    if (sample?.quality === "bad") issue(index, tagId, "BAD_QUALITY", "کیفیت سیگنال نامعتبر است.");
    if (definition && Number.isFinite(sample?.value) &&
      ((definition.min !== undefined && sample.value < definition.min) ||
       (definition.max !== undefined && sample.value > definition.max))) {
      issue(index, tagId, "OUT_OF_RANGE", "مقدار خارج از محدوده مهندسی تعریف‌شده است.", "warning");
    }

    const duplicateKey = [sample?.plantId, tagId, sample?.timestamp].join("|");
    if (seen.has(duplicateKey)) issue(index, tagId, "DUPLICATE", "نمونه تکراری برای همین کارخانه، Tag و زمان دریافت شد.");
    seen.add(duplicateKey);

    const newIssues = issues.slice(before);
    const hasError = newIssues.some((entry) => entry.severity === "error");
    if (hasError) rejected.push(sample);
    else accepted.push(sample);
  });

  return {
    accepted,
    rejected,
    issues,
    summary: {
      received: samples.length,
      accepted: accepted.length,
      rejected: rejected.length,
      warnings: issues.filter((entry) => entry.severity === "warning").length,
      errors: issues.filter((entry) => entry.severity === "error").length,
    },
  };
}

/** A conservative default: only good-quality, accepted samples should feed operational KPIs. */
export function selectKpiEligibleSamples(result: ValidationResult): PlantSignalSample[] {
  return result.accepted.filter((sample) => sample.quality === "good");
}
