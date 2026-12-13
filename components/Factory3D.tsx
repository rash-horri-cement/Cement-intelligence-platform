"use client";

import type { ReactNode } from "react";

type Equipment = { name: string; state: string; label: string };
type Props = { equipmentStates: Equipment[]; selectedDetails?: ReactNode; monitoringMode?: boolean; selected: string; onSelect: (name: string) => void; onOpenEquipment: (name: string) => void; onOpenStatus: () => void };

const equipmentVisuals = [
  { key: "سنگ‌شکن", title: "سنگ‌شکن", value: "—", line1: "72 t/h", line2: "42 °C", x: "7%", y: "23%" },
  { key: "آسیاب مواد", title: "آسیاب مواد", value: "—", line1: "68 t/h", line2: "42 °C", x: "22%", y: "12%" },
  { key: "پیش‌گرمکن", title: "برج پیش‌گرمکن", value: "—", line1: "730 °C", line2: "پایداری فرایند", x: "42%", y: "11%" },
  { key: "کوره دوار", title: "کوره دوار", value: "—", line1: "1,420 °C", line2: "نیازمند پایش", x: "58%", y: "31%" },
  { key: "خنک‌کن کلینکر", title: "خنک‌کن کلینکر", value: "—", line1: "280 °C", line2: "آمادگی عملیاتی", x: "74%", y: "34%" },
  { key: "آسیاب سیمان", title: "آسیاب سیمان", value: "—", line1: "72 t/h", line2: "45 °C", x: "25%", y: "68%" },
  { key: "سیلو و بارگیری", title: "بارگیری و ارسال", value: "—", line1: "220 t/h", line2: "بارگیری فعال", x: "80%", y: "69%" }
];

type MiniTrendProps = { values: number[]; target: number[]; min: number; max: number; color: string; unit: string };
function MiniTrend({values,target,min,max,color,unit}:MiniTrendProps) {
  const x=(i:number)=>34+i*(300/Math.max(1,values.length-1));
  const y=(v:number)=>10+(max-v)/(max-min)*72;
  const path=(arr:number[])=>arr.map((v,i)=>`${i===0?"M":"L"}${x(i)} ${y(v)}`).join(" ");
  const fmt=(v:number)=>v.toLocaleString("fa-IR",{maximumFractionDigits:1});
  const ticks=Array.from({length:5},(_,i)=>max-(max-min)*i/4);
  return <svg viewBox="0 0 360 112" preserveAspectRatio="none" role="img" aria-label={`نمودار روند با مقیاس ${fmt(min)} تا ${fmt(max)} ${unit}`}>
    {ticks.map((v,i)=><g key={i}><line x1="34" x2="338" y1={10+i*18} y2={10+i*18} stroke="rgba(174,207,229,.2)" strokeWidth="1"/><text x="28" y={13+i*18} textAnchor="end" fill="#b8cede" fontSize="9">{fmt(v)}</text></g>)}
    <path d={path(target)} fill="none" stroke="#22e3a1" strokeWidth="1.8" strokeDasharray="5 4"/>
    <path d={path(values)} fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>
    {values.map((v,i)=>(i%3===0||i===values.length-1)?<g key={i}><circle cx={x(i)} cy={y(v)} r="2.5" fill={color}/><text x={x(i)} y={Math.max(9,y(v)-6)} textAnchor="middle" fill="#f3f8fc" fontSize="8" fontWeight="700">{fmt(v)}</text></g>:null)}
  </svg>;
}

