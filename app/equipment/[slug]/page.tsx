"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Activity, AlertTriangle, Gauge, Zap, Wrench, ClipboardList, ShieldCheck } from "lucide-react";
import { equipmentStates, equipmentLifecycle, simulatedAlarms, monthlyDowntimeEvents, monthlyPlantData } from "../../../lib/dashboard-data";

type Profile = {
  slug:string; name:string; english:string; area:string; purpose:string; capacity:string;
  metrics:{label:string;value:string;note:string}[];
  tags:{tag:string;unit:string;description:string;source:string;rate:string}[];
  keywords:string[];
  checks:string[];
  trend:number[];
};
const profiles:Profile[] = [
 {slug:"crusher",name:"سنگ‌شکن",english:"CRUSHER",area:"خردایش و آماده‌سازی مواد",purpose:"خردایش اولیه سنگ آهک و مواد معدنی و تأمین خوراک یکنواخت برای انتقال به سالن مواد.",capacity:"۴۲۰ تن در ساعت خوراک ورودی",
  metrics:[{label:"خوراک ورودی",value:"۴۲۰ t/h",note:"ظرفیت سناریوی نمونه"},{label:"بار موتور",value:"۷۶٪",note:"بار عملیاتی فرضی"},{label:"دسترس‌پذیری",value:"۹۶٫۲٪",note:"برآورد نمایشی ماه"},{label:"توقف ماه",value:"۱٫۸ ساعت",note:"رویداد نمونه"}],
  tags:[{tag:"CRS_FEED_RATE",unit:"t/h",description:"دبی خوراک ورودی سنگ‌شکن",source:"PLC / باسکول نواری",rate:"۱ ثانیه"},{tag:"CRS_MOTOR_CURRENT",unit:"A",description:"جریان موتور اصلی",source:"درایو / PLC",rate:"۱ ثانیه"},{tag:"CRS_BEARING_TEMP",unit:"°C",description:"دمای یاتاقان‌های اصلی",source:"ماژول دما",rate:"۵ ثانیه"},{tag:"BC01_SPEED",unit:"m/s",description:"سرعت نوار خروجی",source:"PLC",rate:"۱ ثانیه"}],
  keywords:["سنگ‌شکن","انتقال مواد","نوار"],checks:["روند جریان موتور را با نرخ خوراک هم‌زمان بررسی کنید.","دمای یاتاقان‌ها و روند ارتعاش را با خط مبنا مقایسه کنید.","سوابق گرفتگی مسیر و توقف نوارهای ورودی/خروجی را مرور کنید."],trend:[68,72,70,75,74,78,73,80,77,82,79,84]},
 {slug:"raw-mill",name:"آسیاب مواد",english:"RAW MILL",area:"آماده‌سازی مواد خام",purpose:"آسیاب، خشک‌کردن و همگن‌سازی مواد خام برای تأمین خوراک پایدار و با ترکیب مناسب به بخش پخت.",capacity:"۲۴۰ تن در ساعت مواد خام",
  metrics:[{label:"توان مصرفی",value:"۲٫۴ MW",note:"مقدار نمونه"},{label:"دمای خروجی",value:"۹۲°C",note:"مقدار فرضی"},{label:"ارتعاش",value:"۵٫۲ mm/s",note:"شاخص نمایشی"},{label:"توقف ماه",value:"۵٫۲ ساعت",note:"سناریوی توقف روز ۱۹"}],
  tags:[{tag:"RM_FEED_RATE",unit:"t/h",description:"نرخ خوراک آسیاب",source:"باسکول / PLC",rate:"۱ ثانیه"},{tag:"RM_MAIN_MOTOR_POWER",unit:"kW",description:"توان موتور اصلی",source:"درایو",rate:"۱ ثانیه"},{tag:"RM_OUTLET_TEMP",unit:"°C",description:"دمای خروجی آسیاب",source:"ترموکوپل",rate:"۵ ثانیه"},{tag:"RM_VIBRATION",unit:"mm/s",description:"ارتعاش یاتاقان",source:"آنالایزر ارتعاش",rate:"۱۰ ثانیه"},{tag:"RM_DRAFT_PRESSURE",unit:"Pa",description:"فشار مکش/افت فشار",source:"ترانسمیتر فشار",rate:"۱ ثانیه"}],
  keywords:["آسیاب مواد","مواد خام"],checks:["توان ویژه را در کنار نرخ خوراک و رطوبت مواد تحلیل کنید.","روند ارتعاش و دمای یاتاقان را با سوابق تعمیراتی تطبیق دهید.","فشار مکش و وضعیت فیلترها را با تأیید اپراتور بررسی کنید."],trend:[74,72,76,71,68,65,69,62,60,58,63,61]},
 {slug:"preheater",name:"پیش‌گرمکن",english:"PREHEATER",area:"بخش پخت و بازیابی حرارت",purpose:"گرم‌کردن تدریجی خوراک خام با استفاده از گازهای داغ خروجی کوره و آماده‌سازی آن برای ورود به کوره.",capacity:"وابسته به ظرفیت خط پخت",
  metrics:[{label:"دمای خروجی خوراک",value:"۸۶۰°C",note:"مقدار نمونه"},{label:"افت فشار",value:"۵٫۸ kPa",note:"مقدار فرضی"},{label:"دمای گاز خروجی",value:"۳۲۰°C",note:"مقدار نمایشی"},{label:"پایداری فرایند",value:"۹۴٪",note:"شاخص نمونه"}],
  tags:[{tag:"PH_STAGE_TEMP",unit:"°C",description:"دمای مراحل سیکلون",source:"ترموکوپل / PLC",rate:"۵ ثانیه"},{tag:"PH_PRESSURE_DROP",unit:"kPa",description:"افت فشار مسیر",source:"ترانسمیتر فشار",rate:"۱ ثانیه"},{tag:"PH_FEED_TEMP",unit:"°C",description:"دمای خوراک خروجی",source:"ترموکوپل",rate:"۵ ثانیه"},{tag:"PH_FAN_CURRENT",unit:"A",description:"جریان فن مرتبط",source:"درایو",rate:"۱ ثانیه"}],
  keywords:["پیش‌گرمکن","کوره"],checks:["توزیع دمای مراحل را با محدوده بهره‌برداری مصوب مقایسه کنید.","تغییرات افت فشار را در کنار نرخ خوراک و وضعیت گاز بررسی کنید.","روند فن‌ها و هشدارهای ابزار دقیق را بازبینی کنید."],trend:[80,81,79,82,84,83,82,85,84,86,85,87]},
 {slug:"rotary-kiln",name:"کوره دوار",english:"ROTARY KILN",area:"بخش پخت کلینکر",purpose:"پخت و تبدیل خوراک پیش‌گرم‌شده به کلینکر در شرایط حرارتی و زمان ماند کنترل‌شده.",capacity:"۲٬۱۰۰ تن کلینکر در روز",
  metrics:[{label:"دمای ناحیه پخت",value:"۱٬۴۵۰°C",note:"مقدار نمونه"},{label:"سرعت دوران",value:"۳٫۲ rpm",note:"مقدار فرضی"},{label:"مصرف حرارتی",value:"۳٫۱۵ GJ/t",note:"شاخص نمایشی"},{label:"تولید کلینکر",value:"۲٬۱۶۰ تن/روز",note:"سناریوی نمونه"}],
  tags:[{tag:"KILN_BURNING_ZONE_TEMP",unit:"°C",description:"دمای ناحیه پخت",source:"ترموکوپل / سیستم آنالیز",rate:"۵ ثانیه"},{tag:"KILN_SPEED",unit:"rpm",description:"سرعت دوران کوره",source:"درایو",rate:"۱ ثانیه"},{tag:"KILN_MAIN_DRIVE_CURRENT",unit:"A",description:"جریان درایو اصلی",source:"درایو",rate:"۱ ثانیه"},{tag:"KILN_FUEL_FLOW",unit:"kg/h",description:"دبی سوخت",source:"فلومتر",rate:"۱ ثانیه"},{tag:"KILN_INLET_DRAFT",unit:"Pa",description:"فشار مکش ورودی",source:"ترانسمیتر فشار",rate:"۱ ثانیه"}],
  keywords:["کوره","فن ID","پیش‌گرمکن"],checks:["دمای نواحی و روند سوخت را با نرخ خوراک و تولید کلینکر هم‌تراز کنید.","روند جریان درایو و وضعیت مکانیکی را طبق رویه تعمیرات بررسی کنید.","تغییرات فشار مکش و هشدارهای فن ID را با اپراتور مرور کنید."],trend:[82,83,82,84,85,84,83,86,85,87,86,88]},
 {slug:"clinker-cooler",name:"خنک‌کن کلینکر",english:"CLINKER COOLER",area:"خنک‌کاری و بازیابی حرارت",purpose:"کاهش دمای کلینکر خروجی کوره و بازیابی حرارت برای استفاده مجدد در فرایند پخت.",capacity:"متناسب با خروجی کوره",
  metrics:[{label:"دمای خروجی کلینکر",value:"۹۵°C",note:"مقدار نمونه"},{label:"فشار هوای خنک‌کن",value:"۶٫۲ kPa",note:"مقدار فرضی"},{label:"بار فن‌ها",value:"۷۸٪",note:"شاخص نمایشی"},{label:"توقف ماه",value:"۲ ساعت",note:"تعمیرات برنامه‌ای نمونه"}],
  tags:[{tag:"COOLER_OUTLET_TEMP",unit:"°C",description:"دمای کلینکر خروجی",source:"ترموکوپل",rate:"۵ ثانیه"},{tag:"COOLER_FAN_CURRENT",unit:"A",description:"جریان فن‌های خنک‌کن",source:"درایو",rate:"۱ ثانیه"},{tag:"COOLER_AIR_PRESSURE",unit:"kPa",description:"فشار هوای زیر گریت",source:"ترانسمیتر فشار",rate:"۱ ثانیه"},{tag:"COOLER_DRIVE_LOAD",unit:"%",description:"بار محرک گریت",source:"PLC / درایو",rate:"۱ ثانیه"}],
  keywords:["خنک‌کن کلینکر","فن خنک‌کن"],checks:["دمای خروجی را همراه با نرخ تولید و وضعیت فن‌ها ارزیابی کنید.","تغییرات فشار هوا و بار محرک را با شرایط خوراک مقایسه کنید.","سوابق سرویس فن‌ها و دستورکارهای PM را مرور کنید."],trend:[77,79,78,80,82,81,83,82,84,85,83,86]},
 {slug:"cement-mill",name:"آسیاب سیمان",english:"CEMENT MILL",area:"آسیاب نهایی و تولید سیمان",purpose:"آسیاب کلینکر به همراه سنگ گچ و افزودنی‌ها برای تولید سیمان با مشخصات کیفی موردنیاز.",capacity:"۱۸۰ تن سیمان در ساعت",
  metrics:[{label:"توان مصرفی",value:"۳٫۱ MW",note:"مقدار نمونه"},{label:"ظرفیت تولید",value:"۱۸۰ t/h",note:"ظرفیت فرضی"},{label:"بلین",value:"۳٬۳۵۰ cm²/g",note:"شاخص کیفی نمونه"},{label:"ارتعاش یاتاقان",value:"۸٫۲ mm/s",note:"هشدار سناریوی نمونه"}],
  tags:[{tag:"CM_FEED_RATE",unit:"t/h",description:"خوراک کلینکر و افزودنی",source:"باسکول / PLC",rate:"۱ ثانیه"},{tag:"CM_MAIN_MOTOR_POWER",unit:"kW",description:"توان موتور اصلی",source:"درایو",rate:"۱ ثانیه"},{tag:"CM_BEARING_TEMP",unit:"°C",description:"دمای یاتاقان",source:"ترموکوپل",rate:"۵ ثانیه"},{tag:"CM_VIBRATION",unit:"mm/s",description:"ارتعاش یاتاقان",source:"آنالایزر ارتعاش",rate:"۱۰ ثانیه"},{tag:"CM_BLAINE",unit:"cm²/g",description:"نرمی سیمان",source:"LIMS / آزمایشگاه",rate:"طبق نمونه‌برداری"}],
  keywords:["آسیاب سیمان","سپراتور"],checks:["مصرف ویژه را در کنار تناژ، بلین و ترکیب خوراک بررسی کنید.","روند دما و ارتعاش یاتاقان را با سوابق روانکاری تطبیق دهید.","عملکرد سپراتور و نتایج آزمایشگاه را در یک بازه زمانی مقایسه کنید."],trend:[86,84,82,83,80,78,76,74,72,70,68,71]},
 {slug:"silos-loading",name:"سیلو و بارگیری",english:"SILOS & DISPATCH",area:"ذخیره‌سازی و ارسال محصول",purpose:"ذخیره سیمان تولیدی، کنترل سطح سیلو و مدیریت بارگیری فله یا پاکتی و ارسال سفارش.",capacity:"۱۸۰ تن در ساعت بارگیری",
  metrics:[{label:"ظرفیت بارگیری",value:"۱۸۰ t/h",note:"ظرفیت فرضی"},{label:"سطح متوسط سیلو",value:"۶۸٪",note:"مقدار نمایشی"},{label:"تحقق ارسال",value:"۹۴٫۲٪",note:"شاخص نمونه هفتگی"},{label:"وضعیت باسکول",value:"آماده",note:"سناریوی نمایشی"}],
  tags:[{tag:"SILO_LEVEL_01",unit:"%",description:"سطح مواد در سیلو",source:"رادار سطح‌سنج",rate:"۵ ثانیه"},{tag:"PACKING_LINE_RATE",unit:"bag/min",description:"نرخ خط پاکت‌زنی",source:"PLC",rate:"۱ ثانیه"},{tag:"BULK_LOADING_RATE",unit:"t/h",description:"نرخ بارگیری فله",source:"باسکول",rate:"۱ ثانیه"},{tag:"TRUCK_SCALE_WEIGHT",unit:"t",description:"وزن ثبت‌شده باسکول",source:"سیستم باسکول",rate:"هنگام توزین"}],
  keywords:["سیلو","بارگیری","ارسال"],checks:["سطح سیلو را با تولید، سفارش و برنامه بارگیری تطبیق دهید.","توقفات خط پاکت‌زنی و تجهیزات انتقال را مرور کنید.","اختلاف وزن باسکول و اسناد ارسال را طبق فرایند کنترل کنید."],trend:[70,72,68,74,76,73,78,80,77,82,84,81]}
];

