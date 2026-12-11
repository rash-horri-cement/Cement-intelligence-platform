"use client";

import { useState } from "react";
import { downtimeEvents, weeklyManagement, weeklyPlantData, monthlyPlantData, monthlyDowntimeEvents, simulatedAlarms, aiDiagnosticCases, equipmentStates, equipmentLifecycle } from "../lib/dashboard-data";
import {
  Activity, AlertTriangle, ArrowDownLeft, ArrowUpLeft, Bell, Bolt,
  CalendarDays, CheckCircle2, ChevronDown, CircleHelp, ClipboardList,
  Factory, Gauge, LayoutDashboard, Menu, MoreHorizontal, Package,
  Search, Settings2, ShieldCheck, Thermometer, Truck, Waves, X,
  Zap
} from "lucide-react";

const navItems = [
  { label: "نمای کلی", icon: LayoutDashboard },
  { label: "تولید", icon: Factory },
  { label: "انرژی", icon: Zap },
  { label: "تجهیزات", icon: Gauge },
  { label: "توقفات", icon: AlertTriangle },
  { label: "کیفیت محصول", icon: ShieldCheck },
  { label: "بارگیری و ارسال", icon: Truck },
  { label: "گزارش‌ها", icon: ClipboardList }
];

const production = [42, 55, 48, 68, 61, 75, 58, 82, 71, 88, 76, 94];
const energy = [68, 58, 64, 48, 55, 43, 52, 38, 46, 34, 41, 29];

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${100 - v}`).join(" ");
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="sparkline" aria-hidden="true">
    <polyline points={points} fill="none" stroke={color} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

function ProductionChart() {
  const bars = [48, 62, 56, 72, 66, 83, 74, 91, 78, 88, 70, 96];
  return <div className="production-chart">
    <div className="chart-y"><span>۴۰۰</span><span>۳۰۰</span><span>۲۰۰</span><span>۱۰۰</span><span>۰</span></div>
    <div className="chart-main">
      <div className="grid-lines"><i /><i /><i /><i /><i /></div>
      <div className="bar-set">{bars.map((v, i) => <div className="bar-wrap" key={i}><div className={i === 11 ? "bar active" : "bar"} style={{ height: v + "%" }} /></div>)}</div>
      <div className="chart-x"><span>۰۰</span><span>۰۲</span><span>۰۴</span><span>۰۶</span><span>۰۸</span><span>۱۰</span><span>۱۲</span><span>۱۴</span><span>۱۶</span><span>۱۸</span><span>۲۰</span><span>۲۲</span></div>
    </div>
  </div>;
}


function WeeklyManagement() {
  const maxProduction = Math.max(...weeklyPlantData.map(d => d.targetTons));
  return <section className="weekly-section">
    <div className="section-title"><div><h2>گزارش مدیریتی هفت روز اخیر</h2><small>مقایسه عملکرد روزانه، هدف تولید و شاخص‌های کلیدی</small></div><span className="demo-tag">دوره نمونه: ۷ روز</span></div>
    <div className="weekly-kpis">
      <article><small>تولید کل هفته</small><b>{weeklyManagement.productionTotalTons.toLocaleString("fa-IR")} <i>تن</i></b><span>هدف: ۲۱٬۴۰۰ تن</span></article>
      <article><small>دسترس‌پذیری تجهیزات</small><b>{weeklyManagement.availabilityPct.toLocaleString("fa-IR")}٪</b><span>هدف مدیریتی: ۹۲٪</span></article>
      <article><small>OEE تخمینی</small><b>{weeklyManagement.estimatedOeePct.toLocaleString("fa-IR")}٪</b><span>نیازمند تأیید مبنای محاسبه</span></article>
      <article><small>توقفات ثبت‌شده</small><b>{weeklyManagement.totalDowntimeHours.toLocaleString("fa-IR")} <i>ساعت</i></b><span>{downtimeEvents.length.toLocaleString("fa-IR")} رویداد نمونه</span></article>
      <article><small>مصرف ویژه برق</small><b>{weeklyManagement.averageElectricityKwhPerTon.toLocaleString("fa-IR")} <i>kWh/t</i></b><span>میانگین هفتگی</span></article>
      <article><small>انطباق کیفیت</small><b>{weeklyManagement.qualityPassPct.toLocaleString("fa-IR")}٪</b><span>محصول منطبق با مشخصات</span></article>
      <article><small>هزینه انرژی هر تن</small><b>{weeklyManagement.energyCostPerTon.toLocaleString("fa-IR")} <i>تومان</i></b><span>برآورد نمایشی</span></article>
      <article><small>تحقق ارسال سفارش</small><b>{weeklyManagement.dispatchFulfillmentPct.toLocaleString("fa-IR")}٪</b><span>ارسال نسبت به برنامه</span></article>
    </div>
    <div className="panel weekly-chart-panel"><div className="panel-heading"><div><h3>تولید روزانه در برابر برنامه</h3><small>تن در روز؛ ستون کم‌رنگ ظرفیت برنامه‌ریزی و ستون پررنگ تولید واقعی</small></div><span className="chart-legend"><i/> واقعی <i className="target-legend"/> برنامه</span></div>
      <div className="weekly-bars">{weeklyPlantData.map(day=><div className="weekly-day" key={day.dateLabel}><div className="weekly-bar-pair"><div className="weekly-target" style={{height:(day.targetTons/maxProduction*100)+"%"}}/><div className="weekly-actual" style={{height:(day.productionTons/maxProduction*100)+"%"}}/></div><b>{day.productionTons.toLocaleString("fa-IR")}</b><small>{day.dateLabel}</small></div>)}</div>
    </div>
    <div className="weekly-lower">
      <section className="panel weekly-table-panel"><div className="panel-heading"><div><h3>دفتر ثبت توقفات هفتگی</h3><small>علت، مدت، اثر تولیدی و اقدام اصلاحی</small></div><span className="alert-count">{downtimeEvents.length.toLocaleString("fa-IR")} رویداد</span></div>
        <div className="downtime-table"><div className="downtime-row downtime-head"><span>روز / تجهیز</span><span>علت و دسته</span><span>مدت</span><span>اثر تولید</span><span>وضعیت</span></div>
        {downtimeEvents.map(event=><details className="downtime-record" key={event.id}><summary className="downtime-row"><span><b>{event.dateLabel} • {event.equipment}</b><small>{event.startTime} | {event.area}</small></span><span><b>{event.category}</b><small>{event.cause}</small></span><span>{event.durationMinutes.toLocaleString("fa-IR")} دقیقه</span><span>{event.lostProductionTons.toLocaleString("fa-IR")} تن</span><span className={event.status==="رفع شده"?"resolved":"pending"}>{event.status}</span></summary><div className="downtime-action"><b>اقدام / پیگیری:</b> {event.action} <small>شناسه رویداد: {event.id}</small></div></details>)}</div>
      </section>
      <section className="panel daily-summary-panel"><div className="panel-heading"><div><h3>خلاصه روزانه عملکرد</h3><small>مقایسه شاخص‌های اصلی در هفت روز</small></div></div><div className="daily-summary-list">{weeklyPlantData.map(day=><div key={day.dateLabel}><b>{day.dateLabel}</b><span>برق {day.electricityKwhPerTon.toLocaleString("fa-IR")} kWh/t</span><span>آمادگی {day.availabilityPct.toLocaleString("fa-IR")}٪</span><span>کیفیت {day.qualityPassPct.toLocaleString("fa-IR")}٪</span></div>)}</div></section>
    </div>
    <div className="manager-note"><b>یادداشت مدیریتی:</b> افت تولید دوشنبه و جمعه هم‌زمان با ثبت توقفات نمونه دیده می‌شود. برای تصمیم واقعی، علت توقف باید توسط مسئول مربوطه تأیید و اثر تولید از داده معتبر خط محاسبه شود. همه اعداد این صفحه ساختگی و صرفاً برای نمایش قابلیت گزارش‌گیری هستند.</div>
  </section>;
}

export default function Dashboard() {
  const [active, setActive] = useState("نمای کلی");
  const [period, setPeriod] = useState("امروز");
  const [plant, setPlant] = useState("کارخانه سیمان نمونه");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState(false);
  const [selectedProcess, setSelectedProcess] = useState("سنگ‌شکن");
  const processInfo: Record<string, {desc:string; metrics:string[]}> = {
    "سنگ‌شکن": {desc:"خردایش اولیه مواد معدنی و آماده‌سازی خوراک سالن اختلاط.",metrics:["ظرفیت ورودی: ۴۲۰ تن/ساعت","وضعیت: در حال کار","شاخص پایش: جریان موتور و تناژ نوار"]},
    "آسیاب مواد": {desc:"آسیاب و همگن‌سازی مواد خام برای تأمین خوراک یکنواخت کوره.",metrics:["توان مصرفی: ۲٫۴ مگاوات","وضعیت: متوقف در رویداد نمونه روز ۱۹","شاخص پایش: دما، ارتعاش و توان"]},
    "پیش‌گرمکن": {desc:"بازیابی حرارت گازهای خروجی و گرم‌کردن تدریجی خوراک کوره.",metrics:["دمای خروجی: ۸۶۰°C","وضعیت: پایدار","شاخص پایش: دما و افت فشار"]},
    "کوره دوار": {desc:"پخت مواد خام و تولید کلینکر؛ مهم‌ترین بخش حرارتی خط.",metrics:["دمای پخت: ۱,۴۵۰°C","وضعیت: در حال کار","شاخص پایش: دمای زون‌ها و دور کوره"]},
    "خنک‌کن کلینکر": {desc:"کاهش دمای کلینکر و بازیابی بخشی از حرارت فرایند.",metrics:["دمای خروجی: ۹۵°C","وضعیت: در حال کار","شاخص پایش: دمای خروجی و فشار فن"]},
    "آسیاب سیمان": {desc:"آسیاب کلینکر به همراه افزودنی‌ها و تولید سیمان نهایی.",metrics:["توان مصرفی: ۳٫۱ مگاوات","وضعیت: توقف حفاظتی نمونه در روز ۱۲","شاخص پایش: بلین، دما، ارتعاش و توان"]},
    "سیلو و بارگیری": {desc:"ذخیره‌سازی سیمان و ارسال محصول فله یا پاکتی.",metrics:["ظرفیت ارسال: ۱۸۰ تن/ساعت","وضعیت: آماده‌به‌کار","شاخص پایش: سطح سیلو و باسکول"]}
  };


function MonthlyOperations() {
  const totalProduction = monthlyPlantData.reduce((sum, day) => sum + day.productionTons, 0);
  const totalDowntime = monthlyPlantData.reduce((sum, day) => sum + day.downtimeMinutes, 0);
  const avgEnergy = monthlyPlantData.reduce((sum, day) => sum + day.electricityKwhPerTon, 0) / monthlyPlantData.length;
  const maxEnergy = Math.max(...monthlyPlantData.map(day => day.electricityKwhPerTon));
  return <section className="monthly-section">
    <div className="section-title"><div><h2>گزارش مدیریتی ۳۰ روز اخیر</h2><small>عملکرد تولید، انرژی، توقفات و نگهداری تجهیزات</small></div><span className="demo-tag">۳۰ روز داده شبیه‌سازی‌شده</span></div>
    <div className="monthly-kpis">
      <article><small>تولید ماه</small><b>{totalProduction.toLocaleString("fa-IR")} <i>تن</i></b><span>مجموع ۳۰ روز</span></article>
      <article><small>میانگین مصرف ویژه برق</small><b>{avgEnergy.toFixed(1).replace(".", "٫")} <i>kWh/t</i></b><span>حد هشدار نمونه: ۱۰۲</span></article>
      <article><small>بیشترین مصرف ویژه</small><b>{maxEnergy.toLocaleString("fa-IR")} <i>kWh/t</i></b><span>نیازمند بررسی علت</span></article>
      <article><small>مجموع توقف ثبت‌شده</small><b>{(totalDowntime/60).toFixed(1).replace(".", "٫")} <i>ساعت</i></b><span>{monthlyDowntimeEvents.length.toLocaleString("fa-IR")} رویداد ثبت‌شده</span></article>
    </div>
    <section className="panel month-chart-panel"><div className="panel-heading"><div><h3>روند تولید روزانه در ماه</h3><small>ستون‌ها تولید واقعی؛ خط افقی راهنمای هدف روزانه است</small></div><span className="chart-legend"><i/> تولید واقعی</span></div>
      <div className="month-bars">{monthlyPlantData.map(day=><div className="month-bar-col" key={day.day} title={day.dateLabel + ": " + day.productionTons + " تن"}><i className={day.productionTons < day.targetTons * .88 ? "month-bar low" : "month-bar"} style={{height:(day.productionTons/3200*100)+"%"}}/><small>{day.day % 5 === 0 || day.day === 1 ? day.day.toLocaleString("fa-IR") : ""}</small></div>)}</div>
    </section>
    <div className="monthly-lower">
      <section className="panel"><div className="panel-heading"><div><h3>هشدارهای ثبت‌شده</h3><small>آستانه‌ها در این نسخه فرضی و قابل تنظیم هستند</small></div><span className="alert-count">{simulatedAlarms.length.toLocaleString("fa-IR")} هشدار</span></div>
        {simulatedAlarms.map(a=><div className="month-alert" key={a.id}><span className={a.severity==="بحرانی"?"alert-symbol danger":a.severity==="بالا"?"alert-symbol caution":"alert-symbol info"}><AlertTriangle size={16}/></span><div><b>{a.equipment} • {a.severity}</b><small>{a.signal}</small><time>{a.time} | {a.state}</time></div></div>)}
      </section>
      <section className="panel"><div className="panel-heading"><div><h3>تحلیل هوشمند علت‌های احتمالی</h3><small>استنتاج قابل‌توضیح از داده‌های نمونه؛ نه تشخیص قطعی</small></div><span className="ai-tag">AI • آزمایشی</span></div>
        {aiDiagnosticCases.map((c,i)=><details className="diagnostic-card" key={c.equipment} open={i===0}><summary><b>{c.equipment}</b><span>اطمینان: {c.confidence}</span></summary><div><small>شواهد داده‌ای</small><p>{c.evidence}</p><small>علت‌های محتمل</small><p>{c.likelyCause}</p><small>پیشنهاد بررسی</small><p>{c.recommendation}</p><em>{c.safety}</em></div></details>)}
      </section>
    </div>
    <section className="panel month-downtime"><div className="panel-heading"><div><h3>دفتر ثبت توقفات ماهانه</h3><small>مدت، تجهیز، اثر تولید و اقدام اصلاحی</small></div><span className="alert-count">{monthlyDowntimeEvents.length.toLocaleString("fa-IR")} رویداد</span></div>
      <div className="downtime-table"><div className="downtime-row downtime-head"><span>روز / تجهیز</span><span>علت ثبت‌شده</span><span>مدت</span><span>اثر تولید</span><span>وضعیت</span></div>
      {monthlyDowntimeEvents.map(event=><details className="downtime-record" key={event.id}><summary className="downtime-row"><span><b>{event.dateLabel} • {event.equipment}</b><small>{event.startTime} | {event.area}</small></span><span><b>{event.category}</b><small>{event.cause}</small></span><span>{event.durationMinutes.toLocaleString("fa-IR")} دقیقه</span><span>{event.lostProductionTons.toLocaleString("fa-IR")} تن</span><span className={event.status==="رفع شده"?"resolved":"pending"}>{event.status}</span></summary><div className="downtime-action"><b>اقدام / پیگیری:</b> {event.action}<small>شناسه رویداد: {event.id}</small></div></details>)}</div>
    </section>
    <div className="manager-note"><b>توضیح داده:</b> تمام اعداد، آستانه‌ها، هشدارها و تحلیل‌ها ساختگی‌اند و فقط برای نمایش عملکرد سامانه استفاده می‌شوند. در اتصال واقعی، آستانه‌ها باید با مهندسی کارخانه و داده معتبر کالیبره شوند.</div>
  </section>;
}


  return <main className="app-shell">
    <aside className={menuOpen ? "sidebar open" : "sidebar"}>
      <div className="brand">
        <div className="brand-mark"><Factory size={23} /></div>
        <div><strong>CEMENT<span>IQ</span></strong><small>INTELLIGENCE PLATFORM</small></div>
        <button className="close-menu" onClick={() => setMenuOpen(false)} aria-label="بستن منو"><X size={18}/></button>
      </div>
      <div className="plant-select"><span className="plant-icon"><Factory size={18}/></span><div><small>کارخانه فعال</small><strong>{plant}</strong></div><ChevronDown size={16}/></div>
      <div className="nav-caption">فضای کاری</div>
      <nav>{navItems.map(({label, icon: Icon}) => <button key={label} onClick={() => setActive(label)} className={active === label ? "nav-item selected" : "nav-item"}><Icon size={18}/><span>{label}</span>{label === "توقفات" && <b className="nav-count">۳</b>}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="secure-box"><ShieldCheck size={18}/><div><b>اتصال امن</b><small>حالت پایش فقط‌خواندنی</small></div><span className="green-dot"/></div>
        <button className={active === "تنظیمات سامانه" ? "nav-item selected" : "nav-item"} onClick={() => setActive("تنظیمات سامانه")}><Settings2 size={18}/><span>تنظیمات سامانه</span></button>
        <div className="profile"><div className="avatar">مد</div><div><b>مدیر سامانه</b><small>دسترسی مدیریتی</small></div><MoreHorizontal size={19}/></div>
      </div>
    </aside>

    <section className="main-area">
      <header className="topbar">
        <div className="top-right"><button className="icon-btn mobile-menu" onClick={() => setMenuOpen(true)} aria-label="منو"><Menu/></button><div className="breadcrumb">سامانه هوشمند <span>/</span> <b>{active}</b></div></div>
        <div className="top-left"><div className="live-status"><i/> سیستم در حال پایش</div><button className="icon-btn" onClick={() => setNotice(!notice)} aria-label="اعلان‌ها"><Bell size={19}/><i className="notification-dot"/></button><button className="icon-btn" aria-label="جستجو"><Search size={19}/></button><div className="top-date"><CalendarDays size={16}/> پنجشنبه، ۲۰ آذر ۱۴۰۵</div></div>
      </header>

      <div className="content" data-active={active}>
        <div className="page-heading">
          <div><div className="eyebrow">داشبورد مدیریتی <span>•</span> نسخه آزمایشی</div><h1>{active === "نمای کلی" ? "نمای کلی عملکرد کارخانه" : active}</h1><p>وضعیت لحظه‌ای تولید، انرژی و عملکرد تجهیزات را در یک نگاه بررسی کنید.</p></div>
          <div className="heading-actions"><button className="outline-btn"><CalendarDays size={16}/>{period}<ChevronDown size={15}/></button><button className="primary-btn" onClick={() => setNotice(true)}> <Activity size={16}/> گزارش عملکرد</button></div>
        </div>

        <div className="demo-banner"><span className="demo-icon"><CircleHelp size={17}/></span><span><b>داده‌های نمایشی</b> — اعداد این نسخه آزمایشی هستند و هنوز به تجهیزات واقعی کارخانه متصل نشده‌اند.</span><button onClick={() => setNotice(false)} aria-label="بستن"><X size={16}/></button></div>

        {active === "نمای کلی" ? <section className="panel process-panel"><div className="panel-heading"><div><h3>شماتیک تعاملی خط تولید سیمان</h3><small>برای مشاهده اطلاعات هر بخش، روی آن کلیک کنید</small></div><span className="demo-tag">مدل فرایندی نمایشی</span></div><div className="factory-schematic-wrap">
  <div className="schematic-toolbar"><span><i className="schematic-live-dot"/> نقشه فرایندی کارخانه • نمای جانبی</span><small>برای مشاهده جزئیات، روی هر تجهیز در نقشه کلیک کنید</small></div>
  <div className="factory-schematic-scroll">
    <svg className="factory-schematic" viewBox="0 0 1240 440" role="img" aria-label="شماتیک تصویری خط تولید کارخانه سیمان از سنگ‌شکن تا بارگیری">
      <defs>
        <linearGradient id="plantSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#13263a"/><stop offset="1" stopColor="#0d1927"/></linearGradient>
        <linearGradient id="kilnMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8397a8"/><stop offset=".5" stopColor="#40566b"/><stop offset="1" stopColor="#26394c"/></linearGradient>
        <pattern id="groundGrid" width="32" height="22" patternUnits="userSpaceOnUse"><path d="M32 0H0V22" fill="none" stroke="#294057" strokeWidth=".7" opacity=".45"/></pattern>
      </defs>
      <rect x="0" y="0" width="1240" height="440" rx="14" fill="url(#plantSky)"/>
      <rect x="0" y="0" width="1240" height="440" rx="14" fill="url(#groundGrid)"/>
      <path d="M18 348H1222" stroke="#60778c" strokeWidth="2"/>
      <path d="M18 352H1222" stroke="#2d4358" strokeWidth="7" opacity=".65"/>
      <g className="schematic-flow-lines"><path d="M105 266L235 225L350 226L430 176L510 176L600 218L755 270L865 270L980 222L1100 222" fill="none" stroke="#e4a95c" strokeWidth="4" strokeDasharray="9 7" opacity=".8"/><path d="M105 266L235 225L350 226L430 176L510 176L600 218L755 270L865 270L980 222L1100 222" fill="none" stroke="#f7c77f" strokeWidth="1.5" opacity=".9"/></g>
      <g className="schematic-conveyor"><path d="M104 258L238 214L245 224L111 269Z" fill="#435b70" stroke="#8195a7"/><path d="M240 214L350 214L350 225L244 225Z" fill="#435b70" stroke="#8195a7"/><path d="M345 215L424 165L432 174L355 225Z" fill="#435b70" stroke="#8195a7"/><path d="M510 178L593 215L588 226L505 188Z" fill="#435b70" stroke="#8195a7"/><path d="M745 265L858 265L858 276L745 276Z" fill="#435b70" stroke="#8195a7"/><path d="M960 222L1080 222L1080 233L960 233Z" fill="#435b70" stroke="#8195a7"/></g>
      <g className={`svg-machine state-${equipmentStates.find(e=>e.name==="سنگ‌شکن")?.state ?? "running"} ${selectedProcess==="سنگ‌شکن"?"is-selected":""}`} role="button" tabIndex={0} onClick={()=>setSelectedProcess("سنگ‌شکن")} onKeyDown={e=>e.key==="Enter"&&setSelectedProcess("سنگ‌شکن")}>
        <path d="M42 270L56 190H150L166 270Z" fill="#344c60" stroke="#9aafc0" strokeWidth="2"/><path d="M58 190L80 157H130L150 190Z" fill="#526b80" stroke="#a8bac9"/><path d="M73 198L91 244L111 198L130 244" fill="none" stroke="#d0a56e" strokeWidth="5"/><path d="M50 270H164M68 270V344M145 270V344" stroke="#8297a9" strokeWidth="5"/><text x="105" y="130" textAnchor="middle">سنگ‌شکن</text><text x="105" y="145" textAnchor="middle" className="svg-subtitle">CRUSHER</text>
      </g>
      <g className={`svg-machine state-${equipmentStates.find(e=>e.name==="آسیاب مواد")?.state ?? "running"} ${selectedProcess==="آسیاب مواد"?"is-selected":""}`} role="button" tabIndex={0} onClick={()=>setSelectedProcess("آسیاب مواد")} onKeyDown={e=>e.key==="Enter"&&setSelectedProcess("آسیاب مواد")}>
        <rect x="247" y="184" width="112" height="92" rx="8" fill="#344c60" stroke="#9aafc0" strokeWidth="2"/><path d="M260 184V166H346V184M270 276V344M338 276V344" stroke="#8297a9" strokeWidth="5"/><circle cx="303" cy="228" r="31" fill="#1b2c3d" stroke="#b1c0cc" strokeWidth="5"/><path d="M280 228H326M303 205V251" stroke="#8297a9" strokeWidth="5"/><text x="303" y="145" textAnchor="middle">آسیاب مواد</text><text x="303" y="159" textAnchor="middle" className="svg-subtitle">RAW MILL</text>
      </g>
      <g className={`svg-machine state-${equipmentStates.find(e=>e.name==="پیش‌گرمکن")?.state ?? "running"} ${selectedProcess==="پیش‌گرمکن"?"is-selected":""}`} role="button" tabIndex={0} onClick={()=>setSelectedProcess("پیش‌گرمکن")} onKeyDown={e=>e.key==="Enter"&&setSelectedProcess("پیش‌گرمکن")}>
        <path d="M420 344V124H510V344M430 124V105H500V124" fill="#344c60" stroke="#9aafc0" strokeWidth="2"/><path d="M430 165H500M430 210H500M430 255H500M430 300H500" stroke="#8ca1b3" strokeWidth="3"/><path d="M438 165L492 210L438 255L492 300" fill="none" stroke="#d09c61" strokeWidth="4"/><path d="M447 105V65H482V105" fill="#40596e" stroke="#9aafc0" strokeWidth="2"/><text x="465" y="42" textAnchor="middle">پیش‌گرمکن</text><text x="465" y="56" textAnchor="middle" className="svg-subtitle">PREHEATER</text>
      </g>
      <g className={`svg-machine state-${equipmentStates.find(e=>e.name==="کوره دوار")?.state ?? "running"} ${selectedProcess==="کوره دوار"?"is-selected":""}`} role="button" tabIndex={0} onClick={()=>setSelectedProcess("کوره دوار")} onKeyDown={e=>e.key==="Enter"&&setSelectedProcess("کوره دوار")}>
        <path d="M525 216L735 270L724 303L514 249Z" fill="url(#kilnMetal)" stroke="#b1c0cc" strokeWidth="2"/><path d="M540 220L530 255M710 265L700 300" stroke="#d1a16a" strokeWidth="8"/><path d="M577 231L567 266M663 253L653 288" stroke="#273d50" strokeWidth="7"/><path d="M608 243L628 248" stroke="#f3a34f" strokeWidth="7"/><path d="M724 270L748 255L756 272L740 294" fill="#d58c45" opacity=".9"/><text x="626" y="190" textAnchor="middle">کوره دوار</text><text x="626" y="204" textAnchor="middle" className="svg-subtitle">ROTARY KILN</text>
      </g>
      <g className={`svg-machine state-${equipmentStates.find(e=>e.name==="خنک‌کن کلینکر")?.state ?? "running"} ${selectedProcess==="خنک‌کن کلینکر"?"is-selected":""}`} role="button" tabIndex={0} onClick={()=>setSelectedProcess("خنک‌کن کلینکر")} onKeyDown={e=>e.key==="Enter"&&setSelectedProcess("خنک‌کن کلینکر")}>
        <path d="M754 252H860L884 286H754Z" fill="#344c60" stroke="#9aafc0" strokeWidth="2"/><path d="M765 286V344M870 286V344" stroke="#8297a9" strokeWidth="5"/><path d="M770 263L785 278L800 263L815 278L830 263L845 278L860 263" fill="none" stroke="#d3a36a" strokeWidth="4"/><path d="M785 252V232M815 252V232M845 252V232" stroke="#8da3b5" strokeWidth="3"/><text x="815" y="205" textAnchor="middle">خنک‌کن کلینکر</text><text x="815" y="219" textAnchor="middle" className="svg-subtitle">CLINKER COOLER</text>
      </g>
      <g className={`svg-machine state-${equipmentStates.find(e=>e.name==="آسیاب سیمان")?.state ?? "running"} ${selectedProcess==="آسیاب سیمان"?"is-selected":""}`} role="button" tabIndex={0} onClick={()=>setSelectedProcess("آسیاب سیمان")} onKeyDown={e=>e.key==="Enter"&&setSelectedProcess("آسیاب سیمان")}>
        <rect x="940" y="168" width="112" height="108" rx="9" fill="#344c60" stroke="#9aafc0" strokeWidth="2"/><circle cx="996" cy="221" r="34" fill="#1b2c3d" stroke="#b1c0cc" strokeWidth="5"/><path d="M972 221H1020M996 197V245" stroke="#8297a9" strokeWidth="5"/><path d="M954 276V344M1038 276V344" stroke="#8297a9" strokeWidth="5"/><text x="996" y="130" textAnchor="middle">آسیاب سیمان</text><text x="996" y="144" textAnchor="middle" className="svg-subtitle">CEMENT MILL</text>
      </g>
      <g className={`svg-machine state-${equipmentStates.find(e=>e.name==="سیلو و بارگیری")?.state ?? "running"} ${selectedProcess==="سیلو و بارگیری"?"is-selected":""}`} role="button" tabIndex={0} onClick={()=>setSelectedProcess("سیلو و بارگیری")} onKeyDown={e=>e.key==="Enter"&&setSelectedProcess("سیلو و بارگیری")}>
        <path d="M1090 185Q1090 160 1120 160H1154Q1184 160 1184 185V325H1090Z" fill="#40596e" stroke="#a8bac9" strokeWidth="2"/><ellipse cx="1137" cy="185" rx="47" ry="15" fill="#60788c" stroke="#a8bac9" strokeWidth="2"/><path d="M1090 325H1184M1110 325V344M1165 325V344M1110 220H1165" stroke="#8297a9" strokeWidth="4"/><path d="M1128 325V350H1145V325" fill="#d1a16a"/><text x="1137" y="125" textAnchor="middle">سیلو و بارگیری</text><text x="1137" y="139" textAnchor="middle" className="svg-subtitle">SILOS & DISPATCH</text>
        <g transform="translate(1078 352)"><rect x="0" y="0" width="105" height="35" rx="5" fill="#526b80" stroke="#a8bac9"/><rect x="12" y="8" width="37" height="17" fill="#8da3b5"/><circle cx="22" cy="37" r="7" fill="#172536" stroke="#a8bac9" strokeWidth="2"/><circle cx="82" cy="37" r="7" fill="#172536" stroke="#a8bac9" strokeWidth="2"/><text x="53" y="-8" textAnchor="middle" className="svg-subtitle">TRUCK</text></g>
      </g>
      <g className="svg-utility"><path d="M175 340V300H205V340M185 300V286H195V300" fill="none" stroke="#587086" strokeWidth="4"/><path d="M875 340V310H910V340" fill="none" stroke="#587086" strokeWidth="4"/><path d="M900 310V280H920V310" fill="none" stroke="#587086" strokeWidth="4"/></g>
      <g className="svg-flow-labels"><text x="185" y="295">خوراک سنگ</text><text x="385" y="245">مواد خام</text><text x="555" y="330">خوراک کوره</text><text x="895" y="295">کلینکر</text><text x="1065" y="260">سیمان</text></g>
      <g className="svg-ground-label"><text x="620" y="414" textAnchor="middle">مسیر مواد در خط تولید • شماتیک مفهومی و غیرمقیاس</text></g>
    </svg>
  </div>
  <div className="schematic-status-strip">{equipmentStates.map(item=><button key={item.name} onClick={()=>setSelectedProcess(item.name)} className={selectedProcess===item.name?"selected":""}><i className={item.state}/><span>{item.name}</span><b>{item.label}</b></button>)}</div>
</div><div className="process-detail"><div><span className="detail-kicker">اطلاعات بخش انتخاب‌شده</span><h4>{selectedProcess}</h4><p>{processInfo[selectedProcess].desc}</p></div><div className="process-metrics">{processInfo[selectedProcess].metrics.map(x=><span key={x}>{x}</span>)}</div></div>{equipmentLifecycle.filter(item=>item.equipment===selectedProcess).map(item=><div className="equipment-lifecycle" key={item.workOrder}><div className="lifecycle-head"><b>تاریخچه وضعیت تجهیز</b><span className={`lifecycle-state ${item.status}`}>{item.statusLabel}</span></div><div className="lifecycle-meta"><span>آخرین تغییر: {item.lastChange}</span><span>توقف ماه: {item.downtimeHoursThisMonth.toLocaleString("fa-IR")} ساعت</span><span>دستورکار: {item.workOrder}</span><span>مسئول پیگیری: {item.responsibleTeam}</span></div><div className="lifecycle-timeline">{item.history.map(event=><div className="lifecycle-event" key={event.time}><i/><div><b>{event.event}</b><time>{event.time}</time><p>{event.detail}</p></div></div>)}</div></div>)}<div className="process-legend"><span><i className="legend-green"/> در حال کار</span><span><i className="legend-red"/> متوقف</span><span><i className="legend-orange"/> تعمیرات</span></div><div className="process-note">رنگ تجهیز وضعیت ثبت‌شده در سناریوی نمونه را نشان می‌دهد. زمان‌ها و وضعیت‌ها واقعی نیستند و هنوز به PLC/SCADA متصل نشده‌اند.</div></section> : <section className="panel module-panel"><div className="panel-heading"><div><h3>ماژول {active}</h3><small>نمای آزمایشی اطلاعات و شاخص‌های این بخش</small></div><span className="demo-tag">داده نمایشی</span></div><div className="module-intro">این صفحه برای توسعه ماژول {active} آماده شده است. در نسخه بعدی، فیلترهای زمانی، جزئیات تجهیز، روندها و گزارش‌های تخصصی این بخش تکمیل می‌شوند.</div><div className="module-cards"><article><small>وضعیت فعلی</small><b>پایش آزمایشی</b><span>داده واقعی متصل نیست</span></article><article><small>آخرین بروزرسانی نمونه</small><b>۱۴:۳۵</b><span>زمان نمایشی</span></article><article><small>منبع داده موردنیاز</small><b>PLC / SCADA</b><span>به‌همراه سامانه‌های مرتبط</span></article></div><button className="outline-btn back-overview" onClick={()=>setActive("نمای کلی")}>بازگشت به نمای کلی</button></section>}
        <div className="overview-only">\n        <MonthlyOperations />
        <div className="section-title"><div><h2>شاخص‌های کلیدی عملکرد</h2><small>خلاصه وضعیت کارخانه در بازه انتخاب‌شده</small></div><button className="text-btn" onClick={()=>setActive("گزارش‌ها")}>مشاهده همه شاخص‌ها <ArrowDownLeft size={15}/></button></div>
        <div className="kpi-grid">
          <article className="kpi-card"><div className="kpi-top"><span className="kpi-icon orange"><Factory size={19}/></span><span className="trend positive"><ArrowUpLeft size={14}/> ۸.۲٪</span></div><div className="kpi-label">تولید امروز</div><div className="kpi-value">۲,۸۴۰ <small>تن</small></div><div className="kpi-foot"><span>هدف روزانه: ۳,۲۰۰ تن</span><div className="progress"><i style={{width:"88%"}}/></div></div><Sparkline values={production} color="#f29a4a"/></article>
          <article className="kpi-card"><div className="kpi-top"><span className="kpi-icon blue"><Zap size={19}/></span><span className="trend positive"><ArrowDownLeft size={14}/> ۳.۱٪</span></div><div className="kpi-label">مصرف ویژه برق</div><div className="kpi-value">۹۲.۴ <small>kWh/t</small></div><div className="kpi-foot"><span>هدف: کمتر از ۹۵</span><div className="progress blue-progress"><i style={{width:"76%"}}/></div></div><Sparkline values={energy} color="#5aa9e6"/></article>
          <article className="kpi-card"><div className="kpi-top"><span className="kpi-icon green"><Gauge size={19}/></span><span className="trend positive"><ArrowUpLeft size={14}/> ۲.۴٪</span></div><div className="kpi-label">آمادگی تجهیزات (Availability)</div><div className="kpi-value">۹۱.۸ <small>٪</small></div><div className="kpi-foot"><span>هدف: ۹۰٪</span><div className="progress green-progress"><i style={{width:"92%"}}/></div></div><Sparkline values={[45,50,48,62,60,66,72,68,80,76,88,92]} color="#43bf91"/></article>
          <article className="kpi-card"><div className="kpi-top"><span className="kpi-icon purple"><Package size={19}/></span><span className="trend negative"><ArrowDownLeft size={14}/> ۱.۶٪</span></div><div className="kpi-label">تولید کلینکر</div><div className="kpi-value">۲,۱۶۰ <small>تن</small></div><div className="kpi-foot"><span>هدف روزانه: ۲,۴۰۰ تن</span><div className="progress purple-progress"><i style={{width:"90%"}}/></div></div><Sparkline values={[42,48,55,52,66,62,72,70,78,84,82,90]} color="#a58be8"/></article>
        </div>

        <div className="middle-grid">
          <section className="panel production-panel"><div className="panel-heading"><div><h3>روند تولید سیمان</h3><small>میزان تولید در ساعات شبانه‌روز</small></div><div className="legend"><i/> تولید واقعی <i className="legend-muted"/> ظرفیت برنامه‌ریزی</div><button className="dots"><MoreHorizontal/></button></div><div className="chart-summary"><strong>۲,۸۴۰ <small>تن</small></strong><span className="trend positive">۸.۲٪+ نسبت به روز قبل</span></div><ProductionChart/><div className="chart-foot"><span>واحد اندازه‌گیری: تن</span><span>آخرین بروزرسانی: ۱۴:۳۵</span></div></section>
          <section className="panel energy-panel"><div className="panel-heading"><div><h3>وضعیت مصرف انرژی</h3><small>مصرف برق به تفکیک بخش</small></div><button className="dots"><MoreHorizontal/></button></div><div className="energy-total"><strong>۲۶۲,۴۵۰</strong><small>کیلووات ساعت</small><span className="trend positive"><ArrowDownLeft size={14}/> ۳.۱٪ کمتر از دیروز</span></div><div className="energy-list"><div><span className="energy-name"><i className="energy-dot e1"/> آسیاب مواد</span><b>۳۸٪</b><div className="energy-track"><i style={{width:"38%"}}/></div></div><div><span className="energy-name"><i className="energy-dot e2"/> کوره</span><b>۳۲٪</b><div className="energy-track"><i style={{width:"32%"}}/></div></div><div><span className="energy-name"><i className="energy-dot e3"/> آسیاب سیمان</span><b>۲۱٪</b><div className="energy-track"><i style={{width:"21%"}}/></div></div><div><span className="energy-name"><i className="energy-dot e4"/> سایر بخش‌ها</span><b>۹٪</b><div className="energy-track"><i style={{width:"9%"}}/></div></div></div></section>
        </div>

        <div className="bottom-grid">
          <section className="panel equipment-panel"><div className="panel-heading"><div><h3>وضعیت تجهیزات کلیدی</h3><small>نمای کلی وضعیت عملیاتی خطوط اصلی</small></div><button className="text-btn">جزئیات تجهیزات <ArrowDownLeft size={14}/></button></div><div className="equipment-table"><div className="table-row table-head"><span>تجهیز</span><span>وضعیت</span><span>بار عملیاتی</span><span>دمای کاری</span></div><div className="table-row"><b><span className="machine-icon"><Waves size={16}/></span> آسیاب مواد ۱</b><span className="status running"><i/> در حال کار</span><span>۸۶٪</span><span>۷۲°C</span></div><div className="table-row"><b><span className="machine-icon"><Thermometer size={16}/></span> کوره دوار</b><span className="status running"><i/> در حال کار</span><span>۹۲٪</span><span>۸۶۵°C</span></div><div className="table-row"><b><span className="machine-icon"><Bolt size={16}/></span> آسیاب سیمان ۲</b><span className="status warning"><i/> هشدار</span><span>۷۸٪</span><span>۸۱°C</span></div><div className="table-row"><b><span className="machine-icon"><Activity size={16}/></span> فن ID کوره</b><span className="status running"><i/> در حال کار</span><span>۶۹٪</span><span>۶۴°C</span></div></div></section>
          <section className="panel alerts-panel"><div className="panel-heading"><div><h3>هشدارها و رویدادها</h3><small>موارد نیازمند بررسی</small></div><span className="alert-count">۳ مورد</span></div><div className="alert-item"><span className="alert-symbol danger"><AlertTriangle size={17}/></span><div><b>افزایش دمای آسیاب سیمان ۲</b><small>دمای یاتاقان بالاتر از محدوده نرمال</small><time>۱۴:۲۲ • ۱۳ دقیقه قبل</time></div><span className="severity high">زیاد</span></div><div className="alert-item"><span className="alert-symbol caution"><Zap size={17}/></span><div><b>افزایش مصرف برق خط ۱</b><small>مصرف بالاتر از میانگین هفتگی</small><time>۱۳:۵۰ • ۴۵ دقیقه قبل</time></div><span className="severity medium">متوسط</span></div><div className="alert-item"><span className="alert-symbol info"><CheckCircle2 size={17}/></span><div><b>بازگشت فن خنک‌کننده به مدار</b><small>وضعیت تجهیز به حالت عادی بازگشت</small><time>۱۲:۴۰ • ۱ ساعت قبل</time></div><span className="severity low">اطلاع</span></div></section>
        </div>
        </div>
        <footer className="footer"><span>© ۲۰۲۶ CementIQ — سامانه هوشمند مدیریت کارخانه سیمان</span><span><i/> تمام داده‌ها در این نسخه آزمایشی هستند</span></footer>
      </div>
    </section>
    {notice && <div className="toast"><CheckCircle2 size={18}/> این بخش در نسخه نمایشی آماده‌سازی شده است.<button onClick={() => setNotice(false)}><X size={15}/></button></div>}
  </main>;
}