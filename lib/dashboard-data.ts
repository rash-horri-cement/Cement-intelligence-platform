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


// 30-day deterministic demonstration dataset. All values are simulated, not plant telemetry.
export type MonthlyPlantRecord = DailyPlantRecord & {
  day: number;
  downtimeMinutes: number;
  maintenanceMinutes: number;
  electricityKwh: number;
};
const monthlyProduction = [2980,3020,2910,2860,3050,2990,2720,3010,2940,2880,2790,2510,2630,2970,3060,3010,2920,2680,2440,2790,2950,3030,2890,2760,3010,3070,2980,2820,2600,2940];
const monthlyEnergy = [94,93,95,96,92,94,98,93,95,97,99,104,101,96,93,94,95,102,108,101,96,94,97,99,93,92,94,98,103,95];
const monthlyDowntime = [18,0,25,42,0,15,75,0,20,35,55,180,120,0,0,12,30,95,240,110,25,0,35,60,0,0,18,45,90,20];
export const monthlyPlantData: MonthlyPlantRecord[] = monthlyProduction.map((productionTons, index) => ({
  day: index + 1,
  dateLabel: `روز ${(index + 1).toLocaleString("fa-IR")}`,
  productionTons,
  targetTons: index === 11 || index === 18 ? 2800 : 3000,
  clinkerTons: Math.round(productionTons * 0.765),
  electricityKwhPerTon: monthlyEnergy[index],
  availabilityPct: Math.max(72, Math.round((100 - monthlyDowntime[index] / 1440 * 100) * 10) / 10),
  qualityPassPct: [12,18,19,29].includes(index + 1) ? 97.4 : 98.6 + (index % 4) * 0.2,
  downtimeMinutes: monthlyDowntime[index],
  maintenanceMinutes: [6,19,26].includes(index + 1) ? 120 : [12,13].includes(index + 1) ? 60 : 0,
  electricityKwh: Math.round(productionTons * monthlyEnergy[index])
}));

export const monthlyDowntimeEvents: DowntimeEvent[] = [
  { id: "DT-M001", dateLabel: "روز ۳", startTime: "۰۷:۲۰", durationMinutes: 25, area: "آسیاب مواد", equipment: "آسیاب مواد ۱", category: "فنی", cause: "افزایش تدریجی ارتعاش یاتاقان", lostProductionTons: 48, status: "رفع شده", action: "بازرسی وضعیت روانکاری و ثبت روند ارتعاش؛ علت قطعی نیازمند تأیید تعمیرات است." },
  { id: "DT-M002", dateLabel: "روز ۷", startTime: "۱۰:۱۰", durationMinutes: 75, area: "انتقال مواد", equipment: "نوار BC-04", category: "فرایندی", cause: "ناپایداری خوراک و توقف مسیر انتقال", lostProductionTons: 132, status: "رفع شده", action: "بررسی مسیر خوراک و ثبت علت توسط سرپرست شیفت." },
  { id: "DT-M003", dateLabel: "روز ۱۲", startTime: "۰۹:۰۰", durationMinutes: 180, area: "آسیاب سیمان", equipment: "آسیاب سیمان ۲", category: "فنی", cause: "افزایش ارتعاش و دمای یاتاقان؛ توقف حفاظتی", lostProductionTons: 310, status: "رفع شده", action: "بازرسی مکانیکی، کنترل روانکاری و هم‌راستایی توسط تیم تعمیرات؛ راه‌اندازی فقط پس از تأیید مسئول فنی." },
  { id: "DT-M004", dateLabel: "روز ۱۳", startTime: "۰۶:۰۰", durationMinutes: 120, area: "آسیاب سیمان", equipment: "آسیاب سیمان ۲", category: "برنامه‌ریزی‌شده", cause: "تکمیل بازرسی پس از توقف روز قبل", lostProductionTons: 205, status: "رفع شده", action: "ثبت چک‌لیست تعمیرات و تأیید بازگشت تجهیز به سرویس." },
  { id: "DT-M005", dateLabel: "روز ۱۸", startTime: "۱۱:۱۵", durationMinutes: 95, area: "کوره", equipment: "فن ID", category: "برق", cause: "تریپ حفاظتی درایو و افزایش جریان ثبت‌شده", lostProductionTons: 176, status: "رفع شده", action: "بررسی گزارش درایو و کیفیت تغذیه توسط برق صنعتی؛ از راه‌اندازی مجدد بدون تأیید مسئول مجاز خودداری شود." },
  { id: "DT-M006", dateLabel: "روز ۱۹", startTime: "۰۸:۰۰", durationMinutes: 240, area: "آسیاب مواد", equipment: "آسیاب مواد ۱", category: "فنی", cause: "توقف چهار ساعته برای بررسی دما و ارتعاش", lostProductionTons: 420, status: "در حال پیگیری", action: "مقایسه روند ارتعاش، دما و بار موتور با خط مبنا؛ بررسی مکانیکی توسط تیم مجاز." },
  { id: "DT-M007", dateLabel: "روز ۲۰", startTime: "۰۷:۳۰", durationMinutes: 110, area: "خنک‌کن کلینکر", equipment: "فن خنک‌کن ۲", category: "برق", cause: "نوسان جریان موتور و هشدار اضافه‌بار", lostProductionTons: 190, status: "رفع شده", action: "بررسی لاگ حفاظتی و اندازه‌گیری جریان توسط برقکار مجاز." },
  { id: "DT-M008", dateLabel: "روز ۲۴", startTime: "۱۴:۰۰", durationMinutes: 60, area: "آسیاب سیمان", equipment: "سپراتور خط ۲", category: "فنی", cause: "افزایش دمای یاتاقان", lostProductionTons: 108, status: "در حال پیگیری", action: "پایش دما و برنامه‌ریزی بازدید مکانیکی؛ علت هنوز قطعی نیست." },
  { id: "DT-M009", dateLabel: "روز ۲۹", startTime: "۰۲:۴۰", durationMinutes: 90, area: "کوره", equipment: "فن ID", category: "برق", cause: "افزایش جریان و هشدار درایو", lostProductionTons: 160, status: "در حال پیگیری", action: "بررسی روند بار، جریان و لاگ درایو پیش از تعیین علت نهایی." }
];