function Sparkline({ color = "#11c9f5" }: { color?: string }) {
  return <svg className="factory2d-spark" viewBox="0 0 90 25" preserveAspectRatio="none" aria-hidden="true"><path d="M1 21 L10 16 L18 18 L27 10 L36 14 L45 8 L54 12 L63 5 L72 9 L81 2 L89 5" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function Factory2DView({ equipmentStates, selectedDetails, monitoringMode, selected, onSelect, onOpenEquipment, onOpenStatus }: Props) {
  const factoryImageSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/photo_5832275476272058866_y.jpg`;
  const stateFor = (name: string) => equipmentStates.find(e => e.name === name);
  const stopped = equipmentStates.filter(e => e.state === "stopped").length;
  const maintenance = equipmentStates.filter(e => e.state === "maintenance").length;
  const running = equipmentStates.filter(e => e.state === "running").length;
  const unknown = equipmentStates.length - running - stopped - maintenance;
  const overall = stopped > 0 ? "هشدار عملیاتی" : maintenance > 0 ? "عملیات با محدودیت" : unknown > 0 ? "داده ناقص" : "عملیات عادی";
  const readinessFor = (name: string) => stateFor(name)?.state === "running" ? 100 : 0;
  // Demo proxy: share of monitored equipment currently marked as running; not time-based availability.
  const readinessPct = equipmentStates.length ? Math.round((running / equipmentStates.length) * 100) : 0;
  const gaugePct = Math.max(0, Math.min(100, readinessPct));
  const stoppedPct = equipmentStates.length ? Math.round(stopped / equipmentStates.length * 100) : 0;
  const maintenancePct = equipmentStates.length ? Math.round(maintenance / equipmentStates.length * 100) : 0;
  return <div className={monitoringMode ? "factory2d-dashboard factory2d-monitoring-mode" : "factory2d-dashboard"}>
    <div className="factory2d-plant-scroll" role="region" aria-label="شماتیک کارخانه؛ برای دیدن بخش‌های دیگر به چپ و راست پیمایش کنید" tabIndex={0}>
    <div className="factory2d-plant">
      <img src={factoryImageSrc} alt="نمای پانورامای کارخانه سیمان" />
      <div className="factory2d-image-shade"/>
      {equipmentVisuals.map((v) => {
        const state = stateFor(v.key);
        const status = state?.state ?? "unknown";
        const statusText = status === "stopped" ? "متوقف" : status === "maintenance" ? "تعمیرات" : status === "running" ? "در حال کار" : "داده نامشخص";
        const tone = status === "stopped" ? "stopped" : status === "maintenance" ? "standby" : "running";
        const readiness = status === "running" ? 100 : status === "stopped" || status === "maintenance" ? 0 : null;
        const signalColor = status === "stopped" ? "#ff5966" : status === "maintenance" ? "#ffc34d" : status === "running" ? "#10d5ff" : "#9aa9b7";
        return <button key={v.key} className={`factory2d-hotspot ${tone} ${selected === v.key ? "selected" : ""}`} style={{left:v.x,top:v.y}} disabled={!!monitoringMode} tabIndex={monitoringMode ? -1 : 0} onClick={()=>onSelect(v.key)} onDoubleClick={()=>onOpenEquipment(v.key)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onOpenEquipment(v.key);}}} aria-label={`وضعیت ${v.key}: ${statusText}؛ برای انتخاب یک‌بار و برای ورود به جزئیات دوبار کلیک کنید`}>
          <strong><i/>{v.title}</strong><b>{readiness===null?"—":readiness.toLocaleString("fa-IR")+"٪"}</b><small>آمادگی بر اساس وضعیت ثبت‌شده</small><small>{statusText} • {v.line1}</small><Sparkline color={signalColor}/>
        </button>;
      })}
      <button type="button" className="factory2d-status" disabled={!!monitoringMode} tabIndex={monitoringMode ? -1 : 0} onClick={onOpenStatus} aria-label="ورود به تب وضعیت کارخانه">
        <b>وضعیت کارخانه</b><strong className={stopped ? "has-stop" : ""}><i/>{overall}</strong>
        <small>وضعیت ثبت‌شده در سناریوی نمایشی</small>
        <div><span className="running-dot"/> در حال کار <b>{running}</b></div>
        <div><span className="standby-dot"/> آماده‌به‌کار / تعمیرات <b>{maintenance}</b></div>
        <div><span className="stopped-dot"/> متوقف <b>{stopped}</b></div>
      </button>
    </div>
    </div>
    {selectedDetails}
    <div className="factory2d-bottom">
      <section><b>روند تولید امروز</b><small>عملکرد واقعی ━ برنامه ┄</small><div className="factory2d-chart-values"><span>مقدار فعلی: <strong>۲٬۸۴۰ تن</strong></span><span>برنامه: <strong>۳٬۲۰۰ تن</strong></span></div><MiniTrend values={[1680,1920,1840,2200,2140,2360,2280,2520,2440,2700,2580,2840]} target={[1800,1920,2040,2160,2280,2400,2520,2640,2760,2880,3000,3200]} min={0} max={3600} color="#12d9f4" unit="تن"/><footer>00:00　 04:00　 08:00　 12:00　 16:00　 20:00</footer></section>
      <section><b>مصرف انرژی</b><small>واقعی ━ هدف ┄</small><div className="factory2d-chart-values"><span>مصرف فعلی: <strong>۹۲٫۴ kWh/t</strong></span><span>هدف: <strong>۹۵ kWh/t</strong></span></div><MiniTrend values={[98,96,97,95,96,94,95,93,94,91,92,92.4]} target={Array(12).fill(95)} min={85} max={105} color="#42e77b" unit="kWh/t"/><footer>00:00　 04:00　 08:00　 12:00　 16:00　 20:00</footer></section>
      <section className="factory2d-gauge"><b>آمادگی تجهیزات</b><div className="factory2d-gauge-ring" role="progressbar" aria-label="سهم تجهیزات در حال کار در داده نمایشی" aria-valuemin={0} aria-valuemax={100} aria-valuenow={gaugePct} style={{background:`radial-gradient(circle,#062044 56%,transparent 58%),conic-gradient(from -90deg,#20dcae 0 ${gaugePct}%,#284b6a ${gaugePct}% 100%)`}}><strong>{gaugePct.toLocaleString("fa-IR")}٪</strong></div><div className="factory2d-readiness-track"><i style={{width:`${gaugePct}%`}}/></div><div className="factory2d-gauge-legend"><span><i className="running-dot"/> فعال: {running.toLocaleString("fa-IR")}</span><span><i className="stopped-dot"/> متوقف: {stopped.toLocaleString("fa-IR")} ({stoppedPct.toLocaleString("fa-IR")}٪)</span><span><i className="standby-dot"/> تعمیرات: {maintenance.toLocaleString("fa-IR")} ({maintenancePct.toLocaleString("fa-IR")}٪)</span>{unknown > 0 && <span>نامشخص: {unknown.toLocaleString("fa-IR")}</span>}</div><small>سهم تجهیزات در حال کار از کل تجهیزات پایش‌شده؛ شاخص نمایشی و مبتنی بر تعداد است، نه ساعات کارکرد.</small></section>
      <section className="factory2d-events"><b>وضعیت جاری واحدهای خط</b>{equipmentStates.map((item)=><p key={item.name}><i className={item.state==="stopped"?"stopped-dot":item.state==="maintenance"?"standby-dot":"running-dot"}/> {item.name} • {item.label}</p>)}</section>
    </div>
    <div className="factory2d-note">نمای تصویری دوبعدی • درصد آمادگی فعلاً نمایشی و بر اساس وضعیت ثبت‌شده است؛ محاسبه واقعی پس از دریافت ساعات کارکرد و توقف انجام می‌شود.</div>
  </div>;
}


export default function Factory3D(props: Props) {
  // نمای سه‌بعدی موقتاً از رابط کاربری غیرفعال است؛ پیاده‌سازی برای استفاده بعدی حفظ شده است.
  return <div className="factory-view-shell"><Factory2DView {...props}/></div>;
}