export function generateStaticParams() { return profiles.map(p=>({slug:p.slug})); }

export default function EquipmentDetailPage() {
  const params = useParams<{slug:string}>();
  const profile = profiles.find(p=>p.slug===params.slug);
  if (!profile) return <main className="equipment-detail-page"><h1>تجهیز پیدا نشد</h1><Link href="/">بازگشت به داشبورد</Link></main>;
  const state = equipmentStates.find(e=>e.name===profile.name);
  const lifecycle = equipmentLifecycle.find(e=>e.equipment===profile.name);
  const events = monthlyDowntimeEvents.filter(e=>profile.keywords.some(k=>e.equipment.includes(k)||e.area.includes(k)));
  const alarms = simulatedAlarms.filter(a=>profile.keywords.some(k=>a.equipment.includes(k)));
  const productionTrend = monthlyPlantData.slice(-12);
  return <main className="equipment-detail-page" dir="rtl">
    <div className="equipment-detail-top"><Link href="/" className="equipment-back"><ArrowRight size={17}/> بازگشت به نمای کلی کارخانه</Link><span className="demo-tag">داده شبیه‌سازی‌شده • بدون اتصال زنده</span></div>
    <header className="equipment-detail-header"><div><span className="equipment-eyebrow">{profile.english} • {profile.area}</span><h1>{profile.name}</h1><p>{profile.purpose}</p></div><div className={"equipment-state-pill "+(state?.state??"running")}><i/>{state?.label??"وضعیت نمونه"}</div></header>
    <section className="equipment-detail-capacity"><span>ظرفیت مرجع نمایشی</span><b>{profile.capacity}</b><small>مقادیر ظرفیت و عملکرد، نمونه اولیه هستند و باید با مدارک فنی و داده کارخانه تطبیق داده شوند.</small></section>
    <section className="equipment-detail-kpis">{profile.metrics.map(m=><article key={m.label}><small>{m.label}</small><b>{m.value}</b><span>{m.note}</span></article>)}</section>
    <div className="equipment-detail-grid">
      <section className="equipment-detail-panel equipment-trend-panel"><div className="equipment-panel-heading"><div><h2>روند عملکرد ۱۲ روز اخیر</h2><p>شاخص نرمال‌شده نمایشی برای نمایش قابلیت روندنگاری تجهیز</p></div><span className="demo-tag">شاخص نمونه</span></div><div className="equipment-trend-bars">{profile.trend.map((v,i)=><div key={i} title={"شاخص "+v}><i style={{height:v+"%"}}/><small>{(i+1).toLocaleString("fa-IR")}</small></div>)}</div><div className="equipment-trend-legend"><span>شاخص عملکرد نرمال‌شده (۰ تا ۱۰۰)</span><b>آخرین مقدار: {profile.trend[profile.trend.length-1].toLocaleString("fa-IR")}</b></div></section>
      <section className="equipment-detail-panel"><div className="equipment-panel-heading"><div><h2>نقاط پایش و تگ‌های نمونه</h2><p>فرهنگ داده پیشنهادی برای اتصال Read Only</p></div><Gauge size={19}/></div><div className="equipment-tag-table"><div className="equipment-tag-row head"><span>Tag ID</span><span>واحد</span><span>شرح سیگنال</span><span>منبع / تناوب</span></div>{profile.tags.map(t=><div className="equipment-tag-row" key={t.tag}><b>{t.tag}</b><span>{t.unit}</span><span>{t.description}</span><small>{t.source}<br/>{t.rate}</small></div>)}</div></section>
      <section className="equipment-detail-panel"><div className="equipment-panel-heading"><div><h2>هشدارهای مرتبط</h2><p>موارد ثبت‌شده در سناریوی آزمایشی</p></div><AlertTriangle size={19}/></div>{alarms.length?alarms.map(a=><div className="equipment-event-row" key={a.id}><b>{a.equipment}</b><span>{a.signal}</span><small>{a.time} • {a.state}</small></div>):<p className="equipment-empty">در داده نمونه هشدار مستقیمی برای این تجهیز ثبت نشده است.</p>}</section>
      <section className="equipment-detail-panel"><div className="equipment-panel-heading"><div><h2>توقفات و رویدادها</h2><p>سوابق نمونه مرتبط با تجهیز یا ناحیه فرایندی</p></div><ClipboardList size={19}/></div>{events.length?events.map(e=><div className="equipment-event-row" key={e.id}><b>{e.equipment} • {e.dateLabel}</b><span>{e.cause}</span><small>{e.durationMinutes.toLocaleString("fa-IR")} دقیقه • اثر تولید: {e.lostProductionTons.toLocaleString("fa-IR")} تن • {e.status}</small><p>اقدام ثبت‌شده: {e.action}</p></div>):<p className="equipment-empty">رویداد مستقیمی در این مجموعه داده نمونه ثبت نشده است.</p>}</section>
      <section className="equipment-detail-panel"><div className="equipment-panel-heading"><div><h2>نگهداری و تعمیرات</h2><p>دستورکار و تاریخچه ثبت‌شده</p></div><Wrench size={19}/></div>{lifecycle?<><div className="equipment-maintenance-summary"><b>{lifecycle.workOrder}</b><span>{lifecycle.statusLabel}</span><small>تیم مسئول: {lifecycle.responsibleTeam} • توقف ماه: {lifecycle.downtimeHoursThisMonth} ساعت</small></div><div className="equipment-history">{lifecycle.history.map(h=><div key={h.time}><i/><section><b>{h.event}</b><time>{h.time}</time><p>{h.detail}</p></section></div>)}</div></>:<p className="equipment-empty">برای این تجهیز هنوز دستورکار نمونه مستقلی تعریف نشده است. در نسخه عملیاتی این بخش از CMMS تغذیه می‌شود.</p>}</section>
      <section className="equipment-detail-panel"><div className="equipment-panel-heading"><div><h2>چک‌لیست بررسی مدیریتی</h2><p>پیشنهادهای بررسی؛ نه دستور کنترل تجهیز</p></div><ShieldCheck size={19}/></div><ul className="equipment-check-list">{profile.checks.map(c=><li key={c}>{c}</li>)}</ul></section>
    </div>
    <footer className="equipment-detail-foot"><Zap size={16}/> همه Tag IDها و اعداد این صفحه نمونه مفهومی هستند؛ نام واقعی تگ‌ها، واحدها، حدود هشدار و نرخ نمونه‌برداری باید از Tag List و مستندات PLC/SCADA همان کارخانه استخراج و توسط تیم اتوماسیون تأیید شوند. این صفحه فقط برای نمایش و تحلیل Read Only طراحی شده و فرمان کنترلی ارسال نمی‌کند.</footer>
  </main>;
}