export const equipmentStates = [
  { name: "سنگ‌شکن", state: "running", label: "در حال کار", detail: "بار عملیاتی پایدار" },
  { name: "آسیاب مواد", state: "stopped", label: "متوقف", detail: "توقف نمونه: ۳ ساعت؛ روز ۱۹" },
  { name: "پیش‌گرمکن", state: "running", label: "در حال کار", detail: "دمای فرایندی در محدوده نمونه" },
  { name: "کوره دوار", state: "running", label: "در حال کار", detail: "پایش دما و فشار" },
  { name: "خنک‌کن کلینکر", state: "maintenance", label: "تعمیرات", detail: "بازرسی برنامه‌ریزی‌شده: ۲ ساعت" },
  { name: "آسیاب سیمان", state: "stopped", label: "متوقف", detail: "توقف حفاظتی نمونه: ۳ ساعت؛ روز ۱۲" },
  { name: "سیلو و بارگیری", state: "running", label: "در حال کار", detail: "آماده‌به‌کار" }
] as const;

export const simulatedAlarms = [
  { id: "AL-101", equipment: "آسیاب سیمان ۲", severity: "بحرانی", signal: "ارتعاش ۸٫۲ mm/s؛ بالاتر از حد نمونه ۷٫۱", time: "روز ۱۲ • ۰۹:۰۰", state: "بسته شد" },
  { id: "AL-102", equipment: "آسیاب مواد ۱", severity: "بالا", signal: "مصرف ویژه برق ۱۰۸ kWh/t؛ بالاتر از آستانه نمونه ۱۰۲", time: "روز ۱۹ • ۰۸:۲۰", state: "در حال بررسی" },
  { id: "AL-103", equipment: "فن ID", severity: "متوسط", signal: "جریان موتور ۱۲٪ بالاتر از خط مبنا", time: "روز ۲۹ • ۰۲:۴۰", state: "در حال بررسی" },
  { id: "AL-104", equipment: "سپراتور خط ۲", severity: "بالا", signal: "دمای یاتاقان ۸۶°C؛ آستانه نمونه ۸۰°C", time: "روز ۲۴ • ۱۴:۰۰", state: "در حال بررسی" }
];

