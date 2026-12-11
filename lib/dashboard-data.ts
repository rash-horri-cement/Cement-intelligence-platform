// Demo fixture and stable contracts for the first dashboard iteration.
// Replace this provider with validated API responses from the backend when plant data is connected.
// Keep the UI independent from PLC/SCADA vendor-specific tag names.
export type DailyPlantRecord = {
  dateLabel: string;
  productionTons: number;
  targetTons: number;
  clinkerTons: number;
  electricityKwhPerTon: number;
  availabilityPct: number;
  qualityPassPct: number;
};

export type DowntimeEvent = {
  id: string;
  dateLabel: string;
  startTime: string;
  durationMinutes: number;
  area: string;
  equipment: string;
  category: "فنی" | "فرایندی" | "برق" | "برنامه‌ریزی‌شده";
  cause: string;
  lostProductionTons: number;
  status: "رفع شده" | "در حال پیگیری";
  action: string;
};

export const weeklyPlantData: DailyPlantRecord[] = [
  { dateLabel: "شنبه", productionTons: 2940, targetTons: 3100, clinkerTons: 2260, electricityKwhPerTon: 94.2, availabilityPct: 92.1, qualityPassPct: 98.6 },
  { dateLabel: "یکشنبه", productionTons: 3015, targetTons: 3100, clinkerTons: 2310, electricityKwhPerTon: 93.8, availabilityPct: 93.4, qualityPassPct: 98.8 },
  { dateLabel: "دوشنبه", productionTons: 2670, targetTons: 3100, clinkerTons: 2050, electricityKwhPerTon: 97.1, availabilityPct: 84.6, qualityPassPct: 98.1 },
  { dateLabel: "سه‌شنبه", productionTons: 2890, targetTons: 3100, clinkerTons: 2200, electricityKwhPerTon: 95.0, availabilityPct: 89.7, qualityPassPct: 98.4 },
  { dateLabel: "چهارشنبه", productionTons: 3070, targetTons: 3100, clinkerTons: 2350, electricityKwhPerTon: 92.9, availabilityPct: 94.1, qualityPassPct: 99.0 },
  { dateLabel: "پنجشنبه", productionTons: 2960, targetTons: 3100, clinkerTons: 2280, electricityKwhPerTon: 93.5, availabilityPct: 91.8, qualityPassPct: 98.7 },
  { dateLabel: "جمعه", productionTons: 2510, targetTons: 2800, clinkerTons: 1910, electricityKwhPerTon: 98.2, availabilityPct: 82.9, qualityPassPct: 97.9 }
];

export const downtimeEvents: DowntimeEvent[] = [
  { id: "DT-2401", dateLabel: "دوشنبه", startTime: "۰۸:۱۵", durationMinutes: 95, area: "آسیاب مواد", equipment: "آسیاب مواد ۱", category: "فنی", cause: "افزایش ارتعاش یاتاقان؛ توقف برای بازرسی", lostProductionTons: 185, status: "رفع شده", action: "تعویض قطعه مصرفی و ثبت پایش ارتعاش" },
  { id: "DT-2402", dateLabel: "دوشنبه", startTime: "۱۴:۴۰", durationMinutes: 48, area: "کوره", equipment: "فن ID", category: "برق", cause: "عملکرد حفاظتی درایو و نیاز به بررسی", lostProductionTons: 92, status: "رفع شده", action: "بازبینی اتصالات و تست عملکرد درایو" },
  { id: "DT-2403", dateLabel: "سه‌شنبه", startTime: "۰۲:۱۰", durationMinutes: 62, area: "انتقال مواد", equipment: "نوار نقاله BC-04", category: "فرایندی", cause: "ناپایداری خوراک ورودی و گرفتگی مسیر", lostProductionTons: 118, status: "رفع شده", action: "پاکسازی مسیر و اصلاح توزیع خوراک" },
  { id: "DT-2404", dateLabel: "پنجشنبه", startTime: "۱۱:۳۰", durationMinutes: 35, area: "آسیاب سیمان", equipment: "سپراتور خط ۲", category: "فنی", cause: "افزایش دمای مجموعه یاتاقان", lostProductionTons: 64, status: "در حال پیگیری", action: "تحلیل روند دما و برنامه‌ریزی بازدید فنی" },
  { id: "DT-2405", dateLabel: "جمعه", startTime: "۰۶:۰۰", durationMinutes: 120, area: "کوره", equipment: "خط پخت", category: "برنامه‌ریزی‌شده", cause: "توقف کوتاه برای سرویس دوره‌ای", lostProductionTons: 205, status: "رفع شده", action: "تکمیل چک‌لیست PM و ثبت نفرساعت تعمیرات" }
];

export const weeklyManagement = {
  productionTotalTons: 20055,
  productionTargetTons: 21400,
  clinkerTotalTons: 15360,
  averageElectricityKwhPerTon: 95.0,
  availabilityPct: 89.8,
  estimatedOeePct: 82.4,
  qualityPassPct: 98.5,
  totalDowntimeHours: 6.0,
  maintenanceCostPerTon: 18400,
  energyCostPerTon: 612000,
  dispatchFulfillmentPct: 94.2
};