export const aiDiagnosticCases = [
  { equipment: "آسیاب سیمان ۲", confidence: "متوسط", evidence: "هم‌زمانی افزایش ارتعاش و دمای یاتاقان پیش از توقف حفاظتی", likelyCause: "احتمال مشکل روانکاری، ناهم‌راستایی یا فرسودگی یاتاقان؛ داده فعلی برای تفکیک قطعی کافی نیست.", recommendation: "ابتدا روند حسگرها و سوابق روانکاری را بررسی کنید؛ سپس بازرسی مکانیکی و ثبت نتیجه توسط مسئول تعمیرات انجام شود.", safety: "هرگونه بازدید فیزیکی فقط پس از ایمن‌سازی، قفل‌وبرچسب‌گذاری و مجوز کار طبق دستورالعمل کارخانه." },
  { equipment: "آسیاب مواد ۱", confidence: "متوسط", evidence: "افزایش kWh/t تا ۱۰۸ همراه با افزایش ارتعاش در روز ۱۹", likelyCause: "احتمال افزایش مقاومت فرایندی، مشکل خوراک یا وضعیت مکانیکی نامناسب؛ هنوز تشخیص قطعی نیست.", recommendation: "مصرف برق را با نرخ خوراک، توان موتور، فشار و ارتعاش در یک بازه زمانی هم‌تراز کنید؛ سپس بررسی میدانی مجاز انجام شود.", safety: "سامانه فقط پیشنهاد بررسی می‌دهد و هیچ فرمان کنترلی به PLC یا درایو ارسال نمی‌کند." },
  { equipment: "فن ID", confidence: "پایین", evidence: "افزایش جریان موتور و تکرار هشدار درایو", likelyCause: "احتمال تغییر بار فرایندی، گرفتگی مسیر یا ایراد الکتریکی؛ شواهد برای تعیین علت کافی نیست.", recommendation: "لاگ درایو، فشار مسیر، وضعیت فیلترها و روند جریان را با هم بررسی و علت نهایی را توسط متخصص ثبت کنید.", safety: "از تغییر تنظیمات حفاظتی یا راه‌اندازی مجدد خودکار بر اساس این تحلیل استفاده نشود." }
];


export type EquipmentLifecycleRecord = {
  equipment: string;
  status: "running" | "stopped" | "maintenance";
  statusLabel: string;
  lastChange: string;
  downtimeHoursThisMonth: number;
  workOrder: string;
  responsibleTeam: string;
  history: { time: string; event: string; detail: string }[];
};
export const equipmentLifecycle: EquipmentLifecycleRecord[] = [
  { equipment: "آسیاب مواد", status: "stopped", statusLabel: "توقف در سناریوی نمونه", lastChange: "روز ۱۹ • ۰۸:۲۰", downtimeHoursThisMonth: 5.2, workOrder: "WO-DEMO-019", responsibleTeam: "تعمیرات مکانیک", history: [
    { time: "روز ۱۹ • ۰۷:۵۵", event: "ثبت هشدار", detail: "افزایش روند ارتعاش و مصرف ویژه برق؛ نیازمند تأیید اپراتور." },
    { time: "روز ۱۹ • ۰۸:۲۰", event: "ثبت توقف", detail: "توقف نمونه برای بررسی وضعیت تجهیز." },
    { time: "روز ۱۹ • ۰۹:۰۰", event: "شروع بررسی", detail: "ارجاع به تیم تعمیرات مکانیک؛ علت نهایی هنوز تأیید نشده است." }
  ]},
  { equipment: "آسیاب سیمان", status: "stopped", statusLabel: "توقف حفاظتی در سناریوی نمونه", lastChange: "روز ۱۲ • ۰۹:۰۰", downtimeHoursThisMonth: 4.0, workOrder: "WO-DEMO-012", responsibleTeam: "تعمیرات مکانیک و برق", history: [
    { time: "روز ۱۲ • ۰۸:۴۵", event: "هشدار دما و ارتعاش", detail: "دو شاخص هم‌زمان از آستانه نمایشی عبور کردند." },
    { time: "روز ۱۲ • ۰۹:۰۰", event: "توقف حفاظتی", detail: "ثبت توقف برای جلوگیری از ادامه کار در وضعیت نامطمئن." },
    { time: "روز ۱۲ • ۱۲:۰۰", event: "پایان توقف نمونه", detail: "بازرسی ثبت شده؛ بازگشت به سرویس نیازمند تأیید مسئول مجاز." }
  ]},
  { equipment: "خنک‌کن کلینکر", status: "maintenance", statusLabel: "تعمیرات برنامه‌ریزی‌شده", lastChange: "روز ۲۶ • ۰۶:۰۰", downtimeHoursThisMonth: 2.0, workOrder: "WO-DEMO-026", responsibleTeam: "تعمیرات مکانیک", history: [
    { time: "روز ۲۶ • ۰۵:۴۵", event: "صدور دستورکار", detail: "بازرسی برنامه‌ریزی‌شده طبق برنامه PM." },
    { time: "روز ۲۶ • ۰۶:۰۰", event: "شروع تعمیرات", detail: "تجهیز در وضعیت تعمیرات قرار گرفت." },
    { time: "روز ۲۶ • ۰۸:۰۰", event: "پایان کار نمونه", detail: "چک‌لیست تحویل و تأیید ایمنی باید توسط مسئول مربوطه تکمیل شود." }
  ]}
];
