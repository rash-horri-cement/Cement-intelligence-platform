"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { downtimeEvents, weeklyManagement, weeklyPlantData, monthlyPlantData, monthlyDowntimeEvents, simulatedAlarms, aiDiagnosticCases, equipmentStates, equipmentLifecycle } from "../lib/dashboard-data";
import { analyzePlantSnapshot } from "../lib/ai-engine";
import RawMaterialDashboard from "../components/RawMaterialDashboard";
import Factory3D from "../components/Factory3D";
import { kpiCatalog } from "../lib/kpi-catalog";
import { getPlantById, plantRegistry } from "../lib/plant-registry";
import { canAccessPlant, demoUsers, getRoleTitle, hasPermission, roleDefinitions, type AccessRole, type Permission } from "../lib/access-control";
import {
  Activity, AlertTriangle, ArrowDownLeft, ArrowUpLeft, Bell, Bolt,
  CalendarDays, CheckCircle2, ChevronDown, CircleHelp, ClipboardList,
  Factory, Gauge, LayoutDashboard, Menu, MoreHorizontal, Package, BrainCircuit, Wrench, BookOpen, Users,
  Search, Settings2, ShieldCheck, Thermometer, Truck, Waves, X,
  Zap, Orbit, Monitor, Clock3, Maximize2, Minimize2
} from "lucide-react";

const navItems = [
  { label: "نمای کلی", icon: LayoutDashboard },
  { label: "وضعیت کارخانه", icon: Activity },
  { label: "تولید", icon: Factory },
  { label: "پیش‌بینی تولید", icon: Activity },
  { label: "مرکز هشدارهای هوشمند", icon: Bell },
  { label: "مواد اولیه و موجودی انبار", icon: Package },
  { label: "محصولات و موجودی محصول", icon: Package },
  { label: "انرژی", icon: Zap },
  { label: "تجهیزات", icon: Gauge },
  { label: "نگهداری و تعمیرات", icon: Wrench },
  { label: "تحلیل هوشمند", icon: BrainCircuit },
  { label: "فرهنگ شاخص‌ها", icon: BookOpen },
  { label: "توقفات", icon: AlertTriangle },
  { label: "عملکرد شیفت‌ها", icon: Activity },
  { label: "تحلیل شیفت و توقف", icon: AlertTriangle },
  { label: "کیفیت محصول", icon: ShieldCheck },
  { label: "بارگیری و ارسال", icon: Truck },
  { label: "گزارش‌ها", icon: ClipboardList },
  { label: "گزارش برای دکتر عبیات", icon: ClipboardList },
  { label: "کاربران و دسترسی", icon: Users }
];

const sectionPermissions: Record<string, Permission> = {
  "نمای کلی": "view_reports",
  "وضعیت کارخانه": "view_reports",
  "تولید": "view_production",
  "پیش‌بینی تولید": "view_production",
  "مرکز هشدارهای هوشمند": "view_reports",
  "مواد اولیه و موجودی انبار": "view_production",
  "محصولات و موجودی محصول": "view_production",
  "انرژی": "view_energy",
  "تجهیزات": "manage_maintenance",
  "نگهداری و تعمیرات": "manage_maintenance",
  "تحلیل هوشمند": "view_reports",
  "فرهنگ شاخص‌ها": "view_reports",
  "توقفات": "manage_maintenance",
  "عملکرد شیفت‌ها": "view_production",
  "تحلیل شیفت و توقف": "view_reports",
  "کیفیت محصول": "view_quality",
  "بارگیری و ارسال": "view_production",
  "گزارش‌ها": "view_reports",
  "گزارش برای دکتر عبیات": "view_reports",
  "کاربران و دسترسی": "manage_users",
  "تنظیمات سامانه": "manage_integrations",
  "جزئیات روزانه": "view_reports"
};

function canAccessSection(role: AccessRole, section: string, customPermissions?: Permission[]): boolean {
  const required=sectionPermissions[section] ?? "view_reports";
  return Array.isArray(customPermissions) ? customPermissions.includes(required) : hasPermission(role,required);
}

const latestDemoDay = monthlyPlantData[monthlyPlantData.length - 1];
const previousDemoDay = monthlyPlantData[monthlyPlantData.length - 2];
const demoChange = (current: number, previous: number) => previous ? ((current - previous) / previous) * 100 : 0;
const demoFmt = (value: number, digits = 0) => value.toLocaleString("fa-IR", { maximumFractionDigits: digits });
const productionChange = demoChange(latestDemoDay.productionTons, previousDemoDay.productionTons);
const energyChange = demoChange(latestDemoDay.electricityKwhPerTon, previousDemoDay.electricityKwhPerTon);
const availabilityChange = demoChange(latestDemoDay.availabilityPct, previousDemoDay.availabilityPct);
const clinkerChange = demoChange(latestDemoDay.clinkerTons, previousDemoDay.clinkerTons);
const productionTrend = monthlyPlantData.slice(-12).map(day => day.productionTons);
const energyTrend = monthlyPlantData.slice(-12).map(day => day.electricityKwhPerTon);
const availabilityTrend = monthlyPlantData.slice(-12).map(day => day.availabilityPct);
const clinkerTrend = monthlyPlantData.slice(-12).map(day => day.clinkerTons);

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const [selected,setSelected]=useState(Math.max(0,values.length-1));
  const current=values[Math.min(selected,Math.max(0,values.length-1))]??0;
  const max=Math.max(1,...values);
  return <div className="sparkline" style={{height:54,display:"flex",alignItems:"end",gap:3,padding:"5px 0",overflowX:"auto"}} role="group" aria-label="نقاط روند نمایشی؛ انتخاب هر ستون مقدار شاخص نمونه را نشان می‌دهد">
    {values.map((v,i)=><button type="button" key={i} onClick={()=>setSelected(i)} title={`نقطه ${i+1}: ${v}`} aria-label={`نقطه ${i+1}، مقدار شاخص نمونه ${v}`} style={{flex:"1 0 5px",height:"100%",display:"flex",alignItems:"end",padding:0,border:0,background:"transparent",cursor:"pointer",minWidth:5}}>
      <span style={{display:"block",width:"100%",height:Math.max(4,v/max*42),background:i===selected?color:"#71879a",borderRadius:"3px 3px 0 0",opacity:i===selected?1:.65,outline:i===selected?"1px solid #f4c27c":"none"}}/>
    </button>)}
    <span style={{fontSize:10,color:"#9fb2c2",whiteSpace:"nowrap",paddingInlineStart:5,alignSelf:"center"}}>نقطه {selected+1}: {current} • شاخص نمونه</span>
  </div>;
}

type InteractiveChartPoint={label:string;value:number;unit:string;target?:number;detail?:string;day?:number};
function InteractiveBarChart({points,title,compact=false,onPointOpen}:{points:InteractiveChartPoint[];title:string;compact?:boolean;onPointOpen?:(point:InteractiveChartPoint)=>void}) {
  const [selected,setSelected]=useState(Math.max(0,points.length-1));
  const lastTap=useRef<{index:number;time:number}|null>(null);
  const max=Math.max(1,...points.flatMap(p=>[p.value,p.target??0]));
  const point=points[Math.min(selected,Math.max(0,points.length-1))];
  const fmt=(n:number)=>n.toLocaleString("fa-IR",{maximumFractionDigits:1});
  return <div className={compact?"interactive-chart-root compact-chart":"interactive-chart-root"}>
    {point&&<div className="interactive-chart-meta"><span>{title}</span><b>واحد اندازه‌گیری: {point.unit}</b></div>}
    <div className="interactive-chart-scroll"><div className="interactive-chart-track" style={{display:"flex",alignItems:"end",gap:compact?6:9,height:compact?166:210,padding:"14px 10px 8px",borderBottom:"1px solid #38516a",minWidth:compact?Math.max(points.length*42,Math.min(620,points.length*42)):"100%",width:compact?"max-content":"100%",boxSizing:"border-box"}}>
      {points.map((p,i)=><button type="button" key={p.label+"-"+i} onClick={()=>{setSelected(i);const now=Date.now();const previous=lastTap.current;if(previous&&previous.index===i&&now-previous.time<450){if(onPointOpen)onPointOpen(p);lastTap.current=null;}else{lastTap.current={index:i,time:now};}}} aria-label={`${p.label}: ${fmt(p.value)} ${p.unit}؛ برای ورود به جزئیات انتخاب کنید`} aria-pressed={i===selected} title={`${p.label} • ${fmt(p.value)} ${p.unit} • انتخاب برای مشاهده جزئیات روز`} style={{flex:compact?"0 0 34px":"1 0 24px",width:compact?34:undefined,minWidth:compact?34:28,maxWidth:compact?34:72,height:"100%",display:"flex",flexDirection:"column",justifyContent:"end",alignItems:"center",gap:5,background:"transparent",border:0,padding:"0 1px",cursor:"pointer",color:"#e8f0f7",boxSizing:"border-box"}}>
        <span style={{fontSize:compact?9:11,color:i===selected?"#f4c27c":"#aebdca",whiteSpace:"nowrap",lineHeight:1.4}}>{fmt(p.value)}</span>
        <span style={{position:"relative",display:"flex",alignItems:"end",justifyContent:"center",width:"70%",height:"100%",minHeight:3}}>
          <span style={{position:"absolute",left:0,right:0,bottom:`${Math.min(100,(p.target??0)/max*100)}%`,height:2,background:"#e8c66a",zIndex:2,boxShadow:"0 0 0 1px #182f43"}}/>
          <span style={{display:"block",width:"100%",height:Math.max(3,p.value/max*100)+"%",minHeight:3,borderRadius:"6px 6px 0 0",background:i===selected?"#f29a4a":"#328c91",outline:i===selected?"2px solid #f4c27c":"none",outlineOffset:2}}/>
        </span>
        <small style={{fontSize:compact?9:10,color:"#aebdca",whiteSpace:"nowrap",lineHeight:1.3}}>{p.label}</small>
      </button>)}
    </div></div>
    {point&&<div style={{marginTop:12,padding:12,borderRadius:10,background:"#10283a",border:"1px solid #35536b"}}>
      <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><b>{title} • {point.label}</b><strong style={{color:"#f4c27c"}}>{fmt(point.value)} {point.unit}</strong></div>
      {point.target!==undefined&&<div style={{marginTop:7,fontSize:12,color:"#b9c9d6"}}>هدف: {fmt(point.target)} {point.unit} • انحراف: <b style={{color:point.value>=point.target?"#54c79a":"#ff9b82"}}>{point.value-point.target>=0?"+":""}{fmt(point.value-point.target)} {point.unit}</b> ({point.target?fmt((point.value-point.target)/point.target*100):"—"}٪)</div>}
      {point.detail&&<div style={{marginTop:6,fontSize:12,color:"#b9c9d6"}}>{point.detail}</div>}
      {point.day!==undefined&&onPointOpen?<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap",marginTop:9}}>
        <span style={{fontSize:11,color:"#8fa6b8"}}>برای انتخاب مقدار یک‌بار و برای باز کردن پرونده روز دوبار روی ستون بزنید.</span>
        <button type="button" onClick={()=>onPointOpen(point)} style={{border:"1px solid #a96d3c",background:"#3a2a20",color:"#ffd09a",borderRadius:8,padding:"8px 12px",fontSize:11,fontWeight:700,cursor:"pointer"}}>مشاهده پرونده روز <span aria-hidden="true">←</span></button>
      </div>:<div style={{marginTop:6,fontSize:11,color:"#8fa6b8"}}>برای مشاهده مقدار هر ستون، آن را انتخاب کنید.</div>}
    </div>}
  </div>;
}
function ProductionChart({ total, target }: { total: number; target: number }) {
  const weights=[48,62,56,72,66,83,74,91,78,88,70,96];
  const weightTotal=weights.reduce((sum,value)=>sum+value,0);
  let allocated=0;
  const points=weights.map((weight,index)=>{
    const value=index===weights.length-1?total-allocated:Math.round(total*weight/weightTotal);
    allocated+=value;
    return {label:`${String(index*2).padStart(2,"0")}:00`,value,unit:"تن",target:Math.round(target/12),detail:`سهم نمایشی این بازه دوساعته از تولید روزانه؛ جمع ۱۲ بازه دقیقاً با تولید روزانه ${demoFmt(total)} تن برابر است.`};
  });
  return <div className="production-chart"><InteractiveBarChart points={points} title="تولید ساعتی"/></div>;
}



type KpiKey = "production" | "energy" | "availability" | "clinker";
function KpiDetailPanel({metric,onClose,onOpenDay}:{metric:KpiKey;onClose:()=>void;onOpenDay:(day:number)=>void}) {
  const [range,setRange]=useState(30);
  const rows=monthlyPlantData.slice(-range);
  const config={
    production:{title:"تولید روزانه",unit:"تن",field:"productionTons" as const,target:(d:typeof monthlyPlantData[number])=>d.targetTons,icon:"تولید",description:"میزان تولید روزانه در مقایسه با برنامه مصوب تولید."},
    energy:{title:"مصرف ویژه برق",unit:"kWh/t",field:"electricityKwhPerTon" as const,target:()=>95,icon:"انرژی",description:"روند مصرف برق به ازای هر تن محصول و فاصله از حد هدف."},
    availability:{title:"آمادگی تجهیزات",unit:"٪",field:"availabilityPct" as const,target:()=>90,icon:"تجهیزات",description:"درصد زمان آماده‌به‌کاری تجهیزات در هر روز."},
    clinker:{title:"تولید کلینکر",unit:"تن",field:"clinkerTons" as const,target:(d:typeof monthlyPlantData[number])=>Math.round(d.targetTons*.765),icon:"کلینکر",description:"تولید روزانه کلینکر در مقایسه با هدف متناظر."}
  }[metric];
  const values=rows.map(d=>d[config.field]);
  const total=values.reduce((a,b)=>a+b,0);
  const average=total/Math.max(values.length,1);
  const points=rows.map(d=>({label:d.day.toLocaleString("fa-IR"),value:d[config.field],unit:config.unit,target:config.target(d),day:d.day,detail:`تولید سیمان: ${d.productionTons.toLocaleString("fa-IR")} تن • کلینکر: ${d.clinkerTons.toLocaleString("fa-IR")} تن • مصرف ویژه برق: ${d.electricityKwhPerTon} kWh/t • آمادگی تجهیزات: ${d.availabilityPct}٪ • توقف: ${d.downtimeMinutes} دقیقه`}));
  const fmt=(n:number)=>n.toLocaleString("fa-IR",{maximumFractionDigits:1});
  return <div className="kpi-detail-overlay" role="dialog" aria-modal="true" aria-label={config.title}>
    <section className="kpi-detail-view">
      <div className="kpi-detail-header">
        <div><span className="detail-kicker">گزارش تفصیلی شاخص عملکرد</span><h2>{config.title}</h2><p>{config.description}</p></div>
        <button type="button" className="outline-btn" onClick={onClose}><X size={16}/> بازگشت به داشبورد</button>
      </div>
      <div className="kpi-range-row"><b>بازه گزارش</b><div className="kpi-range-buttons">{[{n:7,t:"۷ روز اخیر"},{n:15,t:"۱۵ روز اخیر"},{n:30,t:"کل ماه"}].map(x=><button type="button" key={x.n} className={range===x.n?"active":""} onClick={()=>setRange(x.n)}>{x.t}</button>)}</div><span>روزهای ۱ تا {range.toLocaleString("fa-IR")} ماه نمونه</span></div>
      <div className="kpi-detail-summary">
        <article><small>{metric==="energy"?"میانگین مصرف ویژه":metric==="availability"?"میانگین آمادگی":"مجموع دوره"}</small><b>{metric==="energy"||metric==="availability"?fmt(average):fmt(total)} <i>{metric==="energy"||metric==="availability"?config.unit:config.unit}</i></b></article>
        <article><small>میانگین روزانه</small><b>{fmt(average)} <i>{config.unit}</i></b></article>
        <article><small>بهترین روز بازه</small><b>روز {rows.reduce((best,d)=>metric==="energy"?(d[config.field]<best[config.field]?d:best):(d[config.field]>best[config.field]?d:best),rows[0]).day.toLocaleString("fa-IR")}</b></article>
        <article><small>هدف مبنا</small><b>{metric==="energy"?"۹۵":metric==="availability"?"۹۰":metric==="production"?"۳٬۰۰۰":"۲٬۲۹۵"} <i>{config.unit}</i></b></article>
      </div>
      <section className="panel kpi-detail-chart"><div className="panel-heading"><div><h3>روند روزانه در بازه انتخابی</h3><small>برای دیدن مقدار و انحراف، هر ستون را انتخاب کنید.</small></div><span className="demo-tag">داده شبیه‌سازی‌شده</span></div><InteractiveBarChart points={points} title={config.title} compact onPointOpen={point=>{if(point.day!==undefined)onOpenDay(point.day);}}/></section>
      <section className="panel kpi-detail-table"><div className="panel-heading"><div><h3>جدول عملکرد روزانه</h3><small>مقایسه مقدار ثبت‌شده با هدف همان روز • برای ورود به پرونده کامل، روی ردیف روز کلیک کنید</small></div></div><div className="kpi-detail-table-scroll"><table><thead><tr><th>روز</th><th>مقدار شاخص</th><th>هدف</th><th>انحراف</th><th>توقف تجهیزات</th></tr></thead><tbody>{rows.map(d=>{const value=d[config.field],target=config.target(d),delta=value-target;return <tr key={d.day} role="button" tabIndex={0} aria-label={`باز کردن پرونده روز ${d.day.toLocaleString("fa-IR")}`} onClick={()=>onOpenDay(d.day)} onKeyDown={e=>e.key==="Enter"&&onOpenDay(d.day)} style={{cursor:"pointer"}} title="برای مشاهده پرونده کامل روز کلیک کنید"><td>روز {d.day.toLocaleString("fa-IR")}</td><td>{fmt(value)} {config.unit}</td><td>{fmt(target)}</td><td className={metric==="energy"?delta<=0?"good":"bad":delta>=0?"good":"bad"}>{delta>0?"+":""}{fmt(delta)}</td><td>{d.downtimeMinutes.toLocaleString("fa-IR")} دقیقه</td></tr>})}</tbody></table></div></section>
      <div className="manager-note">این گزارش در نسخه فعلی با داده‌های نمونه ۳۰ روزه ساخته شده است. پس از اتصال به داده واقعی، همین ساختار بر اساس تاریخ، شیفت و بازه دلخواه قابل تغذیه خواهد بود.</div>
    </section>
  </div>;
}


type RawMaterial={id:string;name:string;unit:string;stock:number;dailyUse:number;minimum:number;warehouse:string;lastReceipt:string;supplier:string};
const rawMaterialSeed:RawMaterial[]=[
 {id:"RM-01",name:"سنگ آهک",unit:"تن",stock:18400,dailyUse:620,minimum:9000,warehouse:"دپوی روباز A",lastReceipt:"روز ۲۸",supplier:"معدن تأمین ۱"},
 {id:"RM-02",name:"مارل",unit:"تن",stock:7200,dailyUse:210,minimum:4200,warehouse:"دپوی روباز B",lastReceipt:"روز ۲۶",supplier:"معدن تأمین ۲"},
 {id:"RM-03",name:"خاک رس",unit:"تن",stock:2650,dailyUse:95,minimum:1900,warehouse:"دپوی C",lastReceipt:"روز ۲۴",supplier:"معدن تأمین ۳"},
 {id:"RM-04",name:"سنگ آهن",unit:"تن",stock:860,dailyUse:24,minimum:500,warehouse:"سوله مواد اصلاحی",lastReceipt:"روز ۲۱",supplier:"تأمین‌کننده مواد معدنی"},
 {id:"RM-05",name:"سیلیس",unit:"تن",stock:410,dailyUse:18,minimum:360,warehouse:"سوله مواد اصلاحی",lastReceipt:"روز ۲۷",supplier:"تأمین‌کننده سیلیس"},
 {id:"RM-06",name:"گچ",unit:"تن",stock:1900,dailyUse:72,minimum:1100,warehouse:"انبار سرپوشیده D",lastReceipt:"روز ۲۹",supplier:"تأمین‌کننده گچ"},
 {id:"RM-07",name:"پوزولان",unit:"تن",stock:1250,dailyUse:48,minimum:800,warehouse:"دپوی E",lastReceipt:"روز ۲۵",supplier:"معدن پوزولان"},
 {id:"RM-08",name:"افزودنی آسیاب",unit:"تن",stock:38,dailyUse:1.2,minimum:20,warehouse:"انبار مواد افزودنی",lastReceipt:"روز ۲۲",supplier:"تأمین‌کننده افزودنی"}
];
function RawMaterialsWorkspace({plantId}:{plantId:string}){
 const [items,setItems]=useState<RawMaterial[]>(rawMaterialSeed);
 const [query,setQuery]=useState("");
 const [selected,setSelected]=useState("همه");
 const [adjustId,setAdjustId]=useState("RM-01");
 const [adjustQty,setAdjustQty]=useState("100");
 const [adjustType,setAdjustType]=useState<"receipt"|"consumption">("receipt");
 const [message,setMessage]=useState("");
 const [history,setHistory]=useState<{id:string;material:string;type:string;qty:number;day:string}[]>([
  {id:"TX-01",material:"سنگ آهک",type:"ورود به انبار",qty:1200,day:"روز ۲۸"},
  {id:"TX-02",material:"گچ",type:"ورود به انبار",qty:250,day:"روز ۲۹"},
  {id:"TX-03",material:"سنگ آهک",type:"حواله مصرف",qty:620,day:"روز ۳۰"},
  {id:"TX-04",material:"مارل",type:"حواله مصرف",qty:210,day:"روز ۳۰"}
 ]);
 const scoped=items;
 const low=scoped.filter(x=>x.stock<=x.minimum);
 const totalValue=scoped.reduce((a,x)=>a+x.stock,0);
 const visible=scoped.filter(x=>(selected==="همه"||selected===(x.stock<=x.minimum?"نیازمند تأمین":"موجودی مناسب"))&&(!query||[x.name,x.id,x.warehouse,x.supplier].some(v=>v.includes(query))));
 const fmt=(n:number)=>n.toLocaleString("fa-IR",{maximumFractionDigits:1});
 const submit=()=>{const qty=Number(adjustQty);if(!Number.isFinite(qty)||qty<=0){setMessage("مقدار باید بیشتر از صفر باشد.");return;}const material=items.find(x=>x.id===adjustId);if(!material)return;if(adjustType==="consumption"&&qty>material.stock){setMessage("مقدار حواله از موجودی فعلی بیشتر است.");return;}setItems(prev=>prev.map(x=>x.id===adjustId?{...x,stock:Math.max(0,x.stock+(adjustType==="receipt"?qty:-qty))}:x));setHistory(prev=>[{id:"TX-"+Date.now(),material:material.name,type:adjustType==="receipt"?"ورود به انبار":"حواله مصرف",qty,day:"امروز (نمونه)"},...prev].slice(0,12));setMessage("تغییر موجودی در نسخه نمایشی ثبت شد.");};
 return <section className="monthly-section raw-materials-workspace">
  <div className="section-title"><div><h2>مدیریت مواد اولیه و موجودی انبار</h2><small>پایش موجودی مواد مصرفی تولید، پوشش روزهای تولید و هشدار تأمین</small></div><span className="demo-tag">داده نمونه • قابل جایگزینی با انبار واقعی</span></div>
  <div className="monthly-kpis raw-stock-kpis">
   <article><small>اقلام مواد اولیه</small><b>{fmt(items.length)}</b><span>مواد تعریف‌شده در فهرست</span></article>
   <article><small>موجودی کل ثبت‌شده</small><b>{fmt(totalValue)} تن</b><span>جمع مقادیر اقلام؛ بدون ارزش‌گذاری مالی</span></article>
   <article><small>نیازمند تأمین</small><b>{fmt(low.length)}</b><span>موجودی در حد یا کمتر از نقطه سفارش</span></article>
   <article><small>کمترین پوشش موجودی</small><b>{fmt(Math.min(...items.map(x=>x.stock/Math.max(x.dailyUse,.01))))} روز</b><span>بر اساس مصرف روزانه نمونه</span></article>
  </div>
  <div className="raw-stock-alerts">{low.length?low.map(x=><div key={x.id} className="raw-stock-alert"><AlertTriangle size={17}/><span><b>{x.name}</b> به حد سفارش رسیده است؛ موجودی {fmt(x.stock)} {x.unit} در برابر حداقل {fmt(x.minimum)} {x.unit}.</span></div>):<div className="manager-note">در داده‌های فعلی قلمی پایین‌تر از حد سفارش نیست.</div>}</div>
  <section className="panel raw-stock-panel"><div className="panel-heading"><div><h3>وضعیت موجودی مواد اولیه</h3><small>موجودی قابل مصرف، مصرف روزانه، پوشش موجودی و محل دپو</small></div><div className="raw-stock-filters"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجوی ماده یا محل انبار..."/><select value={selected} onChange={e=>setSelected(e.target.value)}><option>همه</option><option>نیازمند تأمین</option><option>موجودی مناسب</option></select></div></div>
   <div className="raw-stock-table-wrap"><table className="raw-stock-table"><thead><tr><th>ماده اولیه</th><th>موجودی فعلی</th><th>مصرف روزانه</th><th>پوشش موجودی</th><th>حداقل موجودی</th><th>محل نگهداری</th><th>وضعیت</th></tr></thead><tbody>{visible.map(x=>{const cover=x.stock/Math.max(x.dailyUse,.01);const danger=x.stock<=x.minimum;return <tr key={x.id}><td><b>{x.name}</b><small>{x.id} • آخرین رسید: {x.lastReceipt}</small></td><td>{fmt(x.stock)} {x.unit}</td><td>{fmt(x.dailyUse)} {x.unit}</td><td><b className={cover<7?"raw-danger":cover<14?"raw-warn":"raw-good"}>{fmt(cover)} روز</b></td><td>{fmt(x.minimum)} {x.unit}</td><td>{x.warehouse}</td><td><span className={danger?"raw-status-low":"raw-status-ok"}>{danger?"نیازمند تأمین":"مناسب"}</span></td></tr>})}</tbody></table></div>
   {!visible.length&&<p className="manager-note">ماده‌ای با این فیلتر پیدا نشد.</p>}
  </section>
  <div className="raw-stock-lower">
   <section className="panel raw-stock-panel"><div className="panel-heading"><div><h3>ثبت ورود یا حواله مصرف</h3><small>ثبت آزمایشی گردش موجودی در همین مرورگر</small></div></div><div className="raw-stock-form">
    <label>ماده اولیه<select value={adjustId} onChange={e=>setAdjustId(e.target.value)}>{items.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
    <label>نوع تراکنش<select value={adjustType} onChange={e=>setAdjustType(e.target.value as "receipt"|"consumption")}><option value="receipt">ورود به انبار</option><option value="consumption">حواله مصرف</option></select></label>
    <label>مقدار (تن)<input type="number" min="0.1" step="0.1" value={adjustQty} onChange={e=>setAdjustQty(e.target.value)}/></label>
    <button type="button" className="primary-button" onClick={submit}>ثبت گردش موجودی</button>
   </div>{message&&<p className="raw-stock-message">{message}</p>}</section>
   <section className="panel raw-stock-panel"><div className="panel-heading"><div><h3>آخرین گردش‌های انبار</h3><small>رسیدها و حواله‌های ثبت‌شده در نمونه</small></div></div><div className="raw-stock-history">{history.map(x=><div key={x.id}><span className={x.type==="ورود به انبار"?"raw-good":"raw-warn"}>{x.type==="ورود به انبار"?"↓":"↑"}</span><b>{x.material}</b><small>{x.type} • {fmt(x.qty)} تن • {x.day}</small></div>)}</div></section>
  </div>
  <div className="manager-note">این داده‌ها کاملاً نمونه‌سازی‌شده‌اند. موجودی واقعی باید از انبار مواد اولیه/باسکول و حواله‌های تأییدشده دریافت شود. در نسخه عملیاتی، شماره رسید، باسکول، بچ/کیفیت ماده، تأمین‌کننده، دپوی فیزیکی، رزرو مواد و گردش تأییدشده نیز ثبت می‌شود. پوشش موجودی از موجودی تقسیم بر مصرف روزانه محاسبه شده و صرفاً برآورد است.</div>
 </section>;
}

function ExecutiveInsightsReport({startDay,endDay}:{startDay:number;endDay:number}) {
  const data=monthlyPlantData.filter(d=>d.day>=startDay&&d.day<=endDay);
  const days=Math.max(data.length,1);
  const production=data.reduce((s,d)=>s+d.productionTons,0);
  const target=data.reduce((s,d)=>s+d.targetTons,0);
  const avgEnergy=data.reduce((s,d)=>s+d.electricityKwhPerTon,0)/days;
  const energyBudget=95;
  const energyVariance=avgEnergy-energyBudget;
  const achievement=target?production/target*100:0;
  const productionVariance=production-target;
  const factors=[{id:"plant-demo-central",factor:1},{id:"plant-demo-west",factor:.93},{id:"plant-demo-south",factor:1.07}];
  const lines=plantRegistry.flatMap(plant=>{
    const plantFactor=factors.find(f=>f.id===plant.id)?.factor??1;
    return plant.lines.map((line,index)=>{
      const lineFactor=plant.id==="plant-demo-central"?(index===0?1.02:.94):plant.id==="plant-demo-west"?(index===0?0.98:0.82):(1.04);
      return {plant:plant.name,line:line.name,capacity:line.capacityTonsPerDay,achievement:Math.min(108,Math.max(65,achievement*plantFactor*lineFactor))};
    });
  }).sort((a,b)=>b.achievement-a.achievement);
  const best=lines[0];
  const needsAttention=lines[lines.length-1];
  return <section className="panel" style={{marginTop:16,padding:16}}>
    <div className="panel-heading"><div><h3>جمع‌بندی اجرایی و انحراف از اهداف</h3><small>خلاصه قابل ارائه برای مدیریت ارشد • بازه انتخابی</small></div><span className="demo-tag">تحلیل نمایشی</span></div>
    <div className="monthly-kpis" style={{marginTop:14}}>
      <article><small>انحراف تولید از برنامه</small><b>{productionVariance>=0?"+":""}{productionVariance.toLocaleString("fa-IR")} تن</b><span>تحقق {achievement.toFixed(1).replace(".", "٫")}٪</span></article>
      <article><small>انحراف مصرف برق از بودجه</small><b>{energyVariance>=0?"+":""}{energyVariance.toFixed(1).replace(".", "٫")} kWh/t</b><span>بودجه فرضی {energyBudget} • {energyVariance>=0?"+":""}{(energyVariance/energyBudget*100).toFixed(1).replace(".", "٫")}٪</span></article>
      <article><small>بهترین خط در سناریو</small><b>{best.line}</b><span>{best.plant} • تحقق {best.achievement.toFixed(1).replace(".", "٫")}٪</span></article>
      <article><small>خط نیازمند توجه</small><b>{needsAttention.line}</b><span>{needsAttention.plant} • تحقق {needsAttention.achievement.toFixed(1).replace(".", "٫")}٪</span></article>
    </div>
    <div className="weekly-lower" style={{marginTop:16}}>
      <section><h3 style={{margin:"4px 0 10px"}}>رتبه‌بندی خطوط تولید</h3><div className="downtime-table"><div className="downtime-row downtime-head"><span>رتبه</span><span>کارخانه</span><span>خط</span><span>ظرفیت (تن/روز)</span><span>تحقق برنامه</span></div>{lines.map((line,index)=><div className="downtime-row" key={line.plant+line.line}><b>{(index+1).toLocaleString("fa-IR")}</b><span>{line.plant}</span><span>{line.line}</span><span>{line.capacity.toLocaleString("fa-IR")}</span><span>{line.achievement.toFixed(1).replace(".", "٫")}٪</span></div>)}</div></section>
      <section><h3 style={{margin:"4px 0 10px"}}>برداشت هوشمند مدیریتی</h3>
        <div className="manager-note">{productionVariance>=0?"تولید کل در بازه انتخاب‌شده به برنامه رسیده یا از آن عبور کرده است.":"تولید کل از برنامه عقب است؛ دفتر توقفات و تغییرات خوراک در روزهای کم‌تولید بررسی شود."}</div>
        <div className="manager-note">{energyVariance>0?"مصرف ویژه برق بالاتر از بودجه نمایشی است؛ روزهای دارای مصرف بالا با توقفات و نرخ تولید تطبیق داده شوند.":"مصرف ویژه برق در محدوده بودجه نمایشی یا پایین‌تر قرار دارد؛ پایداری این روند در دوره‌های بعد کنترل شود."}</div>
        <div className="manager-note">اقدام پیشنهادی: گزارش توقفات، ساعات تعمیرات و کیفیت خوراک خطوط پایین جدول مرور و علت انحراف توسط مدیر تولید تأیید شود.</div>
      </section>
    </div>
    <div className="manager-note">بودجه ۹۵ kWh/t و ضرایب رتبه‌بندی خطوط صرفاً فرض‌های نمایشی‌اند؛ برای گزارش رسمی باید بودجه مصوب، ظرفیت عملی و داده مستقل هر خط جایگزین شوند.</div>
  </section>;
}

function PlantComparisonReport({startDay,endDay}:{startDay:number;endDay:number}) {
  const periodData=monthlyPlantData.filter(d=>d.day>=startDay&&d.day<=endDay);
  const factors=[
    {id:"plant-demo-central",production:1,energy:1,availability:1,downtime:1,quality:1},
    {id:"plant-demo-west",production:0.93,energy:1.04,availability:0.97,downtime:1.12,quality:0.992},
    {id:"plant-demo-south",production:1.07,energy:0.96,availability:1.02,downtime:0.88,quality:1.004}
  ];
  const rows=factors.map(factor=>{
    const plant=plantRegistry.find(p=>p.id===factor.id)!;
    const baseProduction=periodData.reduce((sum,d)=>sum+d.productionTons,0);
    const baseTarget=periodData.reduce((sum,d)=>sum+d.targetTons,0);
    const production=Math.round(baseProduction*factor.production);
    const target=Math.round(baseTarget*factor.production);
    const energy=periodData.reduce((sum,d)=>sum+d.electricityKwhPerTon,0)/Math.max(1,periodData.length)*factor.energy;
    const availability=periodData.reduce((sum,d)=>sum+d.availabilityPct,0)/Math.max(1,periodData.length)*factor.availability;
    const downtime=periodData.reduce((sum,d)=>sum+d.downtimeMinutes,0)*factor.downtime;
    const quality=periodData.reduce((sum,d)=>sum+d.qualityPassPct,0)/Math.max(1,periodData.length)*factor.quality;
    const capacity=plant.lines.reduce((sum,line)=>sum+line.capacityTonsPerDay,0)*Math.max(1,periodData.length);
    return {plant,production,target,capacity,capacityUtilization:capacity?production/capacity*100:0,achievement:target?production/target*100:0,energy,availability,downtime,quality};
  });
  const byProduction=[...rows].sort((a,b)=>b.production-a.production);
  const byAchievement=[...rows].sort((a,b)=>b.achievement-a.achievement);
  const byEnergy=[...rows].sort((a,b)=>a.energy-b.energy);
  const byAvailability=[...rows].sort((a,b)=>b.availability-a.availability);
  const byQuality=[...rows].sort((a,b)=>b.quality-a.quality);
  const byDowntime=[...rows].sort((a,b)=>a.downtime-b.downtime);
  const chartGrid={display:"grid" as const,gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,420px),1fr))",gap:14,marginTop:16};
  const chartCard={padding:12,background:"#0d2030",border:"1px solid #29465d",borderRadius:12,minWidth:0};
  const comparisonPoints=(ordered:typeof rows,key:"production"|"achievement"|"energy"|"availability"|"downtime"|"quality"|"capacityUtilization",unit:string,detail:(row:typeof rows[number])=>string)=>ordered.map(row=>({label:row.plant.name.replace("کارخانه ",""),value:row[key],unit,detail:detail(row)}));
  return <section className="panel" style={{marginTop:16,padding:16}}>
    <div className="panel-heading"><div><h3>مرکز مقایسه شرکت‌ها و کارخانه‌ها</h3><small>مقایسه هم‌زمان عملکرد سه مجموعه نمونه در بازه زمانی انتخاب‌شده</small></div><span className="demo-tag">سناریوی شبیه‌سازی</span></div>
    <div className="monthly-kpis" style={{marginTop:14}}>
      <article><small>بیشترین تولید</small><b>{byProduction[0].plant.name}</b><span>{byProduction[0].production.toLocaleString("fa-IR")} تن</span></article>
      <article><small>بالاترین تحقق برنامه</small><b>{byAchievement[0].plant.name}</b><span>{byAchievement[0].achievement.toFixed(1).replace(".", "٫")}٪</span></article>
      <article><small>بهترین مصرف ویژه برق</small><b>{byEnergy[0].plant.name}</b><span>{byEnergy[0].energy.toFixed(1).replace(".", "٫")} kWh/t</span></article>
      <article><small>بیشترین دسترس‌پذیری</small><b>{byAvailability[0].plant.name}</b><span>{byAvailability[0].availability.toFixed(1).replace(".", "٫")}٪</span></article>
    </div>
    <div style={chartGrid}>
      <div style={chartCard}><InteractiveBarChart title="مقایسه تولید کل" points={comparisonPoints(byProduction,"production","تن",r=>`هدف: ${r.target.toLocaleString("fa-IR")} تن • تحقق: ${r.achievement.toFixed(1)}٪ • ظرفیت دوره: ${r.capacity.toLocaleString("fa-IR")} تن.`)}/></div>
      <div style={chartCard}><InteractiveBarChart title="درصد تحقق برنامه تولید" points={comparisonPoints(byAchievement,"achievement","٪",r=>`تولید: ${r.production.toLocaleString("fa-IR")} تن • برنامه: ${r.target.toLocaleString("fa-IR")} تن • اختلاف: ${(r.production-r.target).toLocaleString("fa-IR")} تن.`)}/></div>
      <div style={chartCard}><InteractiveBarChart title="مصرف ویژه برق؛ کمتر بهتر است" points={comparisonPoints(byEnergy,"energy","kWh/t",r=>`مصرف ویژه برق این مجموعه ${r.energy.toFixed(1)} kWh/t است؛ با میانگین سایر کارخانه‌ها مقایسه شود.`)}/></div>
      <div style={chartCard}><InteractiveBarChart title="دسترس‌پذیری تجهیزات" points={comparisonPoints(byAvailability,"availability","٪",r=>`توقف برآوردی: ${(r.downtime/60).toFixed(1)} ساعت • تعداد خطوط ثبت‌شده: ${r.plant.lines.length}.`)}/></div>
      <div style={chartCard}><InteractiveBarChart title="مقایسه ساعات توقف؛ کمتر بهتر است" points={comparisonPoints(byDowntime,"downtime","دقیقه",r=>`معادل ${(r.downtime/60).toFixed(1)} ساعت توقف در بازه انتخابی.`)}/></div>
      <div style={chartCard}><InteractiveBarChart title="انطباق کیفیت محصول" points={comparisonPoints(byQuality,"quality","٪",r=>`نرخ انطباق نمونه: ${r.quality.toFixed(2)}٪ • نیازمند داده آزمایشگاه مستقل هر کارخانه.`)}/></div>
      <div style={chartCard}><InteractiveBarChart title="بهره‌برداری از ظرفیت اسمی دوره" points={comparisonPoints([...rows].sort((a,b)=>b.capacityUtilization-a.capacityUtilization),"capacityUtilization","٪",r=>`تولید: ${r.production.toLocaleString("fa-IR")} تن • ظرفیت اسمی خطوط در بازه: ${r.capacity.toLocaleString("fa-IR")} تن.`)}/></div>
    </div>
    <h3 style={{margin:"22px 0 10px"}}>جدول رتبه‌بندی و مقایسه شاخص‌ها</h3>
    <div className="downtime-table"><div className="downtime-row downtime-head"><span>کارخانه</span><span>تولید (تن)</span><span>تحقق برنامه</span><span>برق (kWh/t)</span><span>دسترس‌پذیری</span><span>کیفیت</span><span>توقف (ساعت)</span></div>{rows.map(row=><div className="downtime-row" key={row.plant.id}><b>{row.plant.name}</b><span>{row.production.toLocaleString("fa-IR")}</span><span>{row.achievement.toFixed(1).replace(".", "٫")}٪</span><span>{row.energy.toFixed(1).replace(".", "٫")}</span><span>{row.availability.toFixed(1).replace(".", "٫")}٪</span><span>{row.quality.toFixed(1).replace(".", "٫")}٪</span><span>{(row.downtime/60).toFixed(1).replace(".", "٫")}</span></div>)}</div>
    <div className="manager-note">نکته مدیریتی: تولید کل به‌تنهایی معیار برتری نیست؛ تحقق برنامه، مصرف ویژه انرژی، ظرفیت اسمی، دسترس‌پذیری، کیفیت و توقفات باید هم‌زمان بررسی شوند. ضرایب مجموعه‌های غرب و جنوب در این نسخه فرض نمایشی هستند و داده مستقل واقعی محسوب نمی‌شوند. برای مقایسه معتبر، اطلاعات واقعی و هم‌تعریف هر کارخانه، ظرفیت عملی، نوع محصول و دوره زمانی یکسان لازم است.</div>
  </section>;
}


type ManagementReportRow = typeof monthlyPlantData[number];
function ManagementPdfReport({plantName}:{plantName:string}) {
  const [period,setPeriod]=useState<"daily"|"weekly"|"monthly">("daily");
  const [anchorDay,setAnchorDay]=useState(monthlyPlantData[monthlyPlantData.length-1]?.day??1);
  const [includeDailyTable,setIncludeDailyTable]=useState(true);
  const ordered=[...monthlyPlantData].sort((a,b)=>a.day-b.day);
  const endIndex=Math.max(0,ordered.findIndex(d=>d.day===anchorDay));
  const end=ordered[endIndex]??ordered[ordered.length-1];
  const count=period==="daily"?1:period==="weekly"?7:30;
  const rows=ordered.slice(Math.max(0,endIndex-count+1),endIndex+1);
  const sum=(key:"productionTons"|"targetTons"|"clinkerTons"|"electricityKwh"|"downtimeMinutes")=>rows.reduce((s,d)=>s+d[key],0);
  const production=sum("productionTons"), target=sum("targetTons"), clinker=sum("clinkerTons"), electricity=sum("electricityKwh"), downtime=sum("downtimeMinutes");
  const average=(key:"availabilityPct"|"qualityPassPct")=>rows.length?rows.reduce((s,d)=>s+d[key],0)/rows.length:0;
  const intensity=production?electricity/production:0;
  const avgEnergy=rows.reduce((s,d)=>s+d.electricityKwhPerTon,0)/Math.max(rows.length,1);
  const achievement=target?production/target*100:0;
  const best=[...rows].sort((a,b)=>b.productionTons-a.productionTons)[0];
  const worst=[...rows].sort((a,b)=>a.productionTons-a.productionTons)[0];
  const stopDay=[...rows].sort((a,b)=>b.downtimeMinutes-a.downtimeMinutes)[0];
  const periodLabel=period==="daily"?"روزانه":period==="weekly"?"هفتگی":"ماهانه";
  const fmt=(n:number,digits=0)=>n.toLocaleString("fa-IR",{maximumFractionDigits:digits,minimumFractionDigits:digits});
  const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
  const exportCsv=()=>{
    if(!rows.length)return;
    const headers=["تاریخ","تولید سیمان (تن)","هدف تولید (تن)","کلینکر (تن)","مصرف برق (kWh)","مصرف ویژه برق (kWh/t)","توقف (دقیقه)","آمادگی تجهیزات (%)","انطباق کیفیت (%)"];
    const values=rows.map(d=>[d.dateLabel,d.productionTons,d.targetTons,d.clinkerTons,d.electricityKwh,d.electricityKwhPerTon,d.downtimeMinutes,d.availabilityPct,d.qualityPassPct]);
    const csv="\\uFEFF"+[headers,...values].map(row=>row.map(value=>'"'+String(value??"").replace(/"/g,'""')+'"').join(",")).join("\\r\\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");link.href=url;link.download="ORBITA-"+period+"-"+anchorDay+".csv";document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);
  };
  const generate=()=>{
    if(!rows.length)return;
    const tableRows=rows.map(d=>`<tr><td>${esc(d.dateLabel)}</td><td>${fmt(d.productionTons)}</td><td>${fmt(d.targetTons)}</td><td>${fmt(d.clinkerTons)}</td><td>${fmt(d.electricityKwh)}</td><td>${fmt(d.electricityKwhPerTon,1)}</td><td>${fmt(d.downtimeMinutes)}</td><td>${fmt(d.availabilityPct,1)}٪</td><td>${fmt(d.qualityPassPct,1)}٪</td></tr>`).join("");
    const insight=`در این بازه ${fmt(production)} تن سیمان تولید شده که ${fmt(achievement,1)} درصد برنامه را محقق کرده است. مصرف ویژه برق ${fmt(intensity,1)} کیلووات‌ساعت بر تن و توقف ثبت‌شده ${fmt(downtime/60,1)} ساعت بوده است.`;

    const trendRows=period==="daily"?ordered.slice(Math.max(0,endIndex-6),endIndex+1):rows;
    const lineChart=(title:string,values:number[],targets:number[]|null,unit:string,color:string)=>{
      const w=700,h=190,left=42,right=14,top=18,bottom=34,all=targets?[...values,...targets]:values;
      const lo=Math.min(...all),hi=Math.max(...all),pad=Math.max((hi-lo)*.2,Math.abs(hi)*.02,1),min=lo-pad,max=hi+pad;
      const x=(i:number)=>left+(values.length<2?(w-left-right)/2:i*(w-left-right)/(values.length-1));
      const y=(v:number)=>top+(max-v)/(max-min)*(h-top-bottom);
      const points=(a:number[])=>a.map((v,i)=>x(i)+","+y(v)).join(" ");
      const actual=points(values),targetLine=targets?'<polyline points="'+points(targets)+'" fill="none" stroke="#d69a32" stroke-width="2.5" stroke-dasharray="8 6"/>':"";
      const tickValues=Array.from({length:5},(_,i)=>max-(max-min)*i/4);
      const yAxis=tickValues.map(v=>'<g><line x1="'+left+'" y1="'+y(v)+'" x2="'+(w-right)+'" y2="'+y(v)+'" stroke="#dce4e9" stroke-dasharray="3 4"/><text x="'+(left-7)+'" y="'+(y(v)+3)+'" text-anchor="end" fill="#526879" font-size="10">'+fmt(v,1)+'</text></g>').join("");
      const pointValues=values.length<=10?values.map((v,i)=>'<text x="'+x(i)+'" y="'+(y(v)-9)+'" text-anchor="middle" fill="#263e50" font-size="10" font-weight="bold">'+fmt(v,1)+'</text>').join(""):"";
      const dots=values.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="3.5" fill="'+color+'"><title>'+esc(trendRows[i]?.dateLabel)+': '+fmt(v,1)+' '+unit+'</title></circle>').join("");
      const targetDots=targets?targets.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="2.5" fill="#d69a32"><title>هدف: '+fmt(v,1)+' '+unit+'</title></circle>').join(""):"";
      const labels=values.map((v,i)=>'<text x="'+x(i)+'" y="'+(h-10)+'" text-anchor="middle" fill="#647789" font-size="10">'+esc(trendRows[i]?.dateLabel.replace("روز ",""))+'</text>').join("");
      return '<div class="report-chart"><div class="report-chart-title"><b>'+title+'</b><small>'+unit+'</small></div><svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+title+' با مقیاس عددی '+unit+'"><text x="5" y="12" fill="#526879" font-size="9">'+unit+'</text>'+yAxis+'<polyline points="'+actual+'" fill="none" stroke="'+color+'" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'+targetLine+targetDots+dots+pointValues+labels+'</svg><div class="report-chart-legend"><span style="color:'+color+'">● عملکرد واقعی</span>'+(targets?'<span style="color:#b17a20">┄ هدف</span>':"")+'<span>میانگین: '+fmt(values.reduce((a,b)=>a+b,0)/Math.max(values.length,1),1)+' '+unit+'</span><span>مقیاس: '+fmt(min,1)+' تا '+fmt(max,1)+'</span></div></div>';
    };
    const trendActual:number[]=[],trendTarget:number[]=[];
    let cumulativeActual=0,cumulativeTarget=0;
    trendRows.forEach(d=>{cumulativeActual+=d.productionTons;cumulativeTarget+=d.targetTons;trendActual.push(cumulativeActual-cumulativeTarget);trendTarget.push(0);});
    const charts=[
      lineChart("تولید واقعی در برابر برنامه",trendRows.map(d=>d.productionTons),trendRows.map(d=>d.targetTons),"تن","#147b83"),
      lineChart("انحراف تجمعی تولید از برنامه",trendActual,trendTarget,"تن","#a24f59"),
      lineChart("مصرف ویژه برق در برابر هدف",trendRows.map(d=>d.electricityKwhPerTon),trendRows.map(()=>95),"kWh/t","#bd7b24"),
      lineChart("آمادگی تجهیزات در برابر هدف",trendRows.map(d=>d.availabilityPct),trendRows.map(()=>92),"درصد","#5378a6"),
      lineChart("انطباق کیفیت در برابر هدف",trendRows.map(d=>d.qualityPassPct),trendRows.map(()=>98.5),"درصد","#6b8c55")
    ].join("");
    const energyDeviation=avgEnergy-95,availabilityDeviation=average("availabilityPct")-92,qualityDeviation=average("qualityPassPct")-98.5;
    const varianceRows=[
      ["تولید سیمان",fmt(production)+" تن",fmt(target)+" تن",fmt(production-target)+" تن",fmt(achievement,1)+"٪",production>=target?"مطلوب":"کسری تولید"],
      ["مصرف ویژه برق",fmt(avgEnergy,1)+" kWh/t","95 kWh/t",fmt(energyDeviation,1)+" kWh/t",fmt(energyDeviation/95*100,1)+"٪",energyDeviation<=0?"مطلوب":"بالاتر از هدف"],
      ["آمادگی تجهیزات",fmt(average("availabilityPct"),1)+"٪","92٪",fmt(availabilityDeviation,1)+" واحد درصد","—",availabilityDeviation>=0?"مطلوب":"پایین‌تر از هدف"],
      ["انطباق کیفیت",fmt(average("qualityPassPct"),1)+"٪","98.5٪",fmt(qualityDeviation,1)+" واحد درصد","—",qualityDeviation>=0?"مطلوب":"پایین‌تر از هدف"]
    ].map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join("")+'</tr>').join("");
    const actions:string[]=[];
    if(production<target)actions.push("کسری تولید "+fmt(target-production)+" تن؛ بررسی سهم توقفات، محدودیت خوراک و نرخ تولید خطوط.");
    if(energyDeviation>0)actions.push("مصرف ویژه برق بالاتر از هدف نمونه؛ تفکیک مصرف آسیاب‌ها، کوره و ساعات کم‌باری.");
    if(availabilityDeviation<0)actions.push("آمادگی تجهیزات پایین‌تر از هدف؛ اولویت‌بندی توقفات تکراری و زمان انتظار تعمیرات.");
    if(qualityDeviation<0)actions.push("انطباق کیفیت پایین‌تر از هدف؛ بازبینی نتایج آزمایشگاهی و تغییرات خوراک/فرایند.");
    if(monthlyDowntimeEvents.some(e=>rows.some(d=>d.dateLabel===e.dateLabel)&&e.status==="در حال پیگیری"))actions.push("برای توقفات باز، مسئول اقدام، موعد تکمیل و تأیید اثربخشی اقدام اصلاحی تعیین شود.");
    const actionHtml=actions.map(a=>'<li>'+esc(a)+'</li>').join("")||"<li>انحراف معناداری نسبت به اهداف نمونه مشاهده نشد؛ روندها پایش شوند.</li>";
    const html=`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>گزارش مدیریتی ${periodLabel} - ${esc(plantName)}</title><style>
      @page{size:A4 portrait;margin:13mm}*{box-sizing:border-box}body{font-family:Tahoma,Arial,sans-serif;color:#172536;margin:0;font-size:10pt;line-height:1.8}
      .top{border-bottom:3px solid #176b70;padding-bottom:12px;margin-bottom:16px}.brand{font-size:11pt;color:#176b70;font-weight:bold}.top h1{font-size:21pt;margin:5px 0}.muted{color:#667788;font-size:9pt}
      .meta{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:8px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}
      .kpi{border:1px solid #d5e0e7;border-radius:8px;padding:10px;background:#f7fafb}.kpi small{display:block;color:#657789}.kpi b{font-size:15pt;display:block;margin-top:3px;color:#15394a}
      h2{font-size:13pt;margin:18px 0 7px;color:#164e59}.insight{background:#edf5f5;border-right:4px solid #267c7c;padding:11px 13px;border-radius:5px}
      .notes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.note{border:1px solid #dce5eb;border-radius:7px;padding:9px}.note b{display:block;font-size:9pt}
      table{width:100%;border-collapse:collapse;font-size:8pt;margin-top:8px}th{background:#e8f0f3;color:#193e4d}td,th{border:1px solid #d5dfe5;padding:6px 5px;text-align:center}tr{break-inside:avoid}
      .report-charts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}.report-chart{border:1px solid #dce5eb;border-radius:7px;padding:7px;break-inside:avoid}.report-chart-title{display:flex;justify-content:space-between;font-size:8.5pt;color:#294c5b}.report-chart-title small{color:#71818d}.report-chart svg{width:100%;height:auto;display:block}.report-chart-legend{display:flex;justify-content:space-between;gap:5px;font-size:6.5pt;color:#687b8a}.report-chart-note{font-size:7pt;color:#697c89}.report-actions{padding-right:20px}.report-actions li{margin:5px 0}
      .foot{margin-top:20px;padding-top:8px;border-top:1px solid #d6e0e6;color:#667788;font-size:8pt;display:flex;justify-content:space-between}
      @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.no-print{display:none}}
    </style></head><body>
      <header class="top"><div class="brand">ORBITA | سامانه هوشمند مدیریت و پایش سازمان</div><h1>گزارش مدیریتی ${periodLabel} عملکرد</h1>
      <div class="meta"><span><b>کارخانه:</b> ${esc(plantName)}</span><span><b>دوره:</b> ${esc(rows[0]?.dateLabel)} تا ${esc(rows[rows.length-1]?.dateLabel)}</span><span><b>تاریخ تهیه:</b> ${new Date().toLocaleDateString("fa-IR")}</span></div></header>
      <h2>خلاصه عملکرد مدیریتی</h2><div class="grid">
      <div class="kpi"><small>تولید سیمان</small><b>${fmt(production)} تن</b></div><div class="kpi"><small>تحقق برنامه تولید</small><b>${fmt(achievement,1)}٪</b></div><div class="kpi"><small>تولید کلینکر</small><b>${fmt(clinker)} تن</b></div>
      <div class="kpi"><small>مصرف ویژه برق</small><b>${fmt(intensity,1)} kWh/t</b></div><div class="kpi"><small>آمادگی تجهیزات</small><b>${fmt(average("availabilityPct"),1)}٪</b></div><div class="kpi"><small>توقفات ثبت‌شده</small><b>${fmt(downtime/60,1)} ساعت</b></div>
      <div class="kpi"><small>مصرف کل برق</small><b>${fmt(electricity)} kWh</b></div><div class="kpi"><small>انطباق کیفیت</small><b>${fmt(average("qualityPassPct"),1)}٪</b></div><div class="kpi"><small>تعداد روزهای گزارش</small><b>${fmt(rows.length)} روز</b></div></div>
      <h2>جمع‌بندی اجرایی</h2><div class="insight">${insight}</div>
      <h2>تحلیل روند و انحراف از هدف</h2><div class="report-charts">${charts}</div>
      <p class="report-chart-note">در گزارش روزانه، نمودارها روند هفت روز منتهی به تاریخ انتخابی را نشان می‌دهند؛ شاخص‌های خلاصه مربوط به همان روز هستند. اهداف انرژی، آمادگی و کیفیت در این نسخه آستانه‌های نمونه و قابل تنظیم‌اند.</p>
      <h2>جدول انحراف شاخص‌های کلیدی</h2><table><thead><tr><th>شاخص</th><th>عملکرد</th><th>هدف</th><th>انحراف عددی</th><th>انحراف درصدی</th><th>ارزیابی</th></tr></thead><tbody>${varianceRows}</tbody></table>
      <h2>پیشنهادهای مدیریتی و اقدامات پیگیری</h2><ol class="report-actions">${actionHtml}</ol>
      <h2>نقاط قابل توجه دوره</h2><div class="notes">
      <div class="note"><b>بالاترین تولید روزانه</b>${best?esc(best.dateLabel)+" • "+fmt(best.productionTons)+" تن":"—"}</div>
      <div class="note"><b>پایین‌ترین تولید روزانه</b>${worst?esc(worst.dateLabel)+" • "+fmt(worst.productionTons)+" تن":"—"}</div>
      <div class="note"><b>بیشترین توقف روزانه</b>${stopDay?esc(stopDay.dateLabel)+" • "+fmt(stopDay.downtimeMinutes)+" دقیقه":"—"}</div></div>
      ${includeDailyTable?'<h2>جدول عملکرد روزانه</h2><table><thead><tr><th>تاریخ</th><th>تولید سیمان<br>(تن)</th><th>هدف<br>(تن)</th><th>کلینکر<br>(تن)</th><th>برق کل<br>(kWh)</th><th>ویژه برق<br>(kWh/t)</th><th>توقف<br>(دقیقه)</th><th>آمادگی</th><th>کیفیت</th></tr></thead><tbody>'+tableRows+'</tbody></table>':""}
      <div class="foot"><span>وضعیت داده: نمایشی / آزمایشی — فاقد اتصال به سامانه واقعی کارخانه</span><span>تهیه‌شده توسط ORBITA</span></div>
      <script>window.onload=()=>setTimeout(()=>window.print(),450);</script></body></html>`;
    const popup=window.open("","_blank");
    if(!popup){alert("پنجره گزارش مسدود شد. اجازه بازشدن پنجره برای این سایت را فعال کنید.");return;}
    popup.document.open();popup.document.write(html);popup.document.close();
  };
  return <section className="panel management-pdf-builder" style={{marginTop:14,padding:16}}>
    <div className="panel-heading"><div><h3>گزارش‌ساز مدیریتی PDF</h3><small>ساخت گزارش رسمی با خلاصه مدیریتی، شاخص‌ها، نقاط قابل توجه و جدول روزانه</small></div><span className="demo-tag">خروجی PDF</span></div>
    <div className="management-pdf-controls">
      <label>نوع گزارش<select value={period} onChange={e=>setPeriod(e.target.value as "daily"|"weekly"|"monthly")}><option value="daily">روزانه</option><option value="weekly">هفتگی</option><option value="monthly">ماهانه</option></select></label>
      <label>تاریخ مبنا<select value={anchorDay} onChange={e=>setAnchorDay(Number(e.target.value))}>{ordered.map(d=><option key={d.day} value={d.day}>{d.dateLabel}</option>)}</select></label>
      <label className="management-pdf-check"><input type="checkbox" checked={includeDailyTable} onChange={e=>setIncludeDailyTable(e.target.checked)}/> درج جدول عملکرد روزانه</label>
      <button type="button" className="secondary-button" onClick={exportCsv}>دریافت داده‌ها (CSV)</button>
      <button type="button" className="primary-btn" onClick={generate}>ساخت و دریافت PDF</button>
    </div>
    <div className="manager-note">بازه انتخابی: {rows[0]?.dateLabel} تا {rows[rows.length-1]?.dateLabel} • {rows.length.toLocaleString("fa-IR")} روز • PDF برای ارائه مدیریتی و CSV برای تحلیل در Excel قابل دریافت است.</div>
  </section>;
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
      <InteractiveBarChart title="تولید روزانه در برابر برنامه" points={weeklyPlantData.map(day=>({label:day.dateLabel,value:day.productionTons,unit:"تن",target:day.targetTons,detail:`مصرف ویژه برق: ${day.electricityKwhPerTon} kWh/t • آمادگی تجهیزات: ${day.availabilityPct}٪ • کیفیت: ${day.qualityPassPct}٪ • توقف ثبت‌شده: ${downtimeEvents.filter(event=>event.dateLabel===day.dateLabel).reduce((sum,event)=>sum+event.durationMinutes,0)} دقیقه (جمع رویدادهای ثبت‌شده).`}))}/>
    </div>
    <div className="weekly-lower">
      
      <section className="panel daily-summary-panel"><div className="panel-heading"><div><h3>خلاصه روزانه عملکرد</h3><small>مقایسه شاخص‌های اصلی در هفت روز</small></div></div><div className="daily-summary-list">{weeklyPlantData.map(day=><div key={day.dateLabel}><b>{day.dateLabel}</b><span>برق {day.electricityKwhPerTon.toLocaleString("fa-IR")} kWh/t</span><span>آمادگی {day.availabilityPct.toLocaleString("fa-IR")}٪</span><span>کیفیت {day.qualityPassPct.toLocaleString("fa-IR")}٪</span></div>)}</div></section>
    </div>
    <div className="manager-note"><b>یادداشت مدیریتی:</b> افت تولید دوشنبه و جمعه هم‌زمان با ثبت توقفات نمونه دیده می‌شود. برای تصمیم واقعی، علت توقف باید توسط مسئول مربوطه تأیید و اثر تولید از داده معتبر خط محاسبه شود. همه اعداد این صفحه ساختگی و صرفاً برای نمایش قابلیت گزارش‌گیری هستند.</div>
  </section>;
}



type ManagedDowntime = {
  id:string; plantId:string; lineId:string; equipment:string; category:string; cause:string; rootCause?:string;
  startAt:string; endAt:string; lostProductionTons:number; owner:string; status:string; correctiveAction:string;
  actionDueDate?:string; actionCompletedAt?:string; effectiveness?:"در انتظار ارزیابی"|"موثر"|"غیرموثر"; effectivenessReviewedAt?:string;
};
const downtimeSeed:ManagedDowntime[] = monthlyDowntimeEvents.map((e,i)=>{
  const day=Number(e.dateLabel.replace(/[^۰-۹0-9]/g,"").replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))))||3+i*3;
  const startAt=`2026-12-${String(Math.min(31,day)).padStart(2,"0")}T${e.startTime.replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))}`;
  const endAt=new Date(new Date(startAt).getTime()+e.durationMinutes*60000).toISOString().slice(0,16);
  return {
    id:e.id, plantId:"plant-demo-central", lineId:i%2===0?"line-1":"line-2", equipment:e.equipment,
    category:e.category, cause:e.cause, startAt, endAt, lostProductionTons:e.lostProductionTons,
    owner:i%2===0?"سرپرست تعمیرات":"سرپرست تولید", status:e.status, correctiveAction:e.action
  };
});
const inputStyle:React.CSSProperties={width:"100%",padding:11,borderRadius:9,background:"#102235",color:"#e8f0f7",border:"1px solid #38516a",font:"inherit"};
function DowntimeManagement({plantId}:{plantId:string}) {
  const [records,setRecords]=useState<ManagedDowntime[]>(downtimeSeed);
  const [workOrders,setWorkOrders]=useState<DemoWorkOrder[]>([]);
  const [storageReady,setStorageReady]=useState(false);
  const [searchText,setSearchText]=useState("");
  const [marginPerTon,setMarginPerTon]=useState("0");
  const storageKey="cement-intelligence-demo-downtime-v1";
  useEffect(()=>{try{const saved=window.localStorage.getItem(storageKey);if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed))setRecords(parsed as ManagedDowntime[]);}}catch{/* ignore invalid demo browser storage */}setStorageReady(true);},[]);
  useEffect(()=>{if(!storageReady)return;try{window.localStorage.setItem(storageKey,JSON.stringify(records));window.dispatchEvent(new Event("cement-downtime-updated"));}catch{/* storage may be unavailable */}},[records,storageReady]);
  useEffect(()=>{const refresh=()=>{try{const raw=window.localStorage.getItem("cement-intelligence-demo-workorders-v1");setWorkOrders(raw?JSON.parse(raw) as DemoWorkOrder[]:maintenanceSeed);}catch{setWorkOrders(maintenanceSeed);}};refresh();window.addEventListener("cement-workorders-updated",refresh);window.addEventListener("storage",refresh);return()=>{window.removeEventListener("cement-workorders-updated",refresh);window.removeEventListener("storage",refresh);};},[]);
  const [lineId,setLineId]=useState("line-1");
  const [equipment,setEquipment]=useState("آسیاب مواد ۱");
  const [category,setCategory]=useState("فنی");
  const [cause,setCause]=useState("");
  const [rootCause,setRootCause]=useState("");
  const [startAt,setStartAt]=useState("2026-12-11T08:00");
  const [endAt,setEndAt]=useState("");
  const [lost,setLost]=useState("0");
  const [owner,setOwner]=useState("سرپرست شیفت");
  const [status,setStatus]=useState("در حال پیگیری");
  const [action,setAction]=useState("");
  const [actionDueDate,setActionDueDate]=useState("2026-12-19");
  const [filter,setFilter]=useState("همه");
  const plant=getPlantById(plantId);
  const scoped=records.filter(r=>r.plantId===plantId);
  const normalizedSearch=searchText.trim().toLocaleLowerCase("fa-IR");
  const visible=scoped.filter(r=>(filter==="همه"||r.status===filter)&&(!normalizedSearch||[r.id,r.equipment,r.category,r.cause,r.rootCause??"",r.owner,r.correctiveAction].some(v=>v.toLocaleLowerCase("fa-IR").includes(normalizedSearch))));
  const duration=(r:ManagedDowntime)=>r.endAt?Math.max(0,Math.round((new Date(r.endAt).getTime()-new Date(r.startAt).getTime())/60000)):Math.max(0,Math.round((Date.now()-new Date(r.startAt).getTime())/60000));
  const total=scoped.reduce((s,r)=>s+duration(r),0);
  const repeatedPatterns=Array.from(new Map(scoped.map(r=>[r.equipment+"::"+r.category,{equipment:r.equipment,category:r.category,records:scoped.filter(x=>x.equipment===r.equipment&&x.category===r.category)}])).values()).filter(group=>group.records.length>=2).map(group=>({ ...group,count:group.records.length,totalMinutes:group.records.reduce((sum,r)=>sum+duration(r),0),averageMinutes:group.records.reduce((sum,r)=>sum+duration(r),0)/group.records.length,lost:group.records.reduce((sum,r)=>sum+r.lostProductionTons,0),open:group.records.filter(r=>r.status==="در حال پیگیری").length})).sort((a,b)=>b.lost-a.lost||b.totalMinutes-a.totalMinutes||b.count-a.count);
  const repeatedEquipmentCount=new Set(repeatedPatterns.map(p=>p.equipment)).size;
  const localToday=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  const overdueActions=scoped.filter(r=>r.actionDueDate&&r.actionDueDate<localToday&&!r.actionCompletedAt);
  const completedActions=scoped.filter(r=>!!r.actionCompletedAt);
  const pendingReviews=scoped.filter(r=>!!r.actionCompletedAt&&(!r.effectiveness||r.effectiveness==="در انتظار ارزیابی"));
  const reviewedActions=scoped.filter(r=>r.effectiveness==="موثر"||r.effectiveness==="غیرموثر");
  const effectiveActions=reviewedActions.filter(r=>r.effectiveness==="موثر");
  const ineffectiveActions=reviewedActions.filter(r=>r.effectiveness==="غیرموثر");
  const effectivenessRate=reviewedActions.length?Math.round(effectiveActions.length/reviewedActions.length*100):null;
  const ownerWorkload=Array.from(new Map(scoped.map(r=>[r.owner,{owner:r.owner,records:scoped.filter(x=>x.owner===r.owner)}])).values()).map(group=>({...group,open:group.records.filter(r=>r.status!=="رفع شده").length,overdue:group.records.filter(r=>r.actionDueDate&&r.actionDueDate<localToday&&!r.actionCompletedAt).length,pending:group.records.filter(r=>!!r.actionCompletedAt&&(!r.effectiveness||r.effectiveness==="در انتظار ارزیابی")).length})).sort((a,b)=>b.overdue-a.overdue||b.open-a.open);
  const equipmentHealth=Array.from(new Map(scoped.map(r=>[r.equipment,{equipment:r.equipment,records:scoped.filter(x=>x.equipment===r.equipment)}])).values()).map(group=>{
    const closed=group.records.filter(r=>!!r.endAt&&new Date(r.endAt).getTime()>=new Date(r.startAt).getTime());
    const downtimeMinutes=closed.reduce((sum,r)=>sum+duration(r),0);
    const avgRepairMinutes=closed.length?downtimeMinutes/closed.length:null;
    const recurring=group.records.length>=2;
    const postActionRecurrences=group.records.reduce((sum,r)=>sum+(r.actionCompletedAt?group.records.filter(x=>x.id!==r.id&&new Date(x.startAt).getTime()>new Date(r.actionCompletedAt+"T23:59:59").getTime()).length:0),0);
    return {...group,count:group.records.length,closedCount:closed.length,downtimeMinutes,avgRepairMinutes,recurring,postActionRecurrences,openCount:group.records.filter(r=>!r.endAt).length};
  }).sort((a,b)=>b.downtimeMinutes-a.downtimeMinutes||b.count-a.count);
  const closedDowntimeEvents=scoped.filter(r=>!!r.endAt&&new Date(r.endAt).getTime()>=new Date(r.startAt).getTime());
  const totalClosedDowntimeMinutes=closedDowntimeEvents.reduce((sum,r)=>sum+duration(r),0);
  const mttrMinutes=closedDowntimeEvents.length?totalClosedDowntimeMinutes/closedDowntimeEvents.length:null;
  const repeatedEquipmentTotal=equipmentHealth.filter(e=>e.recurring).length;
  const equipmentWithValidDuration=equipmentHealth.filter(e=>e.closedCount>0).length;

  const toLatin=(value:string)=>value.replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  const equipmentKey=(value:string)=>toLatin(value).replace(/[\\d۰-۹]/g,"").replace(/\\s+/g,"").replace(/ي/g,"ی").replace(/ك/g,"ک").trim();
  const sameEquipment=(a:string,b:string)=>{const x=equipmentKey(a),y=equipmentKey(b);return x===y||x.includes(y)||y.includes(x);};
  const dayTime=(day:number,time:string)=>new Date(2026,11,day,Number(toLatin(time.split(":")[0]))||0,Number(toLatin(time.split(":")[1]))||0).getTime();
  const alarmEvents=simulatedAlarms.map(a=>{const parts=toLatin(a.time).match(/(\\d{1,2})[^\\d]+(\\d{1,2}):(\\d{2})/);return {...a,kind:"هشدار" as const,at:parts?dayTime(Number(parts[1]),parts[2]+":"+parts[3]):0};});
  const stopEvents=scoped.map(r=>({...r,kind:"توقف" as const,at:new Date(r.startAt).getTime()}));
  const orderEvents=workOrders.filter(w=>w.plantId===plantId).map(w=>({...w,kind:"دستورکار" as const,at:new Date(w.createdAt+"T12:00:00").getTime()}));
  const timeline=[...alarmEvents.filter(a=>a.at>0),...stopEvents,...orderEvents].filter(e=>Number.isFinite(e.at)).sort((a,b)=>a.at-b.at);
  const relatedPairs=alarmEvents.filter(a=>a.at>0).flatMap(a=>stopEvents.filter(s=>sameEquipment(a.equipment,s.equipment)&&Math.abs(s.at-a.at)<=36*60*60*1000).map(s=>({alarm:a,stop:s,hours:Math.round(Math.abs(s.at-a.at)/3600000)})));
  const linkedStops=new Set(relatedPairs.map(p=>p.stop.id));
  const linkedOrders=stopEvents.flatMap(s=>orderEvents.filter(w=>sameEquipment(s.equipment,w.equipment)&&Math.abs(w.at-s.at)<=7*24*60*60*1000).map(w=>({stop:s,order:w,days:Math.round(Math.abs(w.at-s.at)/86400000)})));

  const addRecord=(event:React.FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    if(!cause.trim()||!owner.trim()||!startAt||!action.trim()) return;
    if(endAt&&new Date(endAt)<new Date(startAt)) { window.alert("زمان پایان نمی‌تواند قبل از زمان شروع باشد."); return; }
    const record:ManagedDowntime={id:"DT-NEW-"+Date.now(),plantId,lineId,equipment,category,cause,rootCause:rootCause.trim(),startAt,endAt,lostProductionTons:Math.max(0,Number(lost)||0),owner,status,correctiveAction:action,actionDueDate,effectiveness:"در انتظار ارزیابی"};
    setRecords(current=>[record,...current]); setCause(""); setRootCause(""); setEndAt(""); setLost("0"); setAction("");
  };
  const setRecordStatus=(id:string,next:string)=>setRecords(current=>current.map(r=>r.id===id?{...r,status:next}:r));
  const updateCorrectiveAction=(id:string,patch:Partial<ManagedDowntime>)=>setRecords(current=>current.map(r=>r.id===id?{...r,...patch}:r));
  const exportCsv=()=>{const columns=["شناسه","تجهیز","خط تولید","دسته توقف","شرح علت اولیه","علت ریشه‌ای / فرضیه","زمان شروع","زمان پایان","مدت (دقیقه)","تولید ازدست‌رفته (تن)","مسئول","وضعیت","اقدام اصلاحی","مهلت اقدام","تاریخ انجام اقدام","اثربخشی"];const rows=visible.map(r=>[r.id,r.equipment,plant.lines.find(l=>l.id===r.lineId)?.name??r.lineId,r.category,r.cause,r.rootCause??"",r.startAt,r.endAt,duration(r),r.lostProductionTons,r.owner,r.status,r.correctiveAction,r.actionDueDate??"",r.actionCompletedAt??"",r.effectiveness??"در انتظار ارزیابی"]);const cell=(value:unknown)=>"\""+String(value??"").replace(/"/g,"\"\"")+"\"";const csv="\uFEFF"+[columns,...rows].map(row=>row.map(cell).join(",")).join("\r\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));const link=document.createElement("a");link.href=url;link.download="downtime-"+plantId+".csv";document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);};
  return <section className="monthly-section">
    <div className="section-title"><div><h2>مدیریت و دفتر ثبت توقفات</h2><small>{plant.name} • ثبت شروع و پایان، اثر تولید و مسئول پیگیری</small></div><span className="demo-tag">فرم عملیاتی نمایشی</span></div>
    <section className="panel" style={{padding:16,marginBottom:14}}>
       <div className="panel-heading"><div><h3>تحلیل الگوهای تکرارشونده توقف</h3><small>گروه‌بندی بر اساس تجهیز و دسته توقف؛ اولویت‌بندی بر پایه تولید ازدست‌رفته، مدت توقف و سپس تکرار</small></div><span className="demo-tag">تحلیل توصیفی</span></div>
       <div className="monthly-kpis" style={{marginTop:12,marginBottom:12}}>
         <article><small>الگوهای تکرارشونده</small><b>{repeatedPatterns.length.toLocaleString("fa-IR")}</b><span>تجهیز + دسته توقف</span></article>
         <article><small>تجهیزات درگیر</small><b>{repeatedEquipmentCount.toLocaleString("fa-IR")}</b><span>دارای حداقل دو رخداد هم‌دسته</span></article>
         <article><small>توقف در گروه‌های تکراری</small><b>{(repeatedPatterns.reduce((sum,p)=>sum+p.totalMinutes,0)/60).toFixed(1).replace(".", "٫")} ساعت</b><span>جمع مدت رخدادهای این گروه‌ها</span></article>
         <article><small>تولید ازدست‌رفته ثبت‌شده</small><b>{repeatedPatterns.reduce((sum,p)=>sum+p.lost,0).toLocaleString("fa-IR")} تن</b><span>فقط برآوردهای واردشده در فرم</span></article>
       </div>
       <div className="downtime-card-stack">
         <div className="downtime-row downtime-head"><span>تجهیز</span><span>دسته توقف</span><span>تکرار / میانگین مدت</span><span>مدت کل / تولید ازدست‌رفته</span><span>پیگیری باز</span></div>
         {repeatedPatterns.map(pattern=><div className="downtime-row" key={pattern.equipment+"-"+pattern.category}>
           <b>{pattern.equipment}</b><span>{pattern.category}</span><span>{pattern.count.toLocaleString("fa-IR")} رخداد<small>میانگین {Math.round(pattern.averageMinutes).toLocaleString("fa-IR")} دقیقه</small></span><span>{Math.round(pattern.totalMinutes).toLocaleString("fa-IR")} دقیقه<small>{pattern.lost.toLocaleString("fa-IR")} تن</small></span><span className={pattern.open?"pending":"resolved"}>{pattern.open.toLocaleString("fa-IR")} مورد باز</span>
         </div>)}
         {!repeatedPatterns.length&&<p style={{padding:14,color:"#aebdca"}}>در داده‌های فعلی، هنوز دو رخداد هم‌تجهیز و هم‌دسته برای تشکیل الگوی تکرارشونده ثبت نشده است.</p>}
       </div>
       <div className="manager-note">تفسیر: تکرار در یک تجهیز و دسته، علامت اولویت‌بندی بررسی است و به‌تنهایی اثبات‌کننده علت مشترک نیست. برای تحلیل علت ریشه‌ای، کد علت استاندارد، زمان‌بندی دقیق، وضعیت بار و تأیید مسئول فنی لازم است. مدت توقف رویدادهای باز تا لحظه مشاهده محاسبه می‌شود.</div>
     </section>
     
    <section className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>ردیابی زنجیره هشدار، توقف و تعمیرات</h3><small>هم‌بستگی زمانی و تجهیزی بین هشدارهای نمونه، توقفات و دستورکارهای ثبت‌شده</small></div><span className="demo-tag">تحلیل ارتباط احتمالی</span></div>
      <div className="monthly-kpis" style={{marginTop:12,marginBottom:12}}>
        <article><small>هشدارهای نزدیک به توقف</small><b>{relatedPairs.length.toLocaleString("fa-IR")}</b><span>همان تجهیز • فاصله حداکثر ۳۶ ساعت</span></article>
        <article><small>توقفات دارای ارتباط زمانی</small><b>{linkedStops.size.toLocaleString("fa-IR")}</b><span>از {stopEvents.length.toLocaleString("fa-IR")} توقف ثبت‌شده</span></article>
        <article><small>توقفات مرتبط با دستورکار</small><b>{new Set(linkedOrders.map(x=>x.stop.id)).size.toLocaleString("fa-IR")}</b><span>دستورکار همان تجهیز • فاصله حداکثر ۷ روز</span></article>
        <article><small>دستورکارهای مرتبط</small><b>{new Set(linkedOrders.map(x=>x.order.id)).size.toLocaleString("fa-IR")}</b><span>از سوابق تعمیرات همین کارخانه</span></article>
      </div>
      <div className="downtime-card-stack">
        <div className="downtime-row downtime-head"><span>زمان</span><span>نوع رخداد</span><span>تجهیز / شناسه</span><span>شرح / وضعیت</span><span>ارتباط زمانی</span></div>
        {timeline.map(event=><div className="downtime-row" key={event.kind+"-"+event.id}>
          <span>{new Date(event.at).toLocaleString("fa-IR",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</span>
          <span><b>{event.kind}</b></span>
          <span>{event.equipment}<small>{event.id}</small></span>
          <span>{event.kind==="هشدار"?event.signal:event.kind==="توقف"?event.cause:event.description}<small>{event.kind==="هشدار"?event.severity:event.kind==="توقف"?event.status:event.status}</small></span>
          <span>{event.kind==="هشدار"?relatedPairs.filter(p=>p.alarm.id===event.id).length+" توقف نزدیک":event.kind==="توقف"?(linkedStops.has(event.id)?"هشدار نزدیک":"بدون هشدار نزدیک"):linkedOrders.some(x=>x.order.id===event.id)?"مرتبط با توقف":"بدون توقف نزدیک"}</span>
        </div>)}
        {!timeline.length&&<p style={{padding:14,color:"#aebdca"}}>برای این کارخانه هنوز رخدادی برای نمایش وجود ندارد.</p>}
      </div>
      <div style={{marginTop:14}}>
        <b>زنجیره‌های قابل بررسی</b>
        {relatedPairs.map(pair=><div key={pair.alarm.id+"-"+pair.stop.id} style={{padding:12,marginTop:8,border:"1px solid #38516a",borderRadius:9}}>
          <b>{pair.alarm.equipment}</b><p style={{margin:"6px 0",color:"#c8d6e3"}}>{pair.alarm.id} ({pair.alarm.time}) ← {pair.stop.id} ({new Date(pair.stop.at).toLocaleString("fa-IR")})</p>
          <small style={{color:"#aebdca"}}>فاصله زمانی: {pair.hours.toLocaleString("fa-IR")} ساعت • {pair.stop.cause}</small>
          <div className="manager-note">ارتباط احتمالی بر اساس تجهیز و نزدیکی زمانی است؛ این هم‌زمانی علت توقف را اثبات نمی‌کند.</div>
        </div>)}
        {linkedOrders.map(link=><div key={link.stop.id+"-"+link.order.id} style={{padding:12,marginTop:8,border:"1px solid #38516a",borderRadius:9}}>
          <b>{link.stop.equipment}: {link.stop.id} ← {link.order.id}</b><p style={{margin:"6px 0",color:"#c8d6e3"}}>{link.order.workType} • {link.order.description}</p>
          <small style={{color:"#aebdca"}}>تاریخ دستورکار: {link.order.createdAt} • وضعیت: {link.order.status} • اختلاف زمانی: {link.days.toLocaleString("fa-IR")} روز</small>
        </div>)}
        {!relatedPairs.length&&!linkedOrders.length&&<p style={{color:"#aebdca",marginTop:8}}>هنوز زنجیره قابل بررسی با قواعد فعلی شناسایی نشده است.</p>}
      </div>
      <div className="manager-note">روش تحلیل: تطبیق نام تجهیز، سپس فاصله زمانی هشدار تا توقف (حداکثر ۳۶ ساعت) و توقف تا دستورکار (حداکثر ۷ روز). زمان رخدادها از داده‌های نمایشی استخراج شده‌اند. این خروجی صرفاً برای اولویت‌بندی بررسی است و رابطه علت‌ومعلولی را تأیید نمی‌کند.</div>
    </section>
    <section className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>تحلیل شواهد و فرضیه‌های علت ریشه‌ای</h3><small>ترکیب توقفات تکراری با سوابق دستورکار، چک‌لیست، قطعات و گزارش تکنسین</small></div><span className="demo-tag">RCA کمکی • قابل اعتبارسنجی</span></div>
      <div className="monthly-kpis" style={{marginTop:12,marginBottom:12}}>
        <article><small>الگوهای نیازمند بررسی</small><b>{repeatedPatterns.length.toLocaleString("fa-IR")}</b><span>الگوهای دارای حداقل دو توقف</span></article>
        <article><small>دستورکارهای مرتبط</small><b>{workOrders.filter(w=>w.plantId===plantId&&repeatedPatterns.some(p=>sameEquipment(p.equipment,w.equipment))).length.toLocaleString("fa-IR")}</b><span>بر اساس تطبیق تجهیز</span></article>
        <article><small>موارد چک‌لیست باز</small><b>{workOrders.filter(w=>w.plantId===plantId&&repeatedPatterns.some(p=>sameEquipment(p.equipment,w.equipment))).reduce((n,w)=>n+(w.checklist??[]).filter(c=>c.result==="نیاز به پیگیری").length,0).toLocaleString("fa-IR")}</b><span>نیازمند تعیین تکلیف</span></article>
        <article><small>ساعات کار ثبت‌شده</small><b>{workOrders.filter(w=>w.plantId===plantId&&repeatedPatterns.some(p=>sameEquipment(p.equipment,w.equipment))).reduce((n,w)=>n+(w.workLogs??[]).reduce((h,l)=>h+l.hours,0),0).toLocaleString("fa-IR")}</b><span>از گزارش تکنسین‌ها</span></article>
      </div>
      <div style={{display:"grid",gap:10}}>
        {repeatedPatterns.map(pattern=>{
          const related=workOrders.filter(w=>w.plantId===plantId&&sameEquipment(pattern.equipment,w.equipment));
          const pending=related.reduce((n,w)=>n+(w.checklist??[]).filter(c=>c.result==="نیاز به پیگیری").length,0);
          const nonconformities=related.reduce((n,w)=>n+(w.checklist??[]).filter(c=>c.result==="عدم انطباق").length,0);
          const hours=related.reduce((n,w)=>n+(w.workLogs??[]).reduce((h,l)=>h+l.hours,0),0);
          const partCounts=new Map<string,number>();
          related.forEach(w=>(w.partsUsed??[]).forEach(part=>partCounts.set(part.name,(partCounts.get(part.name)??0)+part.quantity)));
          const repeatedParts=Array.from(partCounts.entries()).filter(([,count])=>count>=2);
          const openOrders=related.filter(w=>w.status!=="بسته"&&w.status!=="تکمیل‌شده");
          const hasCorrective=related.some(w=>w.workType==="تعمیر اصلاحی");
          return <article key={pattern.equipment+"-"+pattern.category} style={{padding:14,border:"1px solid #38516a",borderRadius:10}}>
            <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><b>{pattern.equipment} • {pattern.category}</b><span className="pending">{pattern.count.toLocaleString("fa-IR")} توقف تکراری</span></div>
            <div className="monthly-kpis" style={{marginTop:10,marginBottom:8}}>
              <article><small>توقف / مدت کل</small><b>{pattern.count.toLocaleString("fa-IR")} / {Math.round(pattern.totalMinutes).toLocaleString("fa-IR")} دقیقه</b></article>
              <article><small>دستورکار مرتبط</small><b>{related.length.toLocaleString("fa-IR")}</b></article>
              <article><small>دستورکار باز</small><b>{openOrders.length.toLocaleString("fa-IR")}</b></article>
              <article><small>ساعت کار</small><b>{hours.toLocaleString("fa-IR")}</b></article>
            </div>
            <div style={{display:"grid",gap:6,color:"#c8d6e3",fontSize:13}}>
              <div><b>شواهد ثبت‌شده:</b> {related.length?related.map(w=>w.id+" ("+w.workType+"، "+w.status+")").join(" • "):"دستورکار هم‌تجهیز در داده‌های فعلی یافت نشد."}</div>
              {pending>0&&<div>• {pending.toLocaleString("fa-IR")} مورد چک‌لیست هنوز نیازمند پیگیری است.</div>}
              {nonconformities>0&&<div>• {nonconformities.toLocaleString("fa-IR")} عدم انطباق در چک‌لیست‌ها ثبت شده است.</div>}
              {repeatedParts.length>0&&<div>• مصرف تکراری اقلام: {repeatedParts.map(([name,count])=>name+" ("+count+")").join("، ")}.</div>}
              {related.some(w=>(w.technicianNotes??"").trim())&&<div>• یادداشت تکنسین: {related.filter(w=>(w.technicianNotes??"").trim()).map(w=>w.technicianNotes).join("؛ ")}</div>}
              {related.some(w=>(w.workLogs??[]).length>0)&&<div>• {related.reduce((n,w)=>n+(w.workLogs??[]).length,0).toLocaleString("fa-IR")} گزارش فعالیت تکنسین در سوابق موجود است.</div>}
            </div>
            <div className="manager-note" style={{marginTop:10}}>
              <b>فرضیه‌های قابل بررسی:</b>
              {pending>0||nonconformities>0?" ابتدا موارد باز و عدم انطباق چک‌لیست توسط سرپرست فنی تعیین تکلیف شود. ":" "}
              {repeatedParts.length>0?" تکرار مصرف قطعه، سیگنال بررسی سوابق همان قطعه و کیفیت اقدام قبلی است. ":" "}
              {hasCorrective&&pattern.count>=2?" با وجود ثبت تعمیر اصلاحی و تکرار توقف، اثربخشی اقدام قبلی و کامل‌بودن بررسی علت بازبینی شود. ":" "}
              {!related.length?" برای این الگو هنوز شواهد تعمیراتی کافی ثبت نشده؛ سوابق فنی و اندازه‌گیری‌های مجاز باید تکمیل شوند. ":" "}
              نتیجه نهایی باید با بررسی مسئول فنی و شواهد معتبر تأیید شود.
            </div>
          </article>;
        })}
        {!repeatedPatterns.length&&<p style={{color:"#aebdca"}}>پس از ثبت حداقل دو توقف هم‌تجهیز و هم‌دسته، پرونده شواهد این بخش ساخته می‌شود.</p>}
      </div>
      <div className="manager-note">محدودیت مهم: این بخش موتور استنتاج قطعی یا مدل یادگیری ماشین نیست. فقط داده‌های ثبت‌شده را کنار هم قرار می‌دهد و مسیر بررسی را پیشنهاد می‌کند؛ هم‌زمانی، تکرار قطعه یا وجود عدم انطباق به‌تنهایی علت خرابی را اثبات نمی‌کند. هیچ فرمانی به PLC یا DCS ارسال نمی‌شود.</div>
    </section>
    <section className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>داشبورد سلامت و قابلیت اطمینان تجهیزات</h3><small>پایش بر اساس توقفات ثبت‌شده؛ اولویت‌بندی توصیفی، نه پیش‌بینی قطعی خرابی</small></div><span className="demo-tag">تحلیل سوابق توقف</span></div>
      <div className="monthly-kpis" style={{marginTop:12,marginBottom:12}}>
        <article><small>تجهیزات دارای سابقه توقف</small><b>{equipmentHealth.length.toLocaleString("fa-IR")}</b><span>تجهیزات یکتای ثبت‌شده</span></article>
        <article><small>تجهیزات با توقف تکراری</small><b>{repeatedEquipmentTotal.toLocaleString("fa-IR")}</b><span>حداقل دو رخداد ثبت‌شده</span></article>
        <article><small>میانگین زمان تعمیر (MTTR)</small><b>{mttrMinutes===null?"داده ناکافی":Math.round(mttrMinutes).toLocaleString("fa-IR")+" دقیقه"}</b><span>{closedDowntimeEvents.length.toLocaleString("fa-IR")} توقف دارای زمان پایان معتبر</span></article>
        <article><small>میانگین فاصله بین خرابی‌ها (MTBF)</small><b>داده ناکافی</b><span>نیازمند ساعات کارکرد واقعی هر تجهیز</span></article>
      </div>
      <div className="downtime-card-stack">
        <div className="downtime-row downtime-head"><span>تجهیز / اولویت بررسی</span><span>تعداد توقف</span><span>مدت توقف معتبر</span><span>MTTR تجهیز</span><span>رخداد پس از اقدام</span></div>
        {equipmentHealth.map((e,index)=><div className="downtime-row" key={e.equipment}>
          <b>{e.equipment}<small>{index===0?"اولویت بررسی بالاتر بر اساس مدت توقف":e.recurring?"دارای توقف تکراری":"سوابق محدود"}</small></b>
          <span>{e.count.toLocaleString("fa-IR")}<small>{e.openCount.toLocaleString("fa-IR")} توقف باز</small></span>
          <span>{e.closedCount?Math.round(e.downtimeMinutes).toLocaleString("fa-IR")+" دقیقه":"داده ناکافی"}<small>{e.closedCount.toLocaleString("fa-IR")} رخداد بسته‌شده</small></span>
          <span>{e.avgRepairMinutes===null?"داده ناکافی":Math.round(e.avgRepairMinutes).toLocaleString("fa-IR")+" دقیقه"}</span>
          <span>{e.postActionRecurrences.toLocaleString("fa-IR")}<small>همان تجهیز پس از تاریخ تکمیل اقدام</small></span>
        </div>)}
        {!equipmentHealth.length&&<p style={{padding:14,color:"#aebdca"}}>برای این کارخانه هنوز سابقه توقفی ثبت نشده است.</p>}
      </div>
      <div className="manager-note">روش محاسبه: MTTR از میانگین مدت توقف رخدادهایی محاسبه می‌شود که زمان شروع و پایان معتبر دارند. MTBF بدون ساعات کارکرد واقعی و تفکیک‌شده هر تجهیز محاسبه نمی‌شود؛ بنابراین عمداً عددی نمایش داده نشده است. اولویت بررسی تجهیزات در این جدول صرفاً بر اساس مجموع زمان توقف معتبر و سپس تعداد رخداد مرتب شده است. رخداد پس از اقدام فقط هم‌زمانی پس از تاریخ تکمیل را نشان می‌دهد و اثبات‌کننده شکست اقدام نیست.</div>
    </section>
    <section className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>مرکز پایش تعهدات و اقدامات اصلاحی</h3><small>وضعیت مهلت، تکمیل و اثربخشی اقدامات ثبت‌شده؛ اولویت‌بندی بر اساس تعهدات معوق</small></div><span className="demo-tag">نمای مدیریتی</span></div>
      <div className="monthly-kpis" style={{marginTop:12,marginBottom:12}}>
        <article><small>اقدامات معوق</small><b>{overdueActions.length.toLocaleString("fa-IR")}</b><span>مهلت گذشته و تکمیل ثبت نشده</span></article>
        <article><small>اقدامات تکمیل‌شده</small><b>{completedActions.length.toLocaleString("fa-IR")}</b><span>دارای تاریخ انجام</span></article>
        <article><small>در انتظار ارزیابی اثربخشی</small><b>{pendingReviews.length.toLocaleString("fa-IR")}</b><span>انجام شده، ارزیابی نشده</span></article>
        <article><small>اقدامات غیرمؤثر</small><b>{ineffectiveActions.length.toLocaleString("fa-IR")}</b><span>نیازمند بازنگری اقدام یا علت</span></article>
        <article><small>نرخ اثربخشی اقدامات ارزیابی‌شده</small><b>{effectivenessRate===null?"—":effectivenessRate.toLocaleString("fa-IR")+"٪"}</b><span>{reviewedActions.length.toLocaleString("fa-IR")} ارزیابی ثبت‌شده؛ فقط مؤثر ÷ کل ارزیابی‌ها</span></article>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:12}}>
        <div style={{border:"1px solid #38516a",borderRadius:10,padding:12}}>
          <b>تعهدات معوق برای پیگیری فوری</b>
          {overdueActions.slice().sort((a,b)=>(a.actionDueDate??"").localeCompare(b.actionDueDate??"")).slice(0,6).map(r=><div key={r.id} style={{padding:"9px 0",borderBottom:"1px solid #294156",display:"grid",gap:4}}>
            <b>{r.equipment} • {r.id}</b><small style={{color:"#f0bd76"}}>مهلت: {r.actionDueDate} • مسئول: {r.owner}</small><small style={{color:"#c8d6e3"}}>{r.correctiveAction}</small>
          </div>)}
          {!overdueActions.length&&<p style={{color:"#aebdca",marginBottom:0}}>در حال حاضر اقدام معوقی با مهلت ثبت‌شده وجود ندارد.</p>}
        </div>
        <div style={{border:"1px solid #38516a",borderRadius:10,padding:12}}>
          <b>بار تعهدات به تفکیک مسئول</b>
          <div className="downtime-card-stack" style={{marginTop:8}}>
            <div className="downtime-row downtime-head"><span>مسئول</span><span>توقفات باز</span><span>اقدام معوق</span><span>در انتظار ارزیابی</span></div>
            {ownerWorkload.map(group=><div className="downtime-row" key={group.owner}><b>{group.owner}</b><span>{group.open.toLocaleString("fa-IR")}</span><span className={group.overdue?"pending":"resolved"}>{group.overdue.toLocaleString("fa-IR")}</span><span>{group.pending.toLocaleString("fa-IR")}</span></div>)}
            {!ownerWorkload.length&&<p style={{color:"#aebdca"}}>داده‌ای برای تفکیک مسئولیت وجود ندارد.</p>}
          </div>
        </div>
      </div>
      <div className="manager-note">تعریف شاخص: اقدام معوق یعنی تاریخ سررسید گذشته و تاریخ تکمیل ثبت نشده باشد. نرخ اثربخشی فقط از اقداماتی محاسبه می‌شود که ارزیابی آن‌ها «مؤثر» یا «غیرمؤثر» ثبت شده است؛ موارد در انتظار ارزیابی وارد مخرج نمی‌شوند. مسئولیت فعلی بر اساس فیلد «مسئول پیگیری» هر توقف گروه‌بندی شده است.</div>
    </section>
    <div className="monthly-kpis"><article><small>تعداد توقفات این کارخانه</small><b>{scoped.length.toLocaleString("fa-IR")}</b><span>شامل سوابق نمونه و ثبت‌های این نشست</span></article><article><small>مدت توقف تجمیعی</small><b>{(total/60).toFixed(1).replace(".", "٫")} ساعت</b><span>محاسبه از زمان شروع و پایان</span></article><article><small>در حال پیگیری</small><b>{scoped.filter(r=>r.status==="در حال پیگیری").length.toLocaleString("fa-IR")}</b><span>نیازمند اقدام مسئول</span></article><article><small>تولید ازدست‌رفته</small><b>{scoped.reduce((s,r)=>s+r.lostProductionTons,0).toLocaleString("fa-IR")} تن</b><span>برآورد ثبت‌شده</span></article><article><small>ارزش تقریبی تولید ازدست‌رفته</small><b>{(scoped.reduce((s,r)=>s+r.lostProductionTons,0)*Math.max(0,Number(marginPerTon)||0)).toLocaleString("fa-IR")} تومان</b><span>بر اساس حاشیه مشارکت واردشده</span></article></div>
    <section className="panel" style={{padding:14,marginBottom:14}}><label style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",fontSize:12,color:"#cbd8e2"}}><b>حاشیه مشارکت هر تن محصول (تومان)</b><input type="number" min="0" value={marginPerTon} onChange={e=>setMarginPerTon(e.target.value)} style={{...inputStyle,width:220}} placeholder="مبلغ را وارد کنید"/><small>برای برآورد مالی تولید ازدست‌رفته؛ مقدار پیش‌فرض صفر است و باید توسط واحد مالی تعیین شود.</small></label></section>
    <section className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>ثبت توقف جدید</h3><small>فیلدهای ستاره‌دار الزامی‌اند؛ با خالی‌گذاشتن پایان، توقف باز ثبت می‌شود.</small></div></div>
      <form onSubmit={addRecord} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:12}}>
        <label>خط تولید<select value={lineId} onChange={e=>setLineId(e.target.value)} style={inputStyle}>{plant.lines.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
        <label>تجهیز<select value={equipment} onChange={e=>setEquipment(e.target.value)} style={inputStyle}>{["سنگ‌شکن","آسیاب مواد ۱","پیش‌گرمکن","کوره دوار","فن ID","خنک‌کن کلینکر","آسیاب سیمان ۲","سپراتور خط ۲","سیلو و بارگیری"].map(x=><option key={x}>{x}</option>)}</select></label>
        <label>دسته توقف<select value={category} onChange={e=>setCategory(e.target.value)} style={inputStyle}>{["فنی","برق","ابزار دقیق","فرایندی","مواد اولیه","برنامه‌ریزی‌شده","سایر"].map(x=><option key={x}>{x}</option>)}</select></label>
        <label>زمان شروع *<input required type="datetime-local" value={startAt} onChange={e=>setStartAt(e.target.value)} style={inputStyle}/></label>
        <label>زمان پایان<input type="datetime-local" value={endAt} onChange={e=>setEndAt(e.target.value)} style={inputStyle}/></label>
        <label>تولید ازدست‌رفته (تن)<input type="number" min="0" step="0.1" value={lost} onChange={e=>setLost(e.target.value)} style={inputStyle}/></label>
        <label>علت / شرح توقف *<input required value={cause} onChange={e=>setCause(e.target.value)} placeholder="شرح اولیه رویداد" style={inputStyle}/></label>
        <label>علت ریشه‌ای یا فرضیه اولیه<input value={rootCause} onChange={e=>setRootCause(e.target.value)} placeholder="در صورت نامشخص‌بودن، فرضیه را ثبت کنید" style={inputStyle}/></label>
        <label>مسئول پیگیری *<input required value={owner} onChange={e=>setOwner(e.target.value)} style={inputStyle}/></label>
        <label>وضعیت<select value={status} onChange={e=>setStatus(e.target.value)} style={inputStyle}><option>در حال پیگیری</option><option>رفع شده</option><option>برنامه‌ریزی‌شده</option></select></label>
        <label>مهلت اجرای اقدام اصلاحی<input required type="date" value={actionDueDate} onChange={e=>setActionDueDate(e.target.value)} style={inputStyle}/></label>
        <label style={{gridColumn:"1 / -1"}}>اقدام اصلاحی / توضیحات *<textarea required value={action} onChange={e=>setAction(e.target.value)} rows={2} style={inputStyle}/></label>
        <div style={{gridColumn:"1 / -1",display:"flex",justifyContent:"flex-start"}}><button type="submit" className="primary-button" style={{padding:"11px 22px",border:0,borderRadius:9,cursor:"pointer"}}>ثبت توقف</button></div>
      </form>
    </section>
    <section className="panel" style={{padding:16}}>
      <div className="panel-heading" style={{alignItems:"flex-start",gap:10,flexWrap:"wrap"}}><div><h3>دفتر توقفات</h3><small>مدت توقف برای رویدادهای باز تا همین لحظه محاسبه می‌شود.</small></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><input value={searchText} onChange={e=>setSearchText(e.target.value)} placeholder="جست‌وجوی تجهیز، علت یا مسئول..." style={{...inputStyle,width:230}}/><select value={filter} onChange={e=>setFilter(e.target.value)} style={{...inputStyle,maxWidth:170}}><option>همه</option><option>در حال پیگیری</option><option>رفع شده</option><option>برنامه‌ریزی‌شده</option></select><button type="button" onClick={exportCsv} className="primary-button" style={{padding:"9px 13px",border:0,borderRadius:8,cursor:"pointer"}}>خروجی CSV</button></div></div>
      <div className="downtime-card-stack"><div className="downtime-row downtime-head"><span>تجهیز / خط</span><span>علت / دسته</span><span>شروع و پایان</span><span>مدت / اثر</span><span>وضعیت / مسئول</span></div>
      {visible.map(r=><details className="downtime-record" key={r.id}><summary className="downtime-row"><span><b>{r.equipment}</b><small>{plant.lines.find(l=>l.id===r.lineId)?.name??r.lineId} • {r.id}</small></span><span><b>{r.category}</b><small>{r.cause}</small>{r.rootCause&&<small>علت ریشه‌ای/فرضیه: {r.rootCause}</small>}</span><span>{new Date(r.startAt).toLocaleString("fa-IR")}<small>{r.endAt?new Date(r.endAt).toLocaleString("fa-IR"):"هنوز باز است"}</small></span><span>{duration(r).toLocaleString("fa-IR")} دقیقه<small>{r.lostProductionTons.toLocaleString("fa-IR")} تن</small></span><span className={r.status==="رفع شده"?"resolved":"pending"}>{r.status}<small>{r.owner}</small></span></summary><div className="downtime-action"><b>اقدام اصلاحی:</b> {r.correctiveAction}
        <div style={{display:"flex",gap:12,flexWrap:"wrap",marginTop:8,color:"#c8d6e3"}}><span>مهلت: {r.actionDueDate??"تعیین‌نشده"}</span><span>انجام: {r.actionCompletedAt??"ثبت نشده"}</span><span>اثربخشی: {r.effectiveness??"در انتظار ارزیابی"}</span></div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10,alignItems:"center"}}>
          <button type="button" onClick={()=>updateCorrectiveAction(r.id,{actionCompletedAt:new Date().toISOString().slice(0,10),effectiveness:"در انتظار ارزیابی"})} style={{padding:7,borderRadius:7,cursor:"pointer"}}>ثبت انجام اقدام</button>
          <label style={{display:"flex",alignItems:"center",gap:6}}>ارزیابی اثربخشی <select value={r.effectiveness??"در انتظار ارزیابی"} onChange={e=>updateCorrectiveAction(r.id,{effectiveness:e.target.value as ManagedDowntime["effectiveness"],effectivenessReviewedAt:new Date().toISOString().slice(0,10)})} style={{...inputStyle,width:150,padding:7}}><option>در انتظار ارزیابی</option><option>موثر</option><option>غیرموثر</option></select></label>
        </div>
        <div style={{marginTop:6}}> <b>ارزش تقریبی تولید ازدست‌رفته:</b> {(r.lostProductionTons*Math.max(0,Number(marginPerTon)||0)).toLocaleString("fa-IR")} تومان <small>(بر پایه حاشیه مشارکت واردشده)</small></div><div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}><button type="button" onClick={()=>setRecordStatus(r.id,"در حال پیگیری")} style={{padding:7,borderRadius:7,cursor:"pointer"}}>در حال پیگیری</button><button type="button" onClick={()=>setRecordStatus(r.id,"رفع شده")} style={{padding:7,borderRadius:7,cursor:"pointer"}}>علامت‌گذاری رفع‌شده</button></div></div></details>)}
      {!visible.length&&<p style={{padding:16,color:"#aebdca"}}>برای این فیلتر رویدادی ثبت نشده است.</p>}</div>
    </section>
    <div className="manager-note">ثبت‌ها در حافظه محلی همین مرورگر ذخیره می‌شوند و پس از بارگذاری مجدد صفحه باقی می‌مانند؛ اما هنوز بین دستگاه‌ها و کاربران همگام نیستند. خروجی CSV فقط سوابق قابل مشاهده پس از اعمال فیلتر و جست‌وجو را صادر می‌کند. برای ثبت سازمانی، تاریخچه ممیزی و همگام‌سازی CMMS در مرحله اتصال واقعی، پایگاه داده و API اضافه خواهد شد.</div>
  </section>;
}

type DemoChecklistItem={id:string;label:string;result:"انجام شد"|"عدم انطباق"|"نیاز به پیگیری";note?:string};
type DemoWorkLog={id:string;date:string;technician:string;hours:number;activity:string};
type DemoWorkOrder={id:string;plantId:string;equipment:string;workType:string;priority:string;description:string;assignee:string;dueDate:string;status:string;createdAt:string;partsUsed?:{partId:string;name:string;code:string;quantity:number;unit:string}[];checklist?:DemoChecklistItem[];technicianNotes?:string;supervisorApproved?:boolean;completedAt?:string;workLogs?:DemoWorkLog[]};
const defaultMaintenanceChecklist=():DemoChecklistItem[]=>["تأیید هماهنگی و ایمنی کار توسط مسئول مجاز","بازبینی ظاهری و ثبت وضعیت تجهیز","ثبت نتایج اندازه‌گیری‌ها و مشاهدات","ثبت قطعات و اقلام مصرف‌شده","بازبینی نهایی و اعلام وضعیت تجهیز"].map((label,i)=>({id:"CHK-"+(i+1),label,result:"نیاز به پیگیری"}));
const maintenanceSeed:DemoWorkOrder[]=equipmentLifecycle.map((e,i)=>({id:e.workOrder,plantId:"plant-demo-central",equipment:e.equipment,workType:i===2?"PM برنامه‌ای":"تعمیر اصلاحی",priority:i===0?"بحرانی":i===1?"بالا":"متوسط",description:e.history[0]?.detail??"بازرسی تجهیز",assignee:e.responsibleTeam,dueDate:"2026-12-"+String(12+i*5).padStart(2,"0"),status:i===2?"در حال اجرا":"باز",createdAt:"2026-12-11"}));
function MaintenanceWorkspace({plantId}:{plantId:string}){
  const [orders,setOrders]=useState<DemoWorkOrder[]>(maintenanceSeed);
  const [ready,setReady]=useState(false);
 const todayKey=new Date().toLocaleDateString("fa-IR");
  const [filter,setFilter]=useState("همه");
  const [search,setSearch]=useState("");
  const [equipment,setEquipment]=useState("آسیاب مواد");
  const [workType,setWorkType]=useState("تعمیر اصلاحی");
  const [priority,setPriority]=useState("متوسط");
  const [description,setDescription]=useState("");
  const [assignee,setAssignee]=useState("تعمیرات مکانیک");
  const [dueDate,setDueDate]=useState("2026-12-15");
  const [partId,setPartId]=useState("");
  const [partQuantity,setPartQuantity]=useState("1");
  const [historyEquipment,setHistoryEquipment]=useState("آسیاب مواد");
  const storageKey="cement-intelligence-demo-workorders-v1";
  useEffect(()=>{try{const raw=window.localStorage.getItem(storageKey);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setOrders(parsed as DemoWorkOrder[]);}}catch{/* ignore invalid demo data */}setReady(true);},[]);
  useEffect(()=>{if(!ready)return;try{window.localStorage.setItem(storageKey,JSON.stringify(orders));window.dispatchEvent(new Event("cement-workorders-updated"));}catch{/* browser storage unavailable */}},[orders,ready]);
  useEffect(()=>{const refresh=()=>{try{const raw=window.localStorage.getItem(storageKey);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setOrders(parsed as DemoWorkOrder[]);}}catch{/* ignore invalid demo data */}};window.addEventListener("cement-workorders-updated",refresh);return()=>window.removeEventListener("cement-workorders-updated",refresh);},[]);
  const scoped=orders.filter(o=>o.plantId===plantId);
  const q=search.trim().toLocaleLowerCase("fa-IR");
  const visible=scoped.filter(o=>(filter==="همه"||o.status===filter)&&(!q||[o.id,o.equipment,o.description,o.assignee,o.workType].some(v=>v.toLocaleLowerCase("fa-IR").includes(q))));
  const addOrder=(event:React.FormEvent<HTMLFormElement>)=>{event.preventDefault();if(!description.trim()||!assignee.trim())return;let partsUsed:DemoWorkOrder["partsUsed"]=[];
    if(partId){const qty=Math.max(1,Math.floor(Number(partQuantity)||1));let inventory=sparePartSeed;try{const raw=window.localStorage.getItem("cement-intelligence-demo-spares-v1");if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))inventory=parsed as DemoSparePart[];}}catch{/* use demo seed */}
      const selected=inventory.find(p=>p.id===partId&&p.plantId===plantId);if(!selected||selected.stock<qty){window.alert("موجودی این قطعه برای مقدار درخواستی کافی نیست.");return;}
      partsUsed=[{partId:selected.id,name:selected.name,code:selected.code,quantity:qty,unit:selected.unit}];
      inventory=inventory.map(p=>p.id===partId&&p.plantId===plantId?{...p,stock:p.stock-qty}:p);
      try{window.localStorage.setItem("cement-intelligence-demo-spares-v1",JSON.stringify(inventory));window.dispatchEvent(new Event("cement-spares-updated"));}catch{/* local demo storage unavailable */}
    }
    const order:DemoWorkOrder={id:"WO-DEMO-"+Date.now().toString().slice(-7),plantId,equipment,workType,priority,description,assignee,dueDate,status:"باز",createdAt:new Date().toISOString().slice(0,10),partsUsed,checklist:defaultMaintenanceChecklist(),technicianNotes:"",supervisorApproved:false};setOrders(current=>[order,...current]);setDescription("");setPartId("");setPartQuantity("1");};
  const updateChecklist=(id:string,itemId:string,result:DemoChecklistItem["result"],note?:string)=>setOrders(current=>current.map(o=>o.id===id?{...o,checklist:(o.checklist??defaultMaintenanceChecklist()).map(item=>item.id===itemId?{...item,result,...(note!==undefined?{note}:{})}:item)}:o));
  const updateTechnicianNotes=(id:string,technicianNotes:string)=>setOrders(current=>current.map(o=>o.id===id?{...o,technicianNotes}:o));
  const approveOrder=(id:string)=>setOrders(current=>current.map(o=>o.id===id?{...o,supervisorApproved:!o.supervisorApproved}:o));
  const addWorkLog=(id:string,event:React.FormEvent<HTMLFormElement>)=>{event.preventDefault();const form=event.currentTarget;const data=new FormData(form);const technician=String(data.get("technician")??"").trim();const activity=String(data.get("activity")??"").trim();const hours=Number(data.get("hours"));const date=String(data.get("date")??"");if(!technician||!activity||!Number.isFinite(hours)||hours<=0||hours>24||!date){window.alert("لطفاً نام تکنسین، تاریخ، شرح فعالیت و نفرساعت معتبر را وارد کنید.");return;}const log:DemoWorkLog={id:"LOG-"+Date.now(),date,technician,hours,activity};setOrders(current=>current.map(o=>o.id===id?{...o,workLogs:[...(o.workLogs??[]),log]}:o));form.reset();};
  const updateStatus=(id:string,status:string)=>setOrders(current=>current.map(o=>{if(o.id!==id)return o;if(status==="بسته‌شده"){const checklist=o.checklist??defaultMaintenanceChecklist();if(!o.supervisorApproved||checklist.some(item=>item.result==="نیاز به پیگیری")){window.alert("برای بستن دستورکار، همه موارد چک‌لیست باید تعیین تکلیف و تأیید سرپرست ثبت شده باشد.");return o;}return {...o,status,completedAt:new Date().toISOString()};}return {...o,status,completedAt:undefined};}));
  const openCount=scoped.filter(o=>o.status!=="بسته‌شده").length;
  const criticalCount=scoped.filter(o=>o.priority==="بحرانی"&&o.status!=="بسته‌شده").length;
  const completedCount=scoped.filter(o=>o.status==="بسته‌شده").length;
  const today=todayISO();
  const overdueOrders=scoped.filter(o=>o.status!=="بسته‌شده"&&o.dueDate<today);
  const closedWithDates=scoped.filter(o=>o.status==="بسته‌شده"&&o.completedAt&&o.createdAt).map(o=>({order:o,days:Math.max(0,(new Date(o.completedAt!).getTime()-new Date(o.createdAt+"T00:00:00").getTime())/86400000)}));
  const averageClosureDays=closedWithDates.length?closedWithDates.reduce((sum,x)=>sum+x.days,0)/closedWithDates.length:null;
  const totalLaborHours=scoped.reduce((sum,o)=>sum+(o.workLogs??[]).reduce((h,log)=>h+log.hours,0),0);
  const equipmentBreakdown=Array.from(new Set(scoped.map(o=>o.equipment))).map(name=>({name,total:scoped.filter(o=>o.equipment===name).length,open:scoped.filter(o=>o.equipment===name&&o.status!=="بسته‌شده").length,hours:scoped.filter(o=>o.equipment===name).reduce((sum,o)=>sum+(o.workLogs??[]).reduce((h,log)=>h+log.hours,0),0)})).sort((a,b)=>b.total-a.total);
  const completionRate=scoped.length?completedCount/scoped.length*100:0;
  const assetHistory=scoped.filter(o=>o.equipment===historyEquipment).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  const baselineHistory=equipmentLifecycle.find(e=>e.equipment===historyEquipment);
  return <section className="monthly-section">
    <div className="section-title"><div><h2>مدیریت نگهداری و تعمیرات</h2><small>چرخه دستورکار، اولویت‌بندی، مسئول اجرا و پیگیری وضعیت</small></div><span className="demo-tag">داده نمایشی و ذخیره محلی</span></div>
    <div className="monthly-kpis"><article><small>کل دستورکارها</small><b>{scoped.length.toLocaleString("fa-IR")}</b><span>سوابق نمونه و ثبت‌شده</span></article><article><small>باز / در حال اجرا</small><b>{openCount.toLocaleString("fa-IR")}</b><span>نیازمند پیگیری</span></article><article><small>اولویت بحرانی باز</small><b>{criticalCount.toLocaleString("fa-IR")}</b><span>نیازمند بررسی فوری مسئولان</span></article><article><small>بسته‌شده</small><b>{completedCount.toLocaleString("fa-IR")}</b><span>تکمیل‌شده در سناریو</span></article></div>
    <section className="panel" style={{padding:16,marginTop:14,marginBottom:14}}>
      <div className="panel-heading"><div><h3>تحلیل عملکرد تعمیرات</h3><small>شاخص‌های اجرایی محاسبه‌شده از دستورکارها و گزارش نفرساعت همین کارخانه</small></div><span className="demo-tag">تحلیل زنده داده‌های نمایشی</span></div>
      <div className="monthly-kpis" style={{marginTop:12}}>
        <article><small>دستورکارهای معوق</small><b style={{color:overdueOrders.length?"#f08b82":undefined}}>{overdueOrders.length.toLocaleString("fa-IR")}</b><span>مهلت گذشته و هنوز بسته نشده</span></article>
        <article><small>نرخ تکمیل دستورکار</small><b>{completionRate.toFixed(1).replace(".", "٫")}٪</b><span>{completedCount.toLocaleString("fa-IR")} از {scoped.length.toLocaleString("fa-IR")} دستورکار</span></article>
        <article><small>میانگین زمان بستن</small><b>{averageClosureDays===null?"—":averageClosureDays.toFixed(1).replace(".", "٫")+" روز"}</b><span>فقط دستورکارهای بسته‌شده دارای تاریخ معتبر</span></article>
        <article><small>مجموع نفرساعت ثبت‌شده</small><b>{totalLaborHours.toLocaleString("fa-IR")} ساعت</b><span>جمع گزارش تکنسین‌ها</span></article>
      </div>
      <div className="panel-heading" style={{marginTop:18}}><div><h3>توزیع دستورکار و نفرساعت به تفکیک تجهیز</h3><small>برای شناسایی تجهیزات پرتکرار در تعمیرات</small></div></div>
      <div className="downtime-table"><div className="downtime-row downtime-head"><span>تجهیز</span><span>کل دستورکار</span><span>باز</span><span>نفرساعت</span></div>
        {equipmentBreakdown.map(item=><div className="downtime-row" key={item.name}><b>{item.name}</b><span>{item.total.toLocaleString("fa-IR")}</span><span>{item.open.toLocaleString("fa-IR")}</span><span>{item.hours.toLocaleString("fa-IR")}</span></div>)}
        {!equipmentBreakdown.length&&<p style={{padding:12,color:"#aebdca"}}>با ثبت دستورکار، تحلیل تجهیز در این قسمت نمایش داده می‌شود.</p>}
      </div>
      <div className="manager-note">میانگین زمان بستن فقط از اختلاف تاریخ ایجاد و تاریخ بستن محاسبه می‌شود؛ سفارش‌های بدون تاریخ تکمیل از میانگین حذف شده‌اند. شاخص‌ها صرفاً بر داده‌های نمونه و ذخیره محلی تکیه دارند.</div>
    </section>
    <section className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>صدور دستورکار جدید</h3><small>اطلاعات نمونه؛ ثبت نهایی در CMMS در مرحله اتصال واقعی انجام می‌شود.</small></div></div>
      <form onSubmit={addOrder} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:12}}>
        <label>تجهیز<select value={equipment} onChange={e=>setEquipment(e.target.value)} style={inputStyle}>{["سنگ‌شکن","آسیاب مواد","پیش‌گرمکن","کوره دوار","فن ID","خنک‌کن کلینکر","آسیاب سیمان","سپراتور","سیلو و بارگیری"].map(v=><option key={v}>{v}</option>)}</select></label>
        <label>نوع فعالیت<select value={workType} onChange={e=>setWorkType(e.target.value)} style={inputStyle}><option>تعمیر اصلاحی</option><option>PM برنامه‌ای</option><option>بازرسی وضعیت</option><option>کالیبراسیون</option></select></label>
        <label>اولویت<select value={priority} onChange={e=>setPriority(e.target.value)} style={inputStyle}><option>کم</option><option>متوسط</option><option>بالا</option><option>بحرانی</option></select></label>
        <label>مسئول / تیم اجرا<input required value={assignee} onChange={e=>setAssignee(e.target.value)} style={inputStyle}/></label>
        <label>مهلت انجام<input required type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)} style={inputStyle}/></label>
        <label style={{gridColumn:"1 / -1"}}>شرح کار و محدوده فعالیت<textarea required rows={2} value={description} onChange={e=>setDescription(e.target.value)} placeholder="شرح بازرسی، تعمیر یا اقدام موردنیاز" style={inputStyle}/></label>
        <label>قطعه مصرفی (اختیاری)<select value={partId} onChange={e=>setPartId(e.target.value)} style={inputStyle}><option value="">بدون ثبت قطعه</option>{sparePartSeed.filter(p=>p.plantId===plantId&&p.equipment===equipment).map(p=><option key={p.id} value={p.id}>{p.name} • موجودی: {p.stock}</option>)}</select></label>
        <label>تعداد مصرفی<input type="number" min="1" step="1" value={partQuantity} onChange={e=>setPartQuantity(e.target.value)} style={inputStyle}/></label>
        <div style={{gridColumn:"1 / -1"}}><button type="submit" className="primary-button" style={{padding:"10px 20px",border:0,borderRadius:8,cursor:"pointer"}}>صدور دستورکار</button></div>
      </form>
    </section>
    <section className="panel" style={{padding:16}}>
      <div className="panel-heading" style={{gap:10,flexWrap:"wrap"}}><div><h3>دفتر دستورکارها</h3><small>برای تغییر وضعیت هر دستورکار، گزینه مربوط را انتخاب کن.</small></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="جست‌وجو در دستورکارها..." style={{...inputStyle,width:220}}/><select value={filter} onChange={e=>setFilter(e.target.value)} style={{...inputStyle,maxWidth:160}}><option>همه</option><option>باز</option><option>در حال اجرا</option><option>متوقف</option><option>بسته‌شده</option></select></div></div>
      <div className="downtime-table"><div className="downtime-row downtime-head"><span>شناسه / تجهیز</span><span>نوع / شرح کار</span><span>اولویت / مهلت</span><span>مسئول</span><span>وضعیت</span></div>
      {visible.map(o=>{const checklist=o.checklist??defaultMaintenanceChecklist();const done=checklist.filter(item=>item.result==="انجام شد").length;const exceptions=checklist.filter(item=>item.result==="عدم انطباق").length;return <div key={o.id} style={{borderBottom:"1px solid #294258"}}>
        <div className="downtime-row"><span><b>{o.id}</b><small>{o.equipment}</small></span><span>{o.workType}<small>{o.description}</small>{o.partsUsed?.length?<small style={{color:"#e5b66d"}}>قطعه مصرفی: {o.partsUsed.map(p=>`${p.name} × ${p.quantity} ${p.unit}`).join("، ")}</small>:<small>قطعه مصرفی ثبت نشده</small>}</span><span className={o.priority==="بحرانی"?"pending":""}>{o.priority}<small>{o.dueDate}</small></span><span>{o.assignee}</span><span><select aria-label={"وضعیت "+o.id} value={o.status} onChange={e=>updateStatus(o.id,e.target.value)} style={{...inputStyle,minWidth:115,padding:7}}><option>باز</option><option>در حال اجرا</option><option>متوقف</option><option>بسته‌شده</option></select></span></div>
        <details style={{padding:"0 12px 12px"}}><summary style={{cursor:"pointer",color:"#8fc5ec",padding:"8px 0"}}>چک‌لیست و گزارش اجرا • {done}/{checklist.length} انجام‌شده • {exceptions} عدم انطباق {o.supervisorApproved?" • تأیید سرپرست ثبت شده":""}</summary>
          <div style={{display:"grid",gap:9}}>{checklist.map(item=><div key={item.id} style={{display:"grid",gridTemplateColumns:"minmax(180px,1.5fr) minmax(140px,1fr) minmax(160px,1fr)",gap:8,alignItems:"center",padding:9,background:"#102235",borderRadius:8}}>
            <b style={{fontSize:13}}>{item.label}</b>
            <select aria-label={"نتیجه "+item.label} value={item.result} onChange={e=>updateChecklist(o.id,item.id,e.target.value as DemoChecklistItem["result"])} style={inputStyle}><option>نیاز به پیگیری</option><option>انجام شد</option><option>عدم انطباق</option></select>
            <input aria-label={"یادداشت "+item.label} value={item.note??""} onChange={e=>updateChecklist(o.id,item.id,item.result,e.target.value)} placeholder="یادداشت / نتیجه مشاهده" style={inputStyle}/>
          </div>)}</div>
          <label style={{display:"block",marginTop:10}}>گزارش تکنسین<textarea rows={2} value={o.technicianNotes??""} onChange={e=>updateTechnicianNotes(o.id,e.target.value)} placeholder="شرح اقدامات انجام‌شده، مشاهدات و نتیجه نهایی" style={{...inputStyle,marginTop:6}}/></label>
          <div style={{marginTop:14,padding:12,background:"#0c1c2b",borderRadius:9}}>
            <div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap",marginBottom:10}}><b>گزارش فعالیت و نفرساعت</b><span style={{color:"#8fc5ec",fontSize:12}}>جمع نفرساعت: {(o.workLogs??[]).reduce((sum,log)=>sum+log.hours,0).toLocaleString("fa-IR")} ساعت</span></div>
            <form onSubmit={e=>addWorkLog(o.id,e)} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:8,alignItems:"end"}}>
              <label>نام تکنسین<input name="technician" required placeholder="نام / کد پرسنلی" style={inputStyle}/></label>
              <label>تاریخ اجرا<input name="date" type="date" required defaultValue={new Date().toISOString().slice(0,10)} style={inputStyle}/></label>
              <label>نفرساعت<input name="hours" type="number" min="0.25" max="24" step="0.25" required placeholder="مثلاً ۲" style={inputStyle}/></label>
              <label style={{gridColumn:"1 / -1"}}>شرح فعالیت<input name="activity" required placeholder="شرح اقدام انجام‌شده" style={inputStyle}/></label>
              <button type="submit" className="primary-button" style={{padding:"9px 14px",border:0,borderRadius:8,cursor:"pointer"}}>ثبت گزارش فعالیت</button>
            </form>
            {(o.workLogs??[]).length>0?<div style={{display:"grid",gap:6,marginTop:10}}>{o.workLogs!.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(log=><div key={log.id} style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap",fontSize:12,padding:"8px 0",borderTop:"1px solid #294258"}}><span><b>{log.technician}</b> • {log.activity}</span><span style={{color:"#aebdca"}}>{log.date} • {log.hours.toLocaleString("fa-IR")} ساعت</span></div>)}</div>:<small style={{display:"block",marginTop:8,color:"#91a6b8"}}>هنوز گزارش فعالیتی برای این دستورکار ثبت نشده است.</small>}
          </div>
          <div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap",marginTop:10}}>
            <label style={{display:"flex",gap:8,alignItems:"center",cursor:"pointer"}}><input type="checkbox" checked={!!o.supervisorApproved} onChange={()=>approveOrder(o.id)}/> تأیید سرپرست (نمایشی)</label>
            <span style={{color:"#aebdca",fontSize:12}}>موارد انجام‌شده: {done} • عدم انطباق: {exceptions} • نیازمند پیگیری: {checklist.length-done-exceptions}</span>
            {o.completedAt&&<span style={{color:"#7ed6ad",fontSize:12}}>تاریخ بستن: {new Date(o.completedAt).toLocaleString("fa-IR")}</span>}
          </div>
          <p style={{fontSize:11,color:"#8fa6b9",marginBottom:0}}>در این نسخه، چک‌لیست و تأیید سرپرست فقط در مرورگر ذخیره می‌شود و جایگزین مجوز کار یا تأیید فنی واقعی نیست.</p>
        </details>
      </div>;})}
      {!visible.length&&<p style={{padding:14,color:"#aebdca"}}>دستورکاری با این جست‌وجو یا فیلتر پیدا نشد.</p>}</div>
    </section>
    <section className="panel" style={{padding:16,marginTop:14,marginBottom:14}}>
      <div className="panel-heading" style={{gap:10,flexWrap:"wrap"}}><div><h3>پرونده و تاریخچه هر تجهیز</h3><small>تجمیع سوابق پایه تجهیز با دستورکارهای ثبت‌شده</small></div>
        <select value={historyEquipment} onChange={e=>setHistoryEquipment(e.target.value)} style={{...inputStyle,maxWidth:220}}>{["سنگ‌شکن","آسیاب مواد","پیش‌گرمکن","کوره دوار","فن ID","خنک‌کن کلینکر","آسیاب سیمان","سپراتور","سیلو و بارگیری"].map(v=><option key={v}>{v}</option>)}</select>
      </div>
      <div className="monthly-kpis" style={{marginBottom:14}}>
        <article><small>دستورکارهای تجهیز</small><b>{assetHistory.length.toLocaleString("fa-IR")}</b><span>در کارخانه انتخاب‌شده</span></article>
        <article><small>دستورکار باز</small><b>{assetHistory.filter(o=>o.status!=="بسته‌شده").length.toLocaleString("fa-IR")}</b><span>نیازمند پیگیری</span></article>
        <article><small>اقلام مصرفی ثبت‌شده</small><b>{assetHistory.reduce((n,o)=>n+(o.partsUsed?.length??0),0).toLocaleString("fa-IR")}</b><span>در دستورکارها</span></article>
      </div>
      {baselineHistory&&<div className="equipment-lifecycle" style={{marginBottom:12}}>
        <div className="lifecycle-head"><b>سوابق پایه تجهیز • {baselineHistory.equipment}</b><span className={"lifecycle-state "+baselineHistory.status}>{baselineHistory.statusLabel}</span></div>
        <div className="lifecycle-meta"><span>آخرین تغییر: {baselineHistory.lastChange}</span><span>توقف نمونه ماه: {baselineHistory.downtimeHoursThisMonth} ساعت</span><span>مسئول: {baselineHistory.responsibleTeam}</span></div>
        <div className="lifecycle-timeline">{baselineHistory.history.map(h=><div className="lifecycle-event" key={h.time}><i/><div><b>{h.event}</b><time>{h.time}</time><p>{h.detail}</p></div></div>)}</div>
      </div>}
      <h4 style={{margin:"12px 0"}}>تاریخچه دستورکارهای ثبت‌شده</h4>
      {assetHistory.length?assetHistory.map(o=><div className="month-alert" key={o.id}><span className={"alert-symbol "+(o.status==="بسته‌شده"?"info":"caution")}><Wrench size={16}/></span><div style={{width:"100%"}}><b>{o.id} • {o.workType}</b><small>{o.createdAt} • {o.description}</small><small>مسئول: {o.assignee} • اولویت: {o.priority} • وضعیت: {o.status}</small>{o.partsUsed?.map(p=><small key={p.partId}>قطعه مصرفی: {p.name} ({p.code}) × {p.quantity} {p.unit}</small>)}</div></div>):<p style={{color:"#aebdca",padding:10}}>برای این تجهیز هنوز دستورکار جدیدی ثبت نشده است.</p>}
      <div className="manager-note">سوابق پایه و دستورکارها در این نسخه نمایشی هستند. در نسخه عملیاتی، این پرونده از تاریخچه CMMS، توقفات تأییدشده، بازرسی‌ها و سوابق انبار تغذیه می‌شود.</div>
    </section>
    <EquipmentHealthOverview plantId={plantId}/>\n    <SparePartsInventory plantId={plantId}/>
    <PMPlanner plantId={plantId}/>
    <div className="manager-note">سوابق و تغییر وضعیت‌ها در مرورگر فعلی ذخیره می‌شوند، نه در سرور مشترک. بستن دستورکار در این نسخه صرفاً تغییر وضعیت نمایشی است؛ تأیید فنی، قطعات مصرفی، نفرساعت، مجوز کار و تاریخچه ممیزی در نسخه متصل به CMMS اضافه می‌شود.</div>
  </section>;
}


type DemoSparePart={id:string;plantId:string;name:string;code:string;equipment:string;unit:string;stock:number;minimum:number;location:string;leadDays:number};
const sparePartSeed:DemoSparePart[]=[
{id:"SP-001",plantId:"plant-demo-central",name:"یاتاقان SKF 22220",code:"BRG-22220",equipment:"آسیاب مواد",unit:"عدد",stock:2,minimum:3,location:"انبار A-02",leadDays:14},
{id:"SP-002",plantId:"plant-demo-central",name:"فیلتر روغن هیدرولیک",code:"FLT-HYD-08",equipment:"کوره دوار",unit:"عدد",stock:8,minimum:4,location:"انبار B-01",leadDays:5},
{id:"SP-003",plantId:"plant-demo-central",name:"تسمه انتقال قدرت",code:"BELT-C180",equipment:"سنگ‌شکن",unit:"عدد",stock:1,minimum:2,location:"انبار A-07",leadDays:10},
{id:"SP-004",plantId:"plant-demo-central",name:"سنسور دمای PT100",code:"SNS-PT100",equipment:"پیش‌گرمکن",unit:"عدد",stock:6,minimum:2,location:"انبار ابزار دقیق",leadDays:7},
{id:"SP-005",plantId:"plant-demo-central",name:"نازل پاشش آب",code:"NZ-WTR-12",equipment:"خنک‌کن کلینکر",unit:"عدد",stock:0,minimum:3,location:"انبار C-03",leadDays:21},
{id:"SP-006",plantId:"plant-demo-central",name:"رولیک نوار نقاله",code:"ROL-CON-90",equipment:"سیلو و بارگیری",unit:"عدد",stock:12,minimum:6,location:"انبار A-11",leadDays:8}
];
function SparePartsInventory({plantId}:{plantId:string}){
 const [items,setItems]=useState<DemoSparePart[]>(sparePartSeed);
 const [ready,setReady]=useState(false);
 const [query,setQuery]=useState("");
 const storageKey="cement-intelligence-demo-spares-v1";
 useEffect(()=>{try{const raw=window.localStorage.getItem(storageKey);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setItems(parsed as DemoSparePart[]);}}catch{/* ignore invalid demo data */}setReady(true);},[]);
 useEffect(()=>{if(!ready)return;try{window.localStorage.setItem(storageKey,JSON.stringify(items));window.dispatchEvent(new Event("cement-spares-updated"));}catch{/* browser storage unavailable */}},[items,ready]);
 useEffect(()=>{const refresh=()=>{try{const raw=window.localStorage.getItem(storageKey);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setItems(parsed as DemoSparePart[]);}}catch{/* ignore refresh errors */}};window.addEventListener("cement-spares-updated",refresh);return()=>window.removeEventListener("cement-spares-updated",refresh);},[]);
 const scoped=items.filter(p=>p.plantId===plantId);
 const q=query.trim().toLocaleLowerCase("fa-IR");
 const visible=scoped.filter(p=>!q||[p.name,p.code,p.equipment,p.location].some(v=>v.toLocaleLowerCase("fa-IR").includes(q)));
 const low=scoped.filter(p=>p.stock<=p.minimum).length;
 const adjust=(id:string,delta:number)=>setItems(current=>current.map(p=>p.id===id?{...p,stock:Math.max(0,p.stock+delta)}:p));
 return <section className="panel" style={{padding:16,marginBottom:14}}>
  <div className="panel-heading" style={{gap:10,flexWrap:"wrap"}}><div><h3>انبار قطعات یدکی</h3><small>موجودی قابل استفاده، حداقل موجودی و محل نگهداری</small></div><span className="demo-tag">موجودی نمونه</span></div>
  <div className="monthly-kpis" style={{marginBottom:14}}><article><small>قلم قطعه</small><b>{scoped.length.toLocaleString("fa-IR")}</b><span>در فهرست نمونه</span></article><article><small>نیازمند تأمین</small><b>{low.toLocaleString("fa-IR")}</b><span>موجودی برابر یا کمتر از حداقل</span></article><article><small>موجودی صفر</small><b>{scoped.filter(p=>p.stock===0).length.toLocaleString("fa-IR")}</b><span>فاقد موجودی ثبت‌شده</span></article></div>
  <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجوی نام، کد، تجهیز یا محل انبار..." style={{...inputStyle,maxWidth:420,marginBottom:12}}/>
  <div className="downtime-table"><div className="downtime-row downtime-head"><span>قطعه / کد</span><span>تجهیز مرتبط</span><span>موجودی / حداقل</span><span>محل انبار</span><span>وضعیت / تغییر</span></div>
  {visible.map(p=><div className="downtime-row" key={p.id}><span><b>{p.name}</b><small>{p.code} • زمان تأمین: {p.leadDays} روز</small></span><span>{p.equipment}</span><span className={p.stock<=p.minimum?"pending":"resolved"}>{p.stock.toLocaleString("fa-IR")} / {p.minimum.toLocaleString("fa-IR")} {p.unit}</span><span>{p.location}</span><span style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}><b className={p.stock<=p.minimum?"pending":"resolved"}>{p.stock===0?"ناموجود":p.stock<=p.minimum?"زیر حداقل":"مناسب"}</b><button type="button" onClick={()=>adjust(p.id,-1)} aria-label={"کاهش موجودی "+p.name} style={{...inputStyle,width:32,padding:4}}>−</button><button type="button" onClick={()=>adjust(p.id,1)} aria-label={"افزایش موجودی "+p.name} style={{...inputStyle,width:32,padding:4}}>+</button></span></div>)}
  {!visible.length&&<p style={{padding:12,color:"#aebdca"}}>قطعه‌ای با این جست‌وجو پیدا نشد.</p>}</div>
  <div className="manager-note">با دکمه‌های مثبت و منفی می‌توان موجودی نمایشی را تغییر داد. اطلاعات در مرورگر فعلی ذخیره می‌شود؛ حواله انبار، رزرو قطعه برای دستورکار و گردش تأیید در نسخه متصل به انبار واقعی پیاده‌سازی خواهد شد.</div>
 </section>;
}

type AdminUser={id:string;name:string;email:string;role:AccessRole;plantIds:string[];status:string};
const permissionLabels:{id:Permission;label:string;description:string}[]=[
{id:"manage_users",label:"مدیریت کاربران",description:"دعوت و غیرفعال‌سازی کاربران"},
{id:"manage_plant",label:"مدیریت کارخانه",description:"تنظیمات و ساختار کارخانه"},
{id:"view_production",label:"مشاهده تولید",description:"داشبورد و گزارش تولید"},
{id:"view_energy",label:"مشاهده انرژی",description:"مصرف برق و شاخص‌های انرژی"},
{id:"manage_maintenance",label:"مدیریت تعمیرات",description:"تجهیزات و توقفات"},
{id:"view_quality",label:"مشاهده کیفیت",description:"آزمایشگاه و مشخصات محصول"},
{id:"view_reports",label:"مشاهده گزارش‌ها",description:"گزارش‌های مدیریتی"},
{id:"manage_integrations",label:"مدیریت اتصال داده",description:"منابع و اتصال‌دهنده‌ها"}
];
function AdminConsole({selectedPlantId,selectedRole,sessionPermissions,onRoleChange}:{selectedPlantId:string;selectedRole:AccessRole;sessionPermissions:Permission[];onRoleChange:(role:AccessRole)=>void}) {
  const [users,setUsers]=useState<AdminUser[]>(demoUsers);
  const [storageReady,setStorageReady]=useState(false);
  type AuditEntry={id:string;time:string;actor:string;target:string;action:string;summary:string};
  const [auditLog,setAuditLog]=useState<AuditEntry[]>([]);
  const storageKey="cement-intelligence-demo-admin-v1";
  const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [role,setRole]=useState<AccessRole>("viewer");
  const [plantIds,setPlantIds]=useState<string[]>([selectedPlantId]);
  const [customPermissions,setCustomPermissions]=useState<Record<string,Permission[]>>(()=>Object.fromEntries(demoUsers.map(u=>[u.id,[...roleDefinitions.find(r=>r.id===u.role)!.permissions]])));
  const [newPermissions,setNewPermissions]=useState<Permission[]>(["view_reports"]);
  const isAdmin=sessionPermissions.includes("manage_users");
  useEffect(()=>{
    try {
      const saved=window.localStorage.getItem(storageKey);
      if(saved){const parsed=JSON.parse(saved) as {users?:AdminUser[];permissions?:Record<string,Permission[]>;auditLog?:AuditEntry[]};if(Array.isArray(parsed.users))setUsers(parsed.users);if(parsed.permissions&&typeof parsed.permissions==="object")setCustomPermissions(parsed.permissions);if(Array.isArray(parsed.auditLog))setAuditLog(parsed.auditLog);}
    } catch { /* ignore invalid demo browser storage */ }
    setStorageReady(true);
  },[]);
  useEffect(()=>{
    if(!storageReady)return;
    try{window.localStorage.setItem(storageKey,JSON.stringify({users,permissions:customPermissions,auditLog}));}catch{/* browser storage may be unavailable */}
  },[users,customPermissions,auditLog,storageReady]);
  const appendAudit=(target:string,action:string,summary:string)=>setAuditLog(current=>[{id:"AUD-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),time:new Date().toLocaleString("fa-IR"),actor:"مدیر سامانه جاری",target,action,summary},...current].slice(0,500));
  const togglePermission=(list:Permission[],permission:Permission,setter:(next:Permission[])=>void)=>setter(list.includes(permission)?list.filter(p=>p!==permission):[...list,permission]);
  const togglePlant=(id:string)=>setPlantIds(current=>current.includes(id)?current.filter(x=>x!==id):[...current,id]);
  const addUser=(event:React.FormEvent<HTMLFormElement>)=>{event.preventDefault();if(!name.trim()||!email.trim()||!plantIds.length)return;const id="USR-"+Date.now();setUsers(current=>[{id,name:name.trim(),email:email.trim(),role,plantIds,status:"دعوت آزمایشی"},...current]);setCustomPermissions(current=>({...current,[id]:newPermissions}));appendAudit(name.trim(),"ایجاد کاربر",`ایجاد حساب ${email.trim()} با نقش ${roleDefinitions.find(x=>x.id===role)?.title??role} و ${plantIds.length} کارخانه مجاز.`);setName("");setEmail("");setNewPermissions(["view_reports"]);};
  const changeRole=(id:string,next:AccessRole)=>{const target=users.find(u=>u.id===id);if(!target||target.role===next)return;setUsers(current=>current.map(u=>u.id===id?{...u,role:next}:u));setCustomPermissions(current=>({...current,[id]:[...(roleDefinitions.find(item=>item.id===next)?.permissions??[])]}));appendAudit(target.name,"تغییر نقش",`نقش از ${roleDefinitions.find(x=>x.id===target.role)?.title??target.role} به ${roleDefinitions.find(x=>x.id===next)?.title??next} تغییر کرد؛ مجوزها به پیش‌فرض نقش جدید بازنشانی شدند.`);};
  const toggleStatus=(id:string)=>{const target=users.find(u=>u.id===id);if(!target)return;const next=target.status==="فعال"?"غیرفعال":"فعال";setUsers(current=>current.map(u=>u.id===id?{...u,status:next}:u));appendAudit(target.name,"تغییر وضعیت حساب",`وضعیت حساب از «${target.status}» به «${next}» تغییر کرد.`);};
  return <section className="monthly-section">
    <div className="section-title"><div><h2>پنل مدیریت کاربران و دسترسی</h2><small>تعریف کاربران، نقش‌ها، مجوزهای جزئی و محدوده کارخانه‌ها</small></div><span className="demo-tag">پنل مدیر سامانه • آزمایشی</span></div>
    <section className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>حساب مدیر سامانه</h3><small>نقش فعال در محیط ارائه: مدیر اصلی سامانه</small></div><span className="demo-tag">ADMIN • DEMO</span></div>
      <p style={{color:"#aebdca",marginTop:8}}>این نسخه برای ارائه و شبیه‌سازی فرآیند مدیریت کاربران آماده شده است. کاربران و مجوزهای آزمایشی در همین مرورگر ذخیره می‌شوند؛ برای اتصال سازمانی، احراز هویت و پایگاه داده واقعی بعداً جایگزین خواهد شد.</p>
    </section>
{isAdmin&&<section className="panel" style={{padding:16,marginBottom:14}}>
        <div className="panel-heading"><div><h3>افزودن کاربر و تخصیص دسترسی</h3><small>ایمیل سازمانی، نقش سازمانی و کارخانه‌های مجاز را تعیین کنید.</small></div></div>
        <form onSubmit={addUser} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12}}>
          <label>نام و نام خانوادگی<input required value={name} onChange={e=>setName(e.target.value)} style={inputStyle} placeholder="نام کاربر"/></label>
          <label>ایمیل سازمانی<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} style={inputStyle} placeholder="user@company.com"/></label>
          <label>نقش کاربر<select value={role} onChange={e=>setRole(e.target.value as AccessRole)} style={inputStyle}>{roleDefinitions.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
          <div><b>دامنه کارخانه مجاز</b>{plantRegistry.map(p=><label key={p.id} style={{display:"block",marginTop:8}}><input type="checkbox" checked={plantIds.includes(p.id)} onChange={()=>togglePlant(p.id)}/> {p.name}</label>)}</div>
          <div style={{gridColumn:"1 / -1",borderTop:"1px solid #38516a",paddingTop:12}}><b>مجوزهای اختصاصی کاربر</b><small style={{display:"block",color:"#aebdca",margin:"5px 0 10px"}}>هر دسترسی را مستقل تیک بزنید.</small><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:8}}>{permissionLabels.map(p=><label key={p.id} style={{display:"flex",gap:8,alignItems:"flex-start",padding:9,border:"1px solid #38516a",borderRadius:8}}><input type="checkbox" checked={newPermissions.includes(p.id)} onChange={()=>togglePermission(newPermissions,p.id,setNewPermissions)}/><span><b>{p.label}</b><small style={{display:"block",color:"#aebdca"}}>{p.description}</small></span></label>)}</div></div>
          <div style={{gridColumn:"1 / -1"}}><button type="submit" disabled={!plantIds.length} style={{padding:"11px 22px",border:0,borderRadius:9,cursor:"pointer"}}>ثبت کاربر آزمایشی</button></div>
        </form>
      </section>}
    {isAdmin?<>
 
     
      <section className="panel" style={{padding:16}}>
        <div className="panel-heading"><div><h3>کاربران و مجوزها</h3><small>نقش و وضعیت کاربران را در محیط نمایشی تغییر دهید.</small></div><span className="alert-count">{users.length.toLocaleString("fa-IR")} کاربر</span></div>
        <div className="downtime-table"><div className="downtime-row downtime-head"><span>کاربر</span><span>ایمیل</span><span>نقش</span><span>کارخانه‌ها</span><span>وضعیت / اقدام</span></div>
        {users.map(u=><div key={u.id} style={{borderBottom:"1px solid #294156",padding:"12px 0"}}><div className="downtime-row"><b>{u.name}</b><span>{u.email}</span><select value={u.role} onChange={e=>changeRole(u.id,e.target.value as AccessRole)} style={{...inputStyle,minWidth:150}}>{roleDefinitions.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select><span>{u.plantIds.map(id=>id==="*"? "همه کارخانه‌ها":plantRegistry.find(p=>p.id===id)?.name??id).join("، ")}</span><span><button type="button" onClick={()=>toggleStatus(u.id)} style={{padding:6,borderRadius:6,cursor:"pointer"}}>{u.status}</button></span></div><details style={{marginTop:9}}><summary style={{cursor:"pointer",color:"#8ec5f0"}}>تنظیم دسترسی‌های جزئی • {(customPermissions[u.id]??[]).length} مجوز فعال</summary><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:8,marginTop:10}}>{permissionLabels.map(p=><label key={p.id} style={{display:"flex",gap:8,alignItems:"flex-start",padding:9,border:"1px solid #38516a",borderRadius:8}}><input type="checkbox" checked={(customPermissions[u.id]??[]).includes(p.id)} onChange={()=>{const enabled=(customPermissions[u.id]??[]).includes(p.id);setCustomPermissions(current=>({...current,[u.id]:enabled?current[u.id].filter(x=>x!==p.id):[...(current[u.id]??[]),p.id]}));appendAudit(u.name,enabled?"لغو مجوز":"اعطای مجوز",`${enabled?"مجوز لغو شد":"مجوز فعال شد"}: ${p.label}.`);}}/><span><b>{p.label}</b><small style={{display:"block",color:"#aebdca"}}>{p.description}</small></span></label>)}</div><p style={{color:"#aebdca",fontSize:12}}>این تنظیمات فعلاً فقط در نشست آزمایشی نگهداری می‌شوند.</p></details></div>)}</div>
      </section>
    </>:<section className="panel" style={{padding:16}}><h3>نمایش دسترسی‌ها</h3><p>برای مدیریت کاربران باید نقش مدیر سامانه به حساب واردشده اختصاص داده شود. این نسخه فقط برای آزمایش رابط است.</p></section>}
    <section className="panel" style={{padding:16,marginTop:14}}>
      <div className="panel-heading"><div><h3>دفتر ثبت تغییرات و ممیزی (Audit Log)</h3><small>ثبت رویدادهای مدیریتی، تغییر نقش، فعال‌سازی حساب و اعطا یا لغو مجوز</small></div><span className="alert-count">{auditLog.length.toLocaleString("fa-IR")} رویداد</span></div>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center",marginBottom:12}}><span className="demo-tag">ثبت آزمایشی • فقط همین مرورگر</span><button type="button" className="outline-btn" onClick={()=>{const rows=[["زمان","عامل","کاربر هدف","عملیات","شرح"],...auditLog.map(x=>[x.time,x.actor,x.target,x.action,x.summary])];const csv="\\uFEFF"+rows.map(row=>row.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));const link=document.createElement("a");link.href=url;link.download="cementiq-audit-log.csv";link.click();URL.revokeObjectURL(url);}}>خروجی CSV</button><button type="button" className="outline-btn" onClick={()=>{if(window.confirm("تمام رویدادهای ممیزی آزمایشی پاک شود؟"))setAuditLog([]);}}>پاک‌سازی دفتر آزمایشی</button></div>
      {auditLog.length?<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:720}}><thead><tr>{["زمان ثبت","عامل تغییر","کاربر هدف","نوع عملیات","شرح تغییر"].map(x=><th key={x} style={{textAlign:"right",padding:10,color:"#9fb2c2",borderBottom:"1px solid #38516a"}}>{x}</th>)}</tr></thead><tbody>{auditLog.map(entry=><tr key={entry.id}>{[entry.time,entry.actor,entry.target,entry.action,entry.summary].map((v,i)=><td key={i} style={{padding:10,borderBottom:"1px solid #294156",fontSize:12,color:"#d7e2eb"}}>{v}</td>)}</tr>)}</tbody></table></div>:<div className="empty-state" style={{padding:24,textAlign:"center",color:"#9fb2c2"}}>هنوز رویدادی ثبت نشده است. با ایجاد کاربر یا تغییر نقش و مجوز، سوابق در این قسمت ظاهر می‌شوند.</div>}
    </section>
    <div className="manager-note">این دفتر ثبت در نسخه نمایشی و در حافظه مرورگر ذخیره می‌شود؛ برای ممیزی معتبر سازمانی باید ثبت رویداد سمت سرور، زمان مرجع، هویت تأییدشده عامل و ذخیره غیرقابل‌دستکاری پیاده‌سازی شود.</div>
  </section>;
}


function EquipmentHealthOverview({plantId}:{plantId:string}){
 const [orders,setOrders]=useState<DemoWorkOrder[]>([]);
 const [plans,setPlans]=useState<DemoPMPlan[]>([]);
 const [spares,setSpares]=useState<DemoSparePart[]>([]);
 const [downtime,setDowntime]=useState<ManagedDowntime[]>([]);
 const [ready,setReady]=useState(false);
 const [healthHistory,setHealthHistory]=useState<{date:string;plantId:string;equipment:string;status:string}[]>([]);
 const [historyReady,setHistoryReady]=useState(false);
 const [historyRange,setHistoryRange]=useState(7);
 useEffect(()=>{try{const raw=window.localStorage.getItem("cement-intelligence-demo-health-history-v1");if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setHealthHistory(parsed);}}catch{/* ignore invalid history */}setHistoryReady(true);},[]);
 const refresh=()=>{
  try{const raw=window.localStorage.getItem("cement-intelligence-demo-workorders-v1");setOrders(raw?JSON.parse(raw) as DemoWorkOrder[]:[]);}catch{setOrders([]);}
  try{const raw=window.localStorage.getItem("cement-intelligence-demo-pm-v1");setPlans(raw?JSON.parse(raw) as DemoPMPlan[]:[]);}catch{setPlans([]);}
  try{const raw=window.localStorage.getItem("cement-intelligence-demo-spares-v1");setSpares(raw?JSON.parse(raw) as DemoSparePart[]:sparePartSeed);}catch{setSpares(sparePartSeed);}
  try{const raw=window.localStorage.getItem("cement-intelligence-demo-downtime-v1");setDowntime(raw?JSON.parse(raw) as ManagedDowntime[]:[]);}catch{setDowntime([]);}
  setReady(true);
 };
 useEffect(()=>{refresh();const events=["cement-workorders-updated","cement-spares-updated","cement-downtime-updated","cement-pm-updated"];events.forEach(name=>window.addEventListener(name,refresh));window.addEventListener("storage",refresh);return()=>{events.forEach(name=>window.removeEventListener(name,refresh));window.removeEventListener("storage",refresh);};},[]);
 const today=todayISO();
 const assets=equipmentStates.map(asset=>{
  const base=asset.name.replace(/[۱۲]/g,"").trim();
  const matches=(value:string)=>{const v=value.replace(/[۱۲]/g,"").trim();return v===base||v.includes(base)||base.includes(v);};
  const assetOrders=orders.filter(o=>o.plantId===plantId&&matches(o.equipment));
  const openOrders=assetOrders.filter(o=>o.status!=="بسته‌شده");
  const assetPlans=plans.filter(p=>p.plantId===plantId&&matches(p.equipment));
  const overdue=assetPlans.filter(p=>addDaysISO(p.lastDone,p.intervalDays)<today);
  const lowParts=spares.filter(p=>p.plantId===plantId&&matches(p.equipment)&&p.stock<=p.minimum);
  const activeStops=downtime.filter(d=>d.plantId===plantId&&matches(d.equipment)&&(!d.endAt||d.status!=="رفع شده"));
  const alarms=simulatedAlarms.filter(a=>matches(a.equipment)&&a.state!=="بسته شد");
  const criticalAlarm=alarms.some(a=>a.severity==="بحرانی");
  const warningAlarm=alarms.length>0;
  const critical=criticalAlarm||asset.state==="stopped"&&openOrders.length>0;
  const warning=!critical&&(asset.state!=="running"||openOrders.length>0||overdue.length>0||lowParts.length>0||activeStops.length>0||warningAlarm);
  const status=critical?"نیازمند رسیدگی":warning?"نیازمند پایش":"پایدار";
  const evidence=[asset.state!=="running"?asset.label:"",criticalAlarm?"هشدار بحرانی فعال":warningAlarm?"هشدار فعال":"",openOrders.length?openOrders.length+" دستورکار باز":"",overdue.length?overdue.length+" برنامه PM عقب‌افتاده":"",activeStops.length?activeStops.length+" توقف ثبت‌شده باز":"",lowParts.length?lowParts.length+" قطعه در حداقل موجودی":""].filter(Boolean);
  const action=critical?"بررسی وضعیت تجهیز و تعیین تکلیف توقف/هشدار توسط مسئول مجاز.":warning?"برنامه PM، دستورکارهای باز و قطعات کم‌موجودی را بازبینی کنید.":"شواهد ثبت‌شده نشانه فوری از مورد باز نشان نمی‌دهد؛ پایش دوره‌ای ادامه یابد.";
  return {...asset,status,evidence,action,openCount:openOrders.length,overdueCount:overdue.length,lowCount:lowParts.length};
 });
 const counts={critical:assets.filter(a=>a.status==="نیازمند رسیدگی").length,warning:assets.filter(a=>a.status==="نیازمند پایش").length,stable:assets.filter(a=>a.status==="پایدار").length};
 useEffect(()=>{if(!historyReady||!ready)return;const today=todayISO();setHealthHistory(current=>{const next=[...current.filter(x=>!(x.date===today&&x.plantId===plantId)),...assets.map(a=>({date:today,plantId,equipment:a.name,status:a.status}))].sort((a,b)=>a.date.localeCompare(b.date));const trimmed=next.slice(-900);try{window.localStorage.setItem("cement-intelligence-demo-health-history-v1",JSON.stringify(trimmed));}catch{/* browser storage unavailable */}return trimmed;});},[historyReady,ready,plantId,assets.map(a=>a.name+":"+a.status).join("|")]);
 const plantHistory=healthHistory.filter(x=>x.plantId===plantId);
 const historyDates=Array.from(new Set(plantHistory.map(x=>x.date))).sort().slice(-historyRange);
 const previousStatus=(name:string)=>{const rows=plantHistory.filter(x=>x.equipment===name).sort((a,b)=>a.date.localeCompare(b.date));return rows.length>1?rows[rows.length-2].status:null;};
 const changedAssets=assets.filter(a=>{const prev=previousStatus(a.name);return prev&&prev!==a.status;});
 return <section className="panel" style={{padding:16,marginTop:14,marginBottom:14}}>
  <div className="panel-heading"><div><h3>داشبورد سلامت تجهیزات</h3><small>ترکیب وضعیت عملیاتی، هشدارها، توقفات، دستورکار، PM و قطعات یدکی</small></div><span className="demo-tag">تحلیل قاعده‌محور نمایشی</span></div>
  <div className="monthly-kpis" style={{marginTop:12,marginBottom:14}}>
   <article><small>نیازمند رسیدگی</small><b style={{color:"#f08b82"}}>{counts.critical.toLocaleString("fa-IR")}</b><span>دارای نشانه بحرانی یا توقف همراه با دستورکار باز</span></article>
   <article><small>نیازمند پایش</small><b style={{color:"#e5b66d"}}>{counts.warning.toLocaleString("fa-IR")}</b><span>دارای حداقل یک عامل پیگیری</span></article>
   <article><small>پایدار در داده نمونه</small><b style={{color:"#7ed6ad"}}>{counts.stable.toLocaleString("fa-IR")}</b><span>بدون عامل باز شناسایی‌شده در این سناریو</span></article>
  </div>
  <section className="panel" style={{padding:14,marginBottom:14,background:"#0d1d2c"}}>
   <div className="panel-heading"><div><h3>روند تغییر وضعیت سلامت</h3><small>ثبت روزانه وضعیت در مرورگر؛ فقط روزهایی که داشبورد بازدید شده است</small></div><select value={historyRange} onChange={e=>setHistoryRange(Number(e.target.value))} style={{...inputStyle,width:130}}><option value={7}>۷ روز اخیر</option><option value={30}>۳۰ روز اخیر</option></select></div>
   <div className="monthly-kpis" style={{marginTop:10,marginBottom:10}}>
    <article><small>روزهای دارای snapshot</small><b>{historyDates.length.toLocaleString("fa-IR")}</b><span>در بازه انتخابی</span></article>
    <article><small>تجهیزات با تغییر وضعیت</small><b>{changedAssets.length.toLocaleString("fa-IR")}</b><span>نسبت به snapshot قبلی</span></article>
    <article><small>ثبت‌های تاریخی</small><b>{plantHistory.length.toLocaleString("fa-IR")}</b><span>در این کارخانه و این مرورگر</span></article>
   </div>
   <div className="downtime-table">
    <div className="downtime-row downtime-head"><span>تجهیز</span><span>آخرین وضعیت</span><span>روند ثبت‌شده</span><span>تغییر نسبت به ثبت قبلی</span></div>
    {assets.map(asset=>{const rows=plantHistory.filter(x=>x.equipment===asset.name).sort((a,b)=>a.date.localeCompare(b.date));const shown=rows.filter(x=>historyDates.includes(x.date));const prev=rows.length>1?rows[rows.length-2]:null;const statusColor=(v:string)=>v==="نیازمند رسیدگی"?"#f08b82":v==="نیازمند پایش"?"#e5b66d":"#7ed6ad";return <div className="downtime-row" key={"trend-"+asset.name}>
     <b>{asset.name}</b><span style={{color:statusColor(asset.status)}}>{asset.status}</span>
     <span style={{display:"flex",gap:4,alignItems:"center",flexWrap:"wrap"}}>{shown.map((point,i)=><span key={point.date} title={point.date+" • "+point.status} style={{display:"inline-block",width:Math.max(10,Math.floor(70/Math.max(1,shown.length))),height:12,borderRadius:3,background:statusColor(point.status)}}/>)}<small>{shown.length?shown.length+" ثبت":"بدون سابقه در بازه"}</small></span>
     <span>{prev?(prev.status===asset.status?"بدون تغییر نسبت به ثبت قبلی":prev.status+" ← "+asset.status):"در انتظار ثبت روز بعد"}</span>
    </div>})}
   </div>
   <div className="manager-note">این تاریخچه به‌صورت snapshot روزانه و فقط هنگام بازشدن داشبورد ذخیره می‌شود؛ داده گذشته به‌صورت مصنوعی بازسازی نمی‌شود. پاک‌شدن اطلاعات مرورگر یا استفاده از دستگاه دیگر، تاریخچه محلی را در دسترس نمی‌گذارد. برای روند پیوسته و قابل اتکا در نسخه عملیاتی، ذخیره مرکزی سمت سرور و تاریخچه تله‌متری لازم است.</div>
  </section>
  <div className="downtime-table">
   <div className="downtime-row downtime-head"><span>تجهیز</span><span>وضعیت سلامت</span><span>شواهد ثبت‌شده</span><span>اقدام پیشنهادی</span></div>
   {assets.map(asset=><div className="downtime-row" key={asset.name}>
    <span><b>{asset.name}</b><small>وضعیت پایه: {asset.label}</small></span>
    <span className={asset.status==="نیازمند رسیدگی"?"pending":asset.status==="نیازمند پایش"?"":"resolved"}>{asset.status}</span>
    <span>{asset.evidence.length?asset.evidence.join(" • "):"عامل باز ثبت نشده"}<small>دستورکار باز: {asset.openCount} • PM معوق: {asset.overdueCount} • قطعه کم‌موجودی: {asset.lowCount}</small></span>
    <span>{asset.action}</span>
   </div>)}
  </div>
  <div className="manager-note">روش محاسبه: وضعیت‌ها با قواعد شفاف و بر اساس داده‌های نمایشی مرورگر تعیین می‌شوند؛ «پایدار» به معنی سلامت فنی قطعی نیست. در این نسخه امتیاز پیش‌بینانه یا تشخیص خودکار خرابی ارائه نمی‌شود. پس از اتصال واقعی، کیفیت و تازگی داده، وزن شاخص‌ها و تأیید متخصص باید تعریف شود.</div>
  {!ready&&<small style={{color:"#aebdca"}}>در حال خواندن داده‌های نمایشی…</small>}
 </section>;
}


function ShiftPerformance({startDay,endDay,plantId}:{startDay:number;endDay:number;plantId:string}) {
  const data=monthlyPlantData.filter(d=>d.day>=startDay&&d.day<=endDay);
  const names=[
    {name:"شیفت صبح",time:"۰۷:۰۰ تا ۱۵:۰۰"},
    {name:"شیفت عصر",time:"۱۵:۰۰ تا ۲۳:۰۰"},
    {name:"شیفت شب",time:"۲۳:۰۰ تا ۰۷:۰۰"}
  ];
  const rows=names.map((shift,index)=>{
    let production=0,downtime=0,electricity=0;
    data.forEach(day=>{
      const variation=((day.day*(index+2))%5-2)*0.006;
      const shares=[0.335+variation,0.335-variation*0.4,0.33-variation*0.6];
      const produced=[Math.round(day.productionTons*shares[0]),Math.round(day.productionTons*shares[1]),0];
      produced[2]=day.productionTons-produced[0]-produced[1];
      const stopShares=[0.31+((day.day%3)-1)*0.025,0.39-((day.day%3)-1)*0.01,0];
      stopShares[2]=1-stopShares[0]-stopShares[1];
      const stopped=[Math.round(day.downtimeMinutes*stopShares[0]),Math.round(day.downtimeMinutes*stopShares[1]),0];
      stopped[2]=day.downtimeMinutes-stopped[0]-stopped[1];
      const energyFactors=[1.015,0.985,1.005];
      const weighted=shares.reduce((sum,value,i)=>sum+value*energyFactors[i],0);
      const energyTotal=day.electricityKwh;
      const energyShare=shares[index]*energyFactors[index]/weighted;
      production+=produced[index];
      downtime+=stopped[index];
      electricity+=energyTotal*energyShare;
    });
    return {...shift,production,downtime,electricity,energyIntensity:production?electricity/production:0};
  });
  const totalProduction=rows.reduce((sum,r)=>sum+r.production,0);
  const totalDowntime=rows.reduce((sum,r)=>sum+r.downtime,0);
  const totalElectricity=rows.reduce((sum,r)=>sum+r.electricity,0);
  const maxProduction=Math.max(...rows.map(r=>r.production),1);
  const plant=getPlantById(plantId);
  const number=(value:number,digits=0)=>value.toLocaleString("fa-IR",{maximumFractionDigits:digits,minimumFractionDigits:digits});
  return <section className="monthly-section">
    <div className="section-title"><div><h2>مقایسه عملکرد شیفت‌ها</h2><small>{plant.name} • از روز {number(startDay)} تا روز {number(endDay)}</small></div><span className="demo-tag">مدل تخصیص نمایشی</span></div>
    <div className="monthly-kpis">
      <article><small>تولید مجموع سه شیفت</small><b>{number(totalProduction)} تن</b><span>در بازه انتخاب‌شده</span></article>
      <article><small>توقف تجمیعی</small><b>{number(totalDowntime/60,1)} ساعت</b><span>توزیع‌شده بین شیفت‌ها</span></article>
      <article><small>مصرف ویژه برق تجمیعی</small><b>{number(totalProduction?totalElectricity/totalProduction:0,1)} kWh/t</b><span>برآورد از داده روزانه نمونه</span></article>
      <article><small>روزهای تحلیل‌شده</small><b>{number(data.length)}</b><span>از داده ۳۰ روزه نمایشی</span></article>
    </div>
    <section className="panel" style={{padding:16,marginTop:16}}>
      <div className="panel-heading"><div><h3>مقایسه تولید هر شیفت</h3><small>مجموع تولید تخصیص‌یافته در بازه انتخابی</small></div></div>
      <div style={{display:"grid",gap:18,marginTop:18}}>
        {rows.map(row=><div key={row.name}>
          <div style={{display:"flex",justifyContent:"space-between",gap:12,marginBottom:8,flexWrap:"wrap"}}><b>{row.name} <small style={{fontWeight:400,color:"#9fb1c2"}}>({row.time})</small></b><strong>{number(row.production)} تن</strong></div>
          <div style={{height:13,background:"#1b3043",borderRadius:20,overflow:"hidden"}}><div style={{height:"100%",width:(row.production/maxProduction*100)+"%",background:"#39a6a0",borderRadius:20}}/></div>
        </div>)}
      </div>
    </section>
    <section className="panel" style={{padding:16,marginTop:14}}>
      <div className="panel-heading"><div><h3>جدول مقایسه شاخص‌های شیفت</h3><small>تولید، توقف و شدت مصرف انرژی</small></div></div>
      <div className="downtime-table">
        <div className="downtime-row downtime-head"><span>شیفت</span><span>تولید</span><span>توقف</span><span>برق مصرفی</span><span>kWh/t</span></div>
        {rows.map(row=><div className="downtime-row" key={row.name}><b>{row.name}</b><span>{number(row.production)} تن</span><span>{number(row.downtime)} دقیقه</span><span>{number(row.electricity)} kWh</span><strong>{number(row.energyIntensity,1)}</strong></div>)}
      </div>
    </section>
    <div className="manager-note"><b>محدودیت داده:</b> دیتاست فعلی فقط تجمیع روزانه دارد و زمان‌مهر تولید و انرژی در سطح شیفت در آن ثبت نشده است. بنابراین این صفحه برای نمایش قابلیت مقایسه، مقادیر روزانه را با الگوی ثابت و قطعی بین سه شیفت تقسیم می‌کند؛ اعداد، اندازه‌گیری واقعی شیفت نیستند و برای ارزیابی عملکرد پرسنل یا تصمیم عملیاتی قابل استفاده نیستند. پس از اتصال، محاسبات باید از داده‌های زمان‌دار باسکول، کنتورها و رخدادهای توقف انجام شود.</div>
  </section>;
}


function ShiftEventCorrelation({startDay,endDay,plantId}:{startDay:number;endDay:number;plantId:string}) {
  const latin=(value:string)=>value.replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  const shiftFor=(hour:number)=>hour>=7&&hour<15?0:hour>=15&&hour<23?1:2;
  const shifts=[{name:"صبح",time:"۰۷ تا ۱۵"},{name:"عصر",time:"۱۵ تا ۲۳"},{name:"شب",time:"۲۳ تا ۰۷"}];
  const plant=getPlantById(plantId);
  const production=shifts.map(()=>0);
  const target=shifts.map(()=>0);
  const stopMinutes=shifts.map(()=>0);
  const lostTons=shifts.map(()=>0);
  const stopCount=shifts.map(()=>0);
  const alarmCount=shifts.map(()=>0);
  const rows=monthlyPlantData.filter(d=>d.day>=startDay&&d.day<=endDay);
  rows.forEach(day=>{
    const variation=((day.day*2)%5-2)*0.006;
    const shares=[0.335+variation,0.335-variation*0.4,0.33-variation*0.6];
    const p=[Math.round(day.productionTons*shares[0]),Math.round(day.productionTons*shares[1]),0];
    const t=[Math.round(day.targetTons*shares[0]),Math.round(day.targetTons*shares[1]),0];
    p[2]=day.productionTons-p[0]-p[1];t[2]=day.targetTons-t[0]-t[1];
    p.forEach((v,i)=>{production[i]+=v;target[i]+=t[i];});
  });
  const events=monthlyDowntimeEvents.map(event=>{
    const day=Number(latin(event.dateLabel).match(/\d+/)?.[0]??0);
    const time=latin(event.startTime);
    const hour=Number(time.split(":")[0]??0);
    return {...event,day,hour,shift:shiftFor(hour)};
  }).filter(event=>event.day>=startDay&&event.day<=endDay);
  events.forEach(event=>{stopMinutes[event.shift]+=event.durationMinutes;lostTons[event.shift]+=event.lostProductionTons;stopCount[event.shift]++;});
  const alarms=simulatedAlarms.map(alarm=>{
    const match=latin(alarm.time).match(/روز\s*(\d+)\s*[•.]?\s*(\d{1,2}):(\d{2})/);
    const day=Number(match?.[1]??0),hour=Number(match?.[2]??0);
    return {...alarm,day,hour,shift:shiftFor(hour)};
  }).filter(alarm=>alarm.day>=startDay&&alarm.day<=endDay);
  alarms.forEach(alarm=>alarmCount[alarm.shift]++);
  const related=alarms.flatMap(alarm=>events.filter(event=>event.equipment.replace(/\s/g,"")===alarm.equipment.replace(/\s/g,"")&&Math.abs((event.day-alarm.day)*24+(event.hour-alarm.hour))<=36).map(event=>({alarm,event,hours:Math.abs((event.day-alarm.day)*24+(event.hour-alarm.hour))})));
  const number=(value:number,digits=0)=>value.toLocaleString("fa-IR",{maximumFractionDigits:digits,minimumFractionDigits:digits});
  return <section className="monthly-section">
    <div className="section-title"><div><h2>تحلیل توقف، هشدار و افت تولید در سطح شیفت</h2><small>{plant.name} • روز {number(startDay)} تا {number(endDay)}</small></div><span className="demo-tag">تحلیل هم‌بستگی نمایشی</span></div>
    <div className="monthly-kpis">
      <article><small>توقفات ثبت‌شده</small><b>{number(stopCount.reduce((a,b)=>a+b,0))}</b><span>رخداد در دفتر توقفات نمونه</span></article>
      <article><small>هشدارهای ثبت‌شده</small><b>{number(alarmCount.reduce((a,b)=>a+b,0))}</b><span>در بازه انتخابی</span></article>
      <article><small>موارد نزدیک از نظر تجهیز و زمان</small><b>{number(related.length)}</b><span>پنجره بررسی حداکثر ۳۶ ساعت</span></article>
      <article><small>تولید تخصیص‌یافته</small><b>{number(production.reduce((a,b)=>a+b,0))} تن</b><span>توزیع تخمینی از داده روزانه</span></article>
    </div>
    <section className="panel" style={{padding:16,marginTop:14}}>
      <div className="panel-heading"><div><h3>مقایسه شاخص‌های هر شیفت</h3><small>انحراف تولید از برنامه در کنار رخدادهای ثبت‌شده</small></div></div>
      <div className="downtime-table">
        <div className="downtime-row downtime-head"><span>شیفت</span><span>تولید تخمینی</span><span>انحراف از برنامه</span><span>توقف</span><span>هشدار</span><span>اثر ثبت‌شده</span></div>
        {shifts.map((shift,i)=><div className="downtime-row" key={shift.name}><b>{shift.name}<small>{shift.time}</small></b><span>{number(production[i])} تن</span><span className={production[i]<target[i]?"pending":"resolved"}>{number(production[i]-target[i])} تن</span><span>{number(stopMinutes[i])} دقیقه ({number(stopCount[i])})</span><span>{number(alarmCount[i])}</span><span>{number(lostTons[i])} تن</span></div>)}
      </div>
    </section>
    <section className="panel" style={{padding:16,marginTop:14}}>
      <div className="panel-heading"><div><h3>هشدارها و توقفات نزدیک به هم</h3><small>تطبیق بر اساس نام تجهیز و فاصله زمانی؛ نه اثبات رابطه علّی</small></div></div>
      {related.length?related.map((pair,i)=><div className="manager-note" key={pair.alarm.id+"-"+pair.event.id}><b>{pair.event.equipment}</b> • {pair.alarm.id} و {pair.event.id}<br/>هشدار: {pair.alarm.signal}<br/>توقف: روز {number(pair.event.day)}، {pair.event.startTime} • {pair.event.durationMinutes} دقیقه<br/>فاصله زمانی: {number(pair.hours)} ساعت • شیفت {shifts[pair.alarm.shift].name}</div>):<div className="manager-note">در بازه انتخابی تطبیق زمانی و تجهیزی مطابق قواعد نمایشی پیدا نشد.</div>}
    </section>
    <div className="manager-note"><b>محدودیت و تفسیر:</b> تولید شیفتی از داده روزانه به‌صورت تخمینی تقسیم شده است؛ رخدادهای توقف و هشدار فقط نمونه‌های ثبت‌شده‌اند. هم‌زمانی یا نزدیکی زمانی، علت مشترک را اثبات نمی‌کند. پس از اتصال واقعی باید از timestamp هم‌زمان‌شده PLC/SCADA، سیستم توقفات و باسکول استفاده شود. این ماژول صرفاً تحلیلی است و فرمان کنترلی صادر نمی‌کند.</div>
  </section>;
}


function QualityControlWorkspace({startDay,endDay,plantId}:{startDay:number;endDay:number;plantId:string}) {
  const plant=getPlantById(plantId);
  type LabRecord={id:string;plantId:string;sampleType:string;line:string;sampledAt:string;testedAt:string;method:string;resultSummary:string;status:string;reviewer:string};
  const storageKey="cement-intelligence-demo-lab-records-v1";
  const [labRecords,setLabRecords]=useState<LabRecord[]>([]);
  const [labReady,setLabReady]=useState(false);
  const [sampleType,setSampleType]=useState("سیمان تیپ ۲");
  const [line,setLine]=useState("خط ۱");
  const [sampledAt,setSampledAt]=useState("2026-12-11T08:00");
  const [testedAt,setTestedAt]=useState("2026-12-11T10:00");
  const [method,setMethod]=useState("روش آزمون مصوب آزمایشگاه");
  const [resultSummary,setResultSummary]=useState("");
  useEffect(()=>{try{const raw=window.localStorage.getItem(storageKey);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setLabRecords(parsed as LabRecord[]);}}catch{/* invalid demo storage */}setLabReady(true);},[]);
  useEffect(()=>{if(!labReady)return;try{window.localStorage.setItem(storageKey,JSON.stringify(labRecords));}catch{/* browser storage unavailable */}},[labRecords,labReady]);
  const addLabRecord=(event:React.FormEvent<HTMLFormElement>)=>{event.preventDefault();if(!resultSummary.trim()||!sampledAt||!testedAt||new Date(testedAt)<new Date(sampledAt))return;const record:LabRecord={id:"LAB-"+Date.now().toString().slice(-8),plantId,sampleType,line,sampledAt,testedAt,method,resultSummary,status:"در انتظار بازبینی",reviewer:"تعیین نشده"};setLabRecords(current=>[record,...current]);setResultSummary("");};
  const reviewLabRecord=(id:string,status:string)=>setLabRecords(current=>current.map(record=>record.id===id?{...record,status,reviewer:"بازبین نمایشی"}:record));
  const plantRecords=labRecords.filter(record=>record.plantId===plantId);

  const days=monthlyPlantData.filter(d=>d.day>=startDay&&d.day<=endDay);
  const samples=days.map(day=>{
    const variation=((day.day*7)%11)-5;
    const blaine=332+variation*2.1+(day.productionTons<2700?5:0);
    const strength2d=23.8+variation*.18-(day.downtimeMinutes>90?0.7:0);
    const strength28d=44.5+variation*.22-(day.downtimeMinutes>90?0.9:0);
    const setting=142+variation*2+(day.electricityKwhPerTon>100?5:0);
    const checks=[
      {label:"نرمی بلین",value:blaine,unit:"cm²/g",min:320,max:350},
      {label:"مقاومت ۲ روزه",value:strength2d,unit:"MPa",min:22,max:26},
      {label:"مقاومت ۲۸ روزه",value:strength28d,unit:"MPa",min:42,max:48},
      {label:"زمان گیرش اولیه",value:setting,unit:"دقیقه",min:120,max:180}
    ];
    const failed=checks.filter(c=>c.value<c.min||c.value>c.max);
    const belowPlan=day.productionTons<day.targetTons*.92;
    return {day,checks,failed,blaine,strength2d,strength28d,setting,belowPlan};
  });
  const allChecks=samples.reduce((sum,sample)=>sum+sample.checks.length,0);
  const failedChecks=samples.reduce((sum,sample)=>sum+sample.failed.length,0);
  const exceptionDays=samples.filter(s=>s.failed.length>0).length;
  const cooccur=samples.filter(s=>s.failed.length>0&&(s.day.downtimeMinutes>60||s.belowPlan)).length;
  const number=(value:number,digits=1)=>value.toLocaleString("fa-IR",{maximumFractionDigits:digits,minimumFractionDigits:digits});
  return <section className="monthly-section">
    <section className="panel" style={{padding:16,marginTop:14}}>
      <div className="panel-heading"><div><h3>دفتر ثبت نمونه‌های آزمایشگاهی</h3><small>ثبت نمونه، زمان آزمون و گردش بازبینی • داده محلی همین مرورگر</small></div><span className="demo-tag">Demo</span></div>
      <form onSubmit={addLabRecord} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:10,marginTop:12}}>
        <label>نوع محصول<select style={inputStyle} value={sampleType} onChange={e=>setSampleType(e.target.value)}><option>سیمان تیپ ۱</option><option>سیمان تیپ ۲</option><option>سیمان تیپ ۵</option><option>کلینکر</option></select></label>
        <label>خط تولید<select style={inputStyle} value={line} onChange={e=>setLine(e.target.value)}><option>خط ۱</option><option>خط ۲</option><option>آزمایشگاه مرکزی</option></select></label>
        <label>زمان نمونه‌برداری<input style={inputStyle} type="datetime-local" value={sampledAt} onChange={e=>setSampledAt(e.target.value)} required/></label>
        <label>زمان انجام آزمون<input style={inputStyle} type="datetime-local" value={testedAt} onChange={e=>setTestedAt(e.target.value)} required min={sampledAt}/></label>
        <label>روش / استاندارد آزمون<input style={inputStyle} value={method} onChange={e=>setMethod(e.target.value)} required/></label>
        <label style={{gridColumn:"1/-1"}}>خلاصه نتیجه و مقادیر آزمون<textarea style={{...inputStyle,minHeight:72}} value={resultSummary} onChange={e=>setResultSummary(e.target.value)} placeholder="مثلاً بلین، مقاومت فشاری، زمان گیرش و شماره برگه آزمایش..." required/></label>
        <button type="submit" style={{padding:11,border:0,borderRadius:9,background:"#1976a5",color:"white",font:"inherit",cursor:"pointer"}}>ثبت نمونه برای بازبینی</button>
      </form>
      <div className="monthly-kpis" style={{marginTop:14}}>
        <article><small>نمونه‌های ثبت‌شده</small><b>{number(plantRecords.length,0)}</b><span>در این کارخانه</span></article>
        <article><small>در انتظار بازبینی</small><b>{number(plantRecords.filter(r=>r.status==="در انتظار بازبینی").length,0)}</b><span>نیازمند بررسی مسئول کیفیت</span></article>
        <article><small>تأییدشده</small><b>{number(plantRecords.filter(r=>r.status==="تأییدشده").length,0)}</b><span>بازبینی نمایشی</span></article>
        <article><small>نیازمند بررسی</small><b>{number(plantRecords.filter(r=>r.status==="نیازمند بررسی").length,0)}</b><span>نیازمند اقدام تکمیلی</span></article>
      </div>
      <div className="downtime-table" style={{marginTop:12}}>
        <div className="downtime-row downtime-head"><span>شناسه / محصول</span><span>خط</span><span>نمونه‌برداری</span><span>آزمون</span><span>روش / نتیجه</span><span>وضعیت / اقدام</span></div>
        {plantRecords.map(record=><div className="downtime-row" key={record.id}><b>{record.id}<small>{record.sampleType}</small></b><span>{record.line}</span><span>{record.sampledAt.replace("T"," ")}</span><span>{record.testedAt.replace("T"," ")}</span><span>{record.method}<small>{record.resultSummary}</small></span><span><b>{record.status}</b><small>بازبین: {record.reviewer}</small>{record.status==="در انتظار بازبینی"?<div style={{display:"flex",gap:5,flexWrap:"wrap",marginTop:6}}><button type="button" onClick={()=>reviewLabRecord(record.id,"تأییدشده")} style={{padding:"5px 8px",borderRadius:7,border:0,cursor:"pointer"}}>تأیید</button><button type="button" onClick={()=>reviewLabRecord(record.id,"نیازمند بررسی")} style={{padding:"5px 8px",borderRadius:7,border:0,cursor:"pointer"}}>ارجاع</button></div>:null}</span></div>)}
        {!plantRecords.length?<div className="manager-note">هنوز نمونه‌ای در دفتر ثبت نشده است. با فرم بالا می‌توان یک نمونه آزمایشی ایجاد کرد.</div>:null}
      </div>
      <div className="manager-note">ثبت و بازبینی این نسخه فقط در localStorage مرورگر انجام می‌شود و نام بازبین نمونه‌ای است؛ احراز هویت، امضای دیجیتال، کنترل دسترسی واقعی و سوابق ممیزی سروری در این نسخه فعال نیست. تأیید نمایشی به معنی آزادسازی محصول نیست.</div>
    </section>

    <div className="section-title"><div><h2>آزمایشگاه و پایش کیفیت محصول</h2><small>{plant.name} • روز {number(startDay,0)} تا {number(endDay,0)}</small></div><span className="demo-tag">نمونه‌های آزمایشگاهی مصنوعی</span></div>
    <div className="monthly-kpis">
      <article><small>نمونه‌های بررسی‌شده</small><b>{number(samples.length,0)}</b><span>یک نمونه نمایشی در هر روز</span></article>
      <article><small>روزهای دارای خروج از بازه</small><b>{number(exceptionDays,0)}</b><span>حداقل یک شاخص خارج از بازه نمونه</span></article>
      <article><small>شاخص‌های خارج از بازه</small><b>{number(failedChecks,0)} از {number(allChecks,0)}</b><span>حدود مرجع صرفاً نمایشی</span></article>
      <article><small>هم‌زمانی با توقف یا افت تولید</small><b>{number(cooccur,0)}</b><span>سرنخ بررسی، نه رابطه علّی</span></article>
    </div>
    <section className="panel" style={{padding:16,marginTop:14}}>
      <div className="panel-heading"><div><h3>شاخص‌های آزمایشگاهی و بازه مرجع نمایشی</h3><small>برای نمایش ساختار کنترل کیفیت؛ قابل تنظیم بر اساس نوع سیمان و استاندارد مصوب</small></div></div>
      <div className="downtime-table">
        <div className="downtime-row downtime-head"><span>شاخص</span><span>کمینه مرجع</span><span>بیشینه مرجع</span><span>واحد</span><span>تعداد خروج</span></div>
        {samples[0]?.checks.map(check=><div className="downtime-row" key={check.label}><b>{check.label}</b><span>{number(check.min)}</span><span>{number(check.max)}</span><span>{check.unit}</span><span>{number(samples.filter(s=>s.checks.find(c=>c.label===check.label)!.value<check.min||s.checks.find(c=>c.label===check.label)!.value>check.max).length,0)}</span></div>)}
      </div>
    </section>
    <section className="panel" style={{padding:16,marginTop:14}}>
      <div className="panel-heading"><div><h3>روند روزانه نتایج آزمایشگاه</h3><small>بلین، مقاومت فشاری و زمان گیرش؛ مقدارهای مصنوعی</small></div></div>
      <div className="downtime-table">
        <div className="downtime-row downtime-head"><span>روز</span><span>بلین cm²/g</span><span>مقاومت ۲ روزه MPa</span><span>مقاومت ۲۸ روزه MPa</span><span>گیرش اولیه</span><span>نتیجه</span></div>
        {samples.map(sample=><div className="downtime-row" key={sample.day.day}><b>{sample.day.dateLabel}</b><span>{number(sample.blaine)}</span><span>{number(sample.strength2d)}</span><span>{number(sample.strength28d)}</span><span>{number(sample.setting,0)} دقیقه</span><span className={sample.failed.length?"pending":"resolved"}>{sample.failed.length?sample.failed.length+" مورد بررسی":"در بازه نمونه"}</span></div>)}
      </div>
    </section>
    <section className="panel" style={{padding:16,marginTop:14}}>
      <div className="panel-heading"><div><h3>ارتباط کیفیت با شرایط تولید و توقفات</h3><small>شناسایی روزهایی که خروج کیفیت با توقف یا افت تولید هم‌زمان شده است</small></div></div>
      {samples.filter(s=>s.failed.length>0).length?samples.filter(s=>s.failed.length>0).map(sample=><div className="manager-note" key={sample.day.day}><b>{sample.day.dateLabel}</b> • {sample.failed.map(f=>f.label).join("، ")}<br/>تولید: {number(sample.day.productionTons,0)} تن از برنامه {number(sample.day.targetTons,0)} تن • توقف ثبت‌شده: {number(sample.day.downtimeMinutes,0)} دقیقه<br/>پیشنهاد بررسی: تطبیق زمان نمونه‌برداری با تغییر خوراک، شرایط آسیاب، توقفات و زمان ثبت نتایج آزمایشگاه.</div>):<div className="manager-note">در این بازه نمونه‌ای خارج از بازه مرجع نمایشی ثبت نشده است.</div>}
    </section>
    <div className="manager-note"><b>محدودیت مهم:</b> این نتایج و حدود، داده و مرجع واقعی کارخانه نیستند و برای تأیید یا رد محصول، آزادسازی محموله یا تصمیم آزمایشگاهی قابل استفاده نیستند. در نسخه واقعی، نتایج LIMS باید با شناسه نمونه، نوع سیمان، خط، زمان نمونه‌برداری، زمان آزمون، روش استاندارد و حدود مصوب کنترل کیفیت ثبت شوند. هم‌زمانی افت کیفیت با توقف، علت را اثبات نمی‌کند.</div>
  </section>;
}


type ShipmentEvent={id:string;stage:string;status:string;at:string;note:string};
type DemoShipmentLot={id:string;plantId:string;product:string;line:string;silo:string;sampleId:string;qualityStatus:string;loadingStatus:string;dispatchRef:string;createdAt:string;events?:ShipmentEvent[];vehiclePlate?:string;carrier?:string;driver?:string;weighbridgeTicket?:string;grossWeight?:string;tareWeight?:string;loadingRecordId?:string;quantity?:number;destination?:string};
function ShipmentTraceability({plantId}:{plantId:string}){
 const key="cement-intelligence-demo-shipment-lots-v1";
 const [lots,setLots]=useState<DemoShipmentLot[]>([]);
 const [labRecords,setLabRecords]=useState<Array<{id:string;plantId:string;sampleType:string;line:string;status:string;resultSummary:string;reviewer:string}>>([]);
 const [ready,setReady]=useState(false);
 const [product,setProduct]=useState("سیمان تیپ ۲");
 const [line,setLine]=useState("خط ۱");
 const [silo,setSilo]=useState("سیلو ۱");
 const [sampleId,setSampleId]=useState("");
 const [dispatchRef,setDispatchRef]=useState("");
 const [filter,setFilter]=useState("همه");
 useEffect(()=>{const refreshLots=()=>{try{const raw=window.localStorage.getItem(key);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setLots(parsed as DemoShipmentLot[]);}}catch{/* invalid demo storage */}};refreshLots();setReady(true);window.addEventListener("cement-loading-created",refreshLots);return()=>window.removeEventListener("cement-loading-created",refreshLots);},[]);
 useEffect(()=>{const readLab=()=>{try{const raw=window.localStorage.getItem("cement-intelligence-demo-lab-records-v1");if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setLabRecords(parsed);}}catch{/* invalid lab demo storage */}};readLab();window.addEventListener("storage",readLab);return()=>window.removeEventListener("storage",readLab);},[]);
 useEffect(()=>{if(!ready)return;try{window.localStorage.setItem(key,JSON.stringify(lots));window.dispatchEvent(new Event("cement-shipment-updated"));}catch{/* browser storage unavailable */}},[lots,ready]);
 const scoped=lots.filter(x=>x.plantId===plantId);
 const visible=scoped.filter(x=>filter==="همه"||x.loadingStatus===filter||effectiveQuality(x)===filter);
 const linkedLab=(lot:DemoShipmentLot)=>labRecords.find(r=>r.id===lot.sampleId&&r.plantId===lot.plantId&&r.sampleType===lot.product&&r.line===lot.line);
 const effectiveQuality=(lot:DemoShipmentLot)=>linkedLab(lot)?.status==="تأییدشده"?"تأییدشده":linkedLab(lot)?.status==="نیازمند بررسی"?"نیازمند بررسی":"در انتظار تطبیق QC";
 const createLot=(event:React.FormEvent<HTMLFormElement>)=>{event.preventDefault();const now=new Date().toISOString();const id="LOT-"+Date.now().toString().slice(-8);const record:DemoShipmentLot={id,plantId,product,line,silo,sampleId:sampleId.trim()||"ثبت‌نشده",qualityStatus:"در انتظار تطبیق QC",loadingStatus:"آماده‌سازی",dispatchRef:dispatchRef.trim()||"تخصیص‌نیافته",createdAt:now,events:[{id:"EV-"+Date.now(),stage:"ثبت محموله",status:"ایجاد شد",at:now,note:"شناسه محموله در سامانه نمایشی ایجاد شد."}]};setLots(current=>[record,...current]);setSampleId("");setDispatchRef("");};
 const update=(id:string,value:string)=>{
  const lot=lots.find(x=>x.id===id);
  if(!lot||value===lot.loadingStatus)return;
  if(value==="بارگیری تکمیل"){
   const approved=effectiveQuality(lot)==="تأییدشده"&&!!linkedLab(lot);
   const gross=Number(lot.grossWeight),tare=Number(lot.tareWeight);
   const checks=[
    {ok:approved,message:"تطبیق نمونه و تأیید کنترل کیفیت کامل نشده است."},
    {ok:!!lot.dispatchRef&&lot.dispatchRef!=="تخصیص‌نیافته",message:"شماره حواله / ارسال ثبت نشده است."},
    {ok:!!lot.vehiclePlate&&!!lot.carrier&&!!lot.driver,message:"پلاک خودرو، شرکت حمل و راننده باید ثبت شوند."},
    {ok:!!lot.weighbridgeTicket,message:"شماره قبض باسکول ثبت نشده است."},
    {ok:!!lot.grossWeight&&!!lot.tareWeight&&Number.isFinite(gross)&&Number.isFinite(tare)&&gross>0&&tare>=0&&gross>=tare,message:"وزن ناخالص و تِر معتبر نیستند؛ وزن خالص باید صفر یا مثبت باشد."}
   ];
   const failed=checks.find(check=>!check.ok);
   if(failed){window.alert("امکان تکمیل بارگیری وجود ندارد.\\n"+failed.message);return;}
  }
  const now=new Date().toISOString();
  setLots(current=>current.map(x=>x.id!==id?x:{...x,loadingStatus:value,events:[...(x.events||[]),{id:"EV-"+Date.now(),stage:"بارگیری",status:value,at:now,note:"وضعیت بارگیری پس از کنترل الزامات پرونده در نسخه نمایشی تغییر کرد."}]}));
 };
 const saveTraceability=(id:string,form:HTMLFormElement)=>{const data=new FormData(form);const fields={line:String(data.get("line")||""),silo:String(data.get("silo")||""),sampleId:String(data.get("sampleId")||""),dispatchRef:String(data.get("dispatchRef")||"")};setLots(current=>current.map(x=>{if(x.id!==id)return x;const now=new Date().toISOString();return {...x,...fields,events:[...(x.events||[]),{id:"EV-"+Date.now(),stage:"تکمیل مشخصات ردیابی",status:"به‌روزرسانی شد",at:now,note:"خط تولید، سیلو، شناسه نمونه و حواله در پرونده محموله ثبت شد."}]};}));};
 const saveTransport=(id:string,form:HTMLFormElement)=>{const data=new FormData(form);const fields={vehiclePlate:String(data.get("vehiclePlate")||""),carrier:String(data.get("carrier")||""),driver:String(data.get("driver")||""),weighbridgeTicket:String(data.get("weighbridgeTicket")||""),grossWeight:String(data.get("grossWeight")||""),tareWeight:String(data.get("tareWeight")||"")};setLots(current=>current.map(x=>{if(x.id!==id)return x;const now=new Date().toISOString();return {...x,...fields,events:[...(x.events||[]),{id:"EV-"+Date.now(),stage:"اطلاعات حمل و باسکول",status:"به‌روزرسانی شد",at:now,note:"اطلاعات وسیله حمل و باسکول در پرونده محموله ثبت شد."}]};}));};
 const stages=(lot:DemoShipmentLot)=>[{label:"تولید / خط",done:true},{label:"انتقال به سیلو",done:!!lot.silo},{label:"تطبیق نمونه QC",done:effectiveQuality(lot)==="تأییدشده"&&!!linkedLab(lot)},{label:"بارگیری",done:lot.loadingStatus==="بارگیری تکمیل"},{label:"حواله / ارسال",done:!!lot.dispatchRef&&lot.dispatchRef!=="تخصیص‌نیافته"}];
 const shipmentIssues=scoped.map(lot=>{
  const issues:string[]=[];
  if(effectiveQuality(lot)!=="تأییدشده")issues.push("تطبیق QC تأیید نشده");
  if(!lot.dispatchRef||lot.dispatchRef==="تخصیص‌نیافته")issues.push("شماره حواله ثبت نشده");
  if(!lot.vehiclePlate||!lot.carrier||!lot.driver)issues.push("اطلاعات خودرو / حمل ناقص");
  if(!lot.weighbridgeTicket)issues.push("قبض باسکول ثبت نشده");
  const gross=Number(lot.grossWeight),tare=Number(lot.tareWeight);
  if(!lot.grossWeight||!lot.tareWeight)issues.push("وزن ناخالص یا تِر ناقص");
  else if(!Number.isFinite(gross)||!Number.isFinite(tare)||gross<=0||tare<0||gross<tare)issues.push("مقادیر وزن نامعتبر");
  return {lot,issues};
 }).filter(x=>x.issues.length>0);
 const issueCount=(label:string)=>shipmentIssues.filter(x=>x.issues.includes(label)).length;
 const printDossier=(lot:DemoShipmentLot)=>{
  const lab=linkedLab(lot);
  const esc=(value:unknown)=>String(value??"—").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]!));
  const net=lot.grossWeight&&lot.tareWeight&&Number(lot.grossWeight)>=Number(lot.tareWeight)?(Number(lot.grossWeight)-Number(lot.tareWeight)).toFixed(3)+" تن":"ثبت نشده";
  const events=[...(lot.events||[])].sort((a,b)=>a.at.localeCompare(b.at)).map(e=>"<tr><td>"+esc(new Date(e.at).toLocaleString("fa-IR"))+"</td><td>"+esc(e.stage)+"</td><td>"+esc(e.status)+"</td><td>"+esc(e.note)+"</td></tr>").join("");
  const w=window.open("","_blank","width=1000,height=800");
  if(!w){window.alert("پنجره چاپ باز نشد؛ اجازه بازشدن پنجره جدید را در مرورگر فعال کنید.");return;}
  w.document.open();
  w.document.write(`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>پرونده محموله ${esc(lot.id)}</title><style>
  body{font-family:Tahoma,Arial,sans-serif;color:#17212b;margin:28px;line-height:1.8}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:24px 0 8px;border-bottom:1px solid #bbb;padding-bottom:5px}.muted{color:#667085;font-size:12px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.item{border:1px solid #ddd;border-radius:8px;padding:9px}.item small{display:block;color:#667085}.item b{display:block}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #ccc;padding:7px;text-align:right;vertical-align:top}th{background:#f0f2f4}.notice{margin-top:22px;padding:10px;background:#f5f5f5;border:1px solid #ddd;font-size:11px}@media print{body{margin:12mm}button{display:none}}
  </style></head><body><h1>پرونده ردیابی محموله</h1><div class="muted">ORBITA Enterprise Intelligence • گزارش نمایشی • ${esc(new Date().toLocaleString("fa-IR"))}</div>
  <h2>مشخصات محموله</h2><div class="grid">
  <div class="item"><small>شناسه محموله</small><b>${esc(lot.id)}</b></div><div class="item"><small>کارخانه / شناسه</small><b>${esc(lot.plantId)}</b></div><div class="item"><small>محصول</small><b>${esc(lot.product)}</b></div>
  <div class="item"><small>خط تولید</small><b>${esc(lot.line)}</b></div><div class="item"><small>سیلو / انبار</small><b>${esc(lot.silo)}</b></div><div class="item"><small>زمان ثبت</small><b>${esc(new Date(lot.createdAt).toLocaleString("fa-IR"))}</b></div>
  <div class="item"><small>شناسه نمونه آزمایشگاه</small><b>${esc(lot.sampleId)}</b></div><div class="item"><small>وضعیت کیفیت متصل</small><b>${esc(effectiveQuality(lot))}</b></div><div class="item"><small>وضعیت بارگیری</small><b>${esc(lot.loadingStatus)}</b></div>
  <div class="item"><small>شماره حواله / ارسال</small><b>${esc(lot.dispatchRef)}</b></div><div class="item"><small>پلاک خودرو</small><b>${esc(lot.vehiclePlate)}</b></div><div class="item"><small>شرکت حمل / پیمانکار</small><b>${esc(lot.carrier)}</b></div>
  <div class="item"><small>راننده</small><b>${esc(lot.driver)}</b></div><div class="item"><small>قبض باسکول</small><b>${esc(lot.weighbridgeTicket)}</b></div><div class="item"><small>وزن ناخالص / تِر / خالص</small><b>${esc(lot.grossWeight)} / ${esc(lot.tareWeight)} / ${esc(net)}</b></div></div>
  <h2>تطبیق آزمایشگاه</h2><p>${lab?"شناسه نمونه: "+esc(lab.id)+" | نتیجه: "+esc(lab.resultSummary)+" | بازبین: "+esc(lab.reviewer):"نمونه منطبق و تأییدشده در دفتر آزمایشگاه نمایشی یافت نشد."}</p>
  <h2>تاریخچه رویدادها</h2><table><thead><tr><th>زمان</th><th>مرحله</th><th>وضعیت</th><th>شرح</th></tr></thead><tbody>${events||"<tr><td colspan='4'>رویدادی ثبت نشده است.</td></tr>"}</tbody></table>
  <div class="notice">این گزارش از داده‌های محلی و نمایشی مرورگر تهیه شده است. اطلاعات حمل و باسکول دستی هستند و به سامانه واقعی متصل نیستند. این سند مجوز آزادسازی محصول یا بارگیری محسوب نمی‌شود.</div><p><button onclick="window.print()">چاپ / ذخیره PDF</button></p><script>window.onload=()=>window.print();</script></body></html>`);
  w.document.close();
 };
 return <section className="monthly-section">
  <div className="section-title"><div><h2>ردیابی محموله از تولید تا ارسال</h2><small>پیوند نمایشی خط تولید، سیلو، نمونه کیفیت و وضعیت بارگیری</small></div><span className="demo-tag">داده محلی Demo</span></div>
  <div className="monthly-kpis">
   <article><small>محموله‌های ثبت‌شده</small><b>{scoped.length.toLocaleString("fa-IR")}</b><span>در کارخانه انتخابی</span></article>
   <article><small>در انتظار تطبیق کیفیت</small><b>{scoped.filter(x=>effectiveQuality(x)!=="تأییدشده").length.toLocaleString("fa-IR")}</b><span>نیازمند کنترل مستندات QC</span></article>
   <article><small>در حال آماده‌سازی / بارگیری</small><b>{scoped.filter(x=>x.loadingStatus!=="بارگیری تکمیل").length.toLocaleString("fa-IR")}</b><span>وضعیت عملیاتی نمونه</span></article>
   <article><small>ارسال تکمیل‌شده</small><b>{scoped.filter(x=>x.loadingStatus==="بارگیری تکمیل"&&x.dispatchRef!=="تخصیص‌نیافته").length.toLocaleString("fa-IR")}</b><span>دارای مرجع حواله</span></article>
  </div>
  <section className="panel" style={{padding:16,marginTop:14}}>
   <div className="panel-heading"><div><h3>کنترل مغایرت و مدارک ناقص</h3><small>بازبینی کامل‌بودن اطلاعات هر محموله پیش از تکمیل ارسال</small></div><span className="demo-tag">{shipmentIssues.length.toLocaleString("fa-IR")} محموله نیازمند بررسی</span></div>
   <div className="monthly-kpis" style={{marginTop:12}}>
    <article><small>QC تأییدنشده</small><b>{issueCount("تطبیق QC تأیید نشده").toLocaleString("fa-IR")}</b><span>نیازمند تطبیق نمونه معتبر</span></article>
    <article><small>حواله ثبت‌نشده</small><b>{issueCount("شماره حواله ثبت نشده").toLocaleString("fa-IR")}</b><span>مرجع ارسال ناقص</span></article>
    <article><small>مدارک حمل ناقص</small><b>{issueCount("اطلاعات خودرو / حمل ناقص").toLocaleString("fa-IR")}</b><span>پلاک، پیمانکار یا راننده</span></article>
    <article><small>اطلاعات باسکول ناقص / نامعتبر</small><b>{(issueCount("قبض باسکول ثبت نشده")+issueCount("وزن ناخالص یا تِر ناقص")+issueCount("مقادیر وزن نامعتبر")).toLocaleString("fa-IR")}</b><span>نیازمند تکمیل یا اصلاح</span></article>
   </div>
   {shipmentIssues.length? <div className="downtime-table" style={{marginTop:12}}>
    <div className="downtime-row downtime-head"><span>شناسه محموله</span><span>محصول / خط</span><span>موارد نیازمند بررسی</span></div>
    {shipmentIssues.slice(0,12).map(({lot,issues})=><div className="downtime-row" key={lot.id}><b>{lot.id}</b><span>{lot.product} • {lot.line}</span><span style={{color:"#e5b65d"}}>{issues.join("؛ ")}</span></div>)}
    {shipmentIssues.length>12?<div className="manager-note">۱۲ مورد از {shipmentIssues.length.toLocaleString("fa-IR")} محموله نمایش داده شده است.</div>:null}
   </div>:<div className="manager-note" style={{marginTop:12}}>در داده‌های این کارخانه مغایرتی از نوع کنترل‌های نمایشی تعریف‌شده پیدا نشد.</div>}
   <div className="manager-note">این کنترل‌ها صرفاً کامل‌بودن فیلدهای ثبت‌شده را بررسی می‌کنند؛ اعتبار حقوقی اسناد، صحت باسکول یا مجازبودن ارسال را تأیید نمی‌کنند.</div>
  </section>
  <section className="panel" style={{padding:16,marginTop:14}}>
   <div className="panel-heading"><div><h3>ایجاد شناسه محموله</h3><small>برای ردیابی نمایشی هر بچ یا محموله</small></div></div>
   <form onSubmit={createLot} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,marginTop:12}}>
    <label>نوع محصول<select style={inputStyle} value={product} onChange={e=>setProduct(e.target.value)}><option>سیمان تیپ ۱</option><option>سیمان تیپ ۲</option><option>سیمان تیپ ۵</option><option>کلینکر</option></select></label>
    <label>خط تولید<select style={inputStyle} value={line} onChange={e=>setLine(e.target.value)}><option>خط ۱</option><option>خط ۲</option></select></label>
    <label>سیلو<select style={inputStyle} value={silo} onChange={e=>setSilo(e.target.value)}><option>سیلو ۱</option><option>سیلو ۲</option><option>سیلو ۳</option><option>انبار کلینکر</option></select></label>
    <label>شناسه نمونه آزمایشگاه<input style={inputStyle} value={sampleId} onChange={e=>setSampleId(e.target.value)} placeholder="مثلاً LAB-000123"/></label>
    <label>شماره حواله / مرجع ارسال<input style={inputStyle} value={dispatchRef} onChange={e=>setDispatchRef(e.target.value)} placeholder="مثلاً DSP-1405-001"/></label>
    <button type="submit" style={{padding:11,border:0,borderRadius:9,background:"#1976a5",color:"white",font:"inherit",cursor:"pointer"}}>ایجاد محموله</button>
   </form>
  </section>
  <section className="panel" style={{padding:16,marginTop:14}}>
   <div className="panel-heading"><div><h3>دفتر ردیابی محموله‌ها</h3><small>وضعیت هر مرحله و پیوند شناسه‌های مرتبط</small></div><select style={{...inputStyle,width:"auto"}} value={filter} onChange={e=>setFilter(e.target.value)}><option>همه</option><option>در انتظار تطبیق QC</option><option>تأییدشده</option><option>نیازمند بررسی</option><option>آماده‌سازی</option><option>در حال بارگیری</option><option>بارگیری تکمیل</option></select></div>
   {visible.map(lot=><article key={lot.id} style={{border:"1px solid #29445b",borderRadius:12,padding:13,marginTop:12}}>
    <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><div><b>{lot.id} • {lot.product}</b><small style={{display:"block",opacity:.75,marginTop:5}}>{lot.line} • {lot.silo} • ثبت {new Date(lot.createdAt).toLocaleString("fa-IR")}</small></div><div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}><span className="demo-tag">{lot.loadingStatus}</span><button type="button" onClick={()=>printDossier(lot)} style={{padding:"7px 11px",border:"1px solid #47718c",borderRadius:8,background:"#18364c",color:"#eaf4fb",font:"inherit",cursor:"pointer"}}>چاپ پرونده / PDF</button></div></div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(125px,1fr))",gap:8,marginTop:12}}>
     {stages(lot).map((stage,index)=><div key={stage.label} style={{padding:9,borderRadius:8,background:stage.done?"#123b36":"#352f20",border:"1px solid "+(stage.done?"#267b67":"#79612d")}}><b>{index+1}. {stage.label}</b><small style={{display:"block",marginTop:4}}>{stage.done?"ثبت / تکمیل‌شده":"در انتظار تکمیل"}</small></div>)}
    </div>
    <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:12}}>
     <span className="manager-note">نمونه QC: {lot.sampleId}</span><span className="manager-note">حواله: {lot.dispatchRef}</span>{lot.loadingRecordId?<span className="manager-note">شناسه بارگیری: {lot.loadingRecordId} • مقدار: {(lot.quantity||0).toLocaleString("fa-IR")} تن</span>:null}{lot.destination?<span className="manager-note">مقصد ثبت‌شده: {lot.destination}</span>:null}
    </div>
    <details style={{marginTop:14,borderTop:"1px solid #29445b",paddingTop:12}}>
     <summary style={{cursor:"pointer",fontWeight:700}}>تکمیل شناسه‌های تولید، سیلو، آزمایشگاه و حواله</summary>
     <form onSubmit={e=>{e.preventDefault();saveTraceability(lot.id,e.currentTarget);}} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:10,marginTop:12}}>
      <label>خط تولید<input name="line" defaultValue={lot.line} style={inputStyle} placeholder="مثلاً خط ۱"/></label>
      <label>سیلو / انبار<input name="silo" defaultValue={lot.silo} style={inputStyle} placeholder="مثلاً سیلو ۲"/></label>
      <label>شناسه نمونه آزمایشگاه<input name="sampleId" defaultValue={lot.sampleId==="ثبت‌نشده"?"":lot.sampleId} style={inputStyle} placeholder="شناسه نمونه LIMS"/></label>
      <label>شماره حواله / ارسال<input name="dispatchRef" defaultValue={lot.dispatchRef==="تخصیص‌نیافته"?"":lot.dispatchRef} style={inputStyle} placeholder="شماره حواله"/></label>
      <button type="submit" style={{padding:11,border:0,borderRadius:9,background:"#1976a5",color:"white",font:"inherit",cursor:"pointer"}}>ذخیره مشخصات ردیابی</button>
     </form>
    </details>
    <details style={{marginTop:14,borderTop:"1px solid #29445b",paddingTop:12}}>
     <summary style={{cursor:"pointer",fontWeight:700}}>پرونده حمل و اطلاعات باسکول</summary>
     <form onSubmit={e=>{e.preventDefault();saveTransport(lot.id,e.currentTarget);}} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:10,marginTop:12}}>
      <label>شماره پلاک<input name="vehiclePlate" defaultValue={lot.vehiclePlate||""} style={inputStyle} placeholder="شماره پلاک"/></label>
      <label>شرکت حمل / پیمانکار<input name="carrier" defaultValue={lot.carrier||""} style={inputStyle} placeholder="نام شرکت حمل"/></label>
      <label>راننده<input name="driver" defaultValue={lot.driver||""} style={inputStyle} placeholder="نام راننده (دمو)"/></label>
      <label>شماره قبض باسکول<input name="weighbridgeTicket" defaultValue={lot.weighbridgeTicket||""} style={inputStyle} placeholder="WB-000123"/></label>
      <label>وزن ناخالص (تن)<input name="grossWeight" type="number" min="0" step="0.001" defaultValue={lot.grossWeight||""} style={inputStyle}/></label>
      <label>وزن خالی / تِر (تن)<input name="tareWeight" type="number" min="0" step="0.001" defaultValue={lot.tareWeight||""} style={inputStyle}/></label>
      <div className="manager-note" style={{margin:0,alignSelf:"end"}}><b>وزن خالص محاسباتی:</b> {lot.grossWeight&&lot.tareWeight&&Number(lot.grossWeight)>=Number(lot.tareWeight)?(Number(lot.grossWeight)-Number(lot.tareWeight)).toLocaleString("fa-IR",{maximumFractionDigits:3})+" تن":"پس از ثبت وزن معتبر نمایش داده می‌شود."}</div>
      <button type="submit" style={{padding:11,border:0,borderRadius:9,background:"#1976a5",color:"white",font:"inherit",cursor:"pointer"}}>ذخیره اطلاعات حمل</button>
     </form>
    </details>
    <details style={{marginTop:12,borderTop:"1px solid #29445b",paddingTop:12}}>
     <summary style={{cursor:"pointer",fontWeight:700}}>تاریخچه و ردپای تغییرات ({(lot.events||[]).length.toLocaleString("fa-IR")} رویداد)</summary>
     <div className="lifecycle-timeline" style={{marginTop:12}}>{[...(lot.events||[])].sort((a,b)=>a.at.localeCompare(b.at)).map(event=><div className="lifecycle-event" key={event.id}><i/><div><b>{event.stage} • {event.status}</b><time>{new Date(event.at).toLocaleString("fa-IR")}</time><p>{event.note}</p></div></div>)}{!(lot.events||[]).length?<small>برای محموله‌های قدیمی، تاریخچه از زمان فعال‌سازی این قابلیت ثبت می‌شود.</small>:null}</div>
    </details>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:10,marginTop:10}}>
     <div className="manager-note" style={{margin:0}}><b>وضعیت QC متصل:</b> {effectiveQuality(lot)}<small style={{display:"block"}}>{linkedLab(lot)?`نمونه ${linkedLab(lot)!.id} • ${linkedLab(lot)!.reviewer} • ${linkedLab(lot)!.resultSummary}`:"نمونه تأییدشده منطبق با محصول، خط و کارخانه یافت نشد."}</small></div>
     <label>وضعیت بارگیری<select style={inputStyle} value={lot.loadingStatus} onChange={e=>update(lot.id,e.target.value)}><option>آماده‌سازی</option><option>در حال بارگیری</option><option disabled={effectiveQuality(lot)!=="تأییدشده"||!linkedLab(lot)}>بارگیری تکمیل (نیازمند تأیید QC متصل)</option></select></label>
    </div>
   </article>)}
   {!visible.length?<div className="manager-note">برای این کارخانه محموله‌ای با فیلتر انتخاب‌شده وجود ندارد. از فرم بالا یک رکورد نمایشی ایجاد کنید.</div>:null}
  </section>
  <div className="manager-note"><b>کنترل مهم:</b> وضعیت QC از دفتر آزمایشگاه همین مرورگر خوانده می‌شود و فقط نمونه‌ای با شناسه، کارخانه، محصول و خط منطبق قابل تطبیق است. تکمیل بارگیری در دمو فقط با نمونه تأییدشده منطبق امکان‌پذیر است. در نسخه عملیاتی باید شناسه محموله به بچ تولید، شناسه نمونه معتبر LIMS، نتیجه تأییدشده، سیلو، باسکول، خودرو و سند حمل متصل شود. اطلاعات خودرو، پیمانکار، باسکول و وزن‌ها دستی و محلی هستند و به سامانه باسکول یا حمل متصل نیستند. این نسخه هیچ مجوز واقعی برای آزادسازی محصول یا بارگیری صادر نمی‌کند.</div>
 </section>;
}



function ShipmentOverview({plantId,onOpen}:{plantId:string;onOpen:()=>void}){
 const [lots,setLots]=useState<DemoShipmentLot[]>([]);
 const refresh=()=>{try{const raw=window.localStorage.getItem("cement-intelligence-demo-shipment-lots-v1");if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setLots(parsed as DemoShipmentLot[]);}}catch{/* ignore demo storage */}};
 useEffect(()=>{refresh();const handler=()=>refresh();window.addEventListener("cement-shipment-updated",handler);window.addEventListener("storage",handler);return()=>{window.removeEventListener("cement-shipment-updated",handler);window.removeEventListener("storage",handler);};},[]);
 const scoped=lots.filter(x=>x.plantId===plantId);
 const preparing=scoped.filter(x=>x.loadingStatus==="آماده‌سازی").length;
 const loading=scoped.filter(x=>x.loadingStatus==="در حال بارگیری").length;
 const completed=scoped.filter(x=>x.loadingStatus==="بارگیری تکمیل").length;
 const recent=[...scoped].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,4);
 return <section className="panel" style={{marginTop:16,padding:16}}>
  <div className="panel-heading"><div><h3>بارگیری، ارسال و رهگیری محموله‌ها</h3><small>خلاصه عملیات ارسال کارخانه • وضعیت محموله‌ها و پرونده حمل</small></div><button type="button" className="text-btn" onClick={onOpen}>ورود به مدیریت بارگیری و ارسال ←</button></div>
  <div className="monthly-kpis" style={{marginTop:12}}>
   <article><small>کل محموله‌های ثبت‌شده</small><b>{scoped.length.toLocaleString("fa-IR")}</b><span>در کارخانه انتخاب‌شده</span></article>
   <article><small>در انتظار آماده‌سازی</small><b>{preparing.toLocaleString("fa-IR")}</b><span>محموله‌های ایجادشده</span></article>
   <article><small>در حال بارگیری</small><b>{loading.toLocaleString("fa-IR")}</b><span>عملیات جاری</span></article>
   <article><small>بارگیری تکمیل‌شده</small><b>{completed.toLocaleString("fa-IR")}</b><span>نیازمند کنترل اسناد ارسال</span></article>
  </div>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:10,marginTop:12}}>
   {recent.map(lot=><button type="button" key={lot.id} onClick={onOpen} style={{textAlign:"right",padding:12,borderRadius:10,border:"1px solid #29465d",background:"#10283a",color:"#e8f0f7",cursor:"pointer",font:"inherit"}}><b>{lot.product}</b><small style={{display:"block",marginTop:5,color:"#aebdca"}}>{lot.id} • {lot.line} • {lot.silo}</small><span className="demo-tag" style={{display:"inline-block",marginTop:8}}>{lot.loadingStatus}</span><small style={{display:"block",marginTop:6,color:"#aebdca"}}>حواله: {lot.dispatchRef||"تخصیص‌نیافته"} • پلاک: {lot.vehiclePlate||"ثبت‌نشده"}</small></button>)}
   {!recent.length&&<div className="manager-note" style={{margin:0}}>هنوز محموله‌ای در دفتر ارسال ثبت نشده است. برای شروع، وارد مدیریت بارگیری و ارسال شوید و محموله جدید بسازید.</div>}
  </div>
  <div className="manager-note">این خلاصه از دفتر محموله‌های همین مرورگر خوانده می‌شود؛ وضعیت باسکول، خودرو و ارسال هنوز به سامانه واقعی حمل یا باسکول متصل نیست.</div>
 </section>;
}

type FinishedProductRecord={id:string;name:string;stock:number;silo:string;dailyPlan:number;loadedToday:number};
type FinishedLoadingRecord={id:string;product:string;quantity:number;vehicle:string;destination:string;at:string};
const defaultFinishedLoads:FinishedLoadingRecord[]=[
 {id:"LD-DEMO-001",product:"سیمان تیپ ۱",quantity:320,vehicle:"خودروی نمونه ۱",destination:"مقصد نمونه A",at:"امروز • ۰۸:۱۵"},
 {id:"LD-DEMO-002",product:"سیمان تیپ ۲",quantity:180,vehicle:"خودروی نمونه ۲",destination:"مقصد نمونه B",at:"امروز • ۰۹:۲۰"},
 {id:"LD-DEMO-003",product:"سیمان تیپ ۵",quantity:90,vehicle:"خودروی نمونه ۳",destination:"مقصد نمونه C",at:"امروز • ۱۰:۱۰"},
 {id:"LD-DEMO-004",product:"کلینکر",quantity:600,vehicle:"خودروی نمونه ۴",destination:"مقصد نمونه D",at:"امروز • ۱۱:۰۰"}
];
const defaultFinishedProducts:FinishedProductRecord[]=[
 {id:"cement-1",name:"سیمان تیپ ۱",stock:2850,silo:"سیلو ۱ و ۲",dailyPlan:900,loadedToday:320},
 {id:"cement-2",name:"سیمان تیپ ۲",stock:1940,silo:"سیلو ۳",dailyPlan:650,loadedToday:180},
 {id:"cement-5",name:"سیمان تیپ ۵",stock:1220,silo:"سیلو ۴",dailyPlan:420,loadedToday:90},
 {id:"clinker",name:"کلینکر",stock:7600,silo:"انبار کلینکر",dailyPlan:1500,loadedToday:600}
];
function ProductInventoryDashboard({plantId,compact=false,onOpen}:{plantId:string;compact?:boolean;onOpen?:()=>void}){
 const storageKey="cementiq-finished-products-v1-"+plantId;
 const todayKey=new Date().toLocaleDateString("fa-IR");
 const [products,setProducts]=useState<FinishedProductRecord[]>(defaultFinishedProducts);
 const [loads,setLoads]=useState<FinishedLoadingRecord[]>(defaultFinishedLoads);
 const [readyKey,setReadyKey]=useState("");
 const [selectedProduct,setSelectedProduct]=useState(defaultFinishedProducts[0].id);
 const [quantity,setQuantity]=useState("");
 const [vehicle,setVehicle]=useState("");
 const [destination,setDestination]=useState("");
 const [message,setMessage]=useState("");
 useEffect(()=>{
  setReadyKey("");
  try{
   const raw=window.localStorage.getItem(storageKey);
   if(raw){
    const parsed=JSON.parse(raw);
    const sameDay=parsed.dateKey===todayKey;
    const validProducts=Array.isArray(parsed.products)&&parsed.products.every((p:unknown)=>{const item=p as Partial<FinishedProductRecord>;return typeof item.id==="string"&&typeof item.name==="string"&&typeof item.stock==="number"&&Number.isFinite(item.stock)&&item.stock>=0&&typeof item.dailyPlan==="number"&&Number.isFinite(item.dailyPlan)&&item.dailyPlan>=0&&typeof item.loadedToday==="number"&&Number.isFinite(item.loadedToday)&&item.loadedToday>=0;});
    const validLoads=Array.isArray(parsed.loads)&&parsed.loads.every((load:unknown)=>{const item=load as Partial<FinishedLoadingRecord>;return typeof item.id==="string"&&typeof item.product==="string"&&typeof item.quantity==="number"&&Number.isFinite(item.quantity)&&item.quantity>0&&typeof item.vehicle==="string"&&typeof item.destination==="string"&&typeof item.at==="string";});
    if(sameDay&&validProducts&&validLoads){setProducts(parsed.products as FinishedProductRecord[]);setLoads(parsed.loads as FinishedLoadingRecord[]);}
    else{setProducts(defaultFinishedProducts);setLoads(defaultFinishedLoads);}
   }else{setProducts(defaultFinishedProducts);setLoads(defaultFinishedLoads);}
  }catch{setProducts(defaultFinishedProducts);setLoads(defaultFinishedLoads);}
  setReadyKey(storageKey);
 },[storageKey,todayKey]);
 useEffect(()=>{if(readyKey!==storageKey)return;try{window.localStorage.setItem(storageKey,JSON.stringify({products,loads,dateKey:todayKey}));}catch{/* local demo storage unavailable */}},[products,loads,readyKey,storageKey,todayKey]);
 const fmt=(n:number)=>Math.round(n).toLocaleString("fa-IR");
 const totalStock=products.reduce((sum,p)=>sum+p.stock,0);
 const totalPlan=products.reduce((sum,p)=>sum+p.dailyPlan,0);
 const totalLoaded=products.reduce((sum,p)=>sum+p.loadedToday,0);
 const remaining=Math.max(0,totalPlan-totalLoaded);
 const ledgerByProduct=loads.reduce((acc,load)=>{acc[load.product]=(acc[load.product]||0)+load.quantity;return acc;},{} as Record<string,number>);
 const productReconciliation=products.map(product=>{const ledger=ledgerByProduct[product.name]||0;const difference=Number((product.loadedToday-ledger).toFixed(3));return {id:product.id,name:product.name,loaded:product.loadedToday,ledger,difference,overPlan:product.loadedToday>product.dailyPlan};});
 const reconciliationIssues=productReconciliation.filter(item=>Math.abs(item.difference)>0.001||item.overPlan);
 const ledgerTotal=loads.reduce((sum,load)=>sum+load.quantity,0);
 const totalDifference=Number((totalLoaded-ledgerTotal).toFixed(3));
 const addLoading=(event:React.FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  const amount=Number(quantity);
  const item=products.find(p=>p.id===selectedProduct);
  if(!item||!Number.isFinite(amount)||amount<=0){setMessage("مقدار بارگیری باید بیشتر از صفر باشد.");return;}
  if(amount>item.stock){setMessage("مقدار بارگیری از موجودی قابل‌دسترس بیشتر است.");return;}
  const now=new Date();
  const record:FinishedLoadingRecord={id:"LD-"+Date.now().toString().slice(-7),product:item.name,quantity:amount,vehicle:vehicle.trim()||"ثبت نشده",destination:destination.trim()||"ثبت نشده",at:now.toLocaleString("fa-IR")};
  const shipmentKey="cement-intelligence-demo-shipment-lots-v1";
  const shipment:DemoShipmentLot={id:"LOT-"+record.id.replace("LD-",""),plantId,product:item.name,line:"خط تخصیص‌نیافته",silo:item.silo||"سیلو تخصیص‌نیافته",sampleId:"ثبت‌نشده",qualityStatus:"در انتظار تطبیق QC",loadingStatus:"آماده‌سازی",dispatchRef:"تخصیص‌نیافته",createdAt:now.toISOString(),loadingRecordId:record.id,quantity:amount,vehiclePlate:vehicle.trim()||"",destination:destination.trim()||"",events:[{id:"EV-"+Date.now(),stage:"ثبت بارگیری محصول",status:"پرونده ارسال ایجاد شد",at:now.toISOString(),note:"پرونده ارسال خودکار ایجاد شد؛ مقدار "+amount+" تن. تکمیل QC، حواله و باسکول الزامی است."}]};
  try{const raw=window.localStorage.getItem(shipmentKey);const existing=raw?JSON.parse(raw):[];const lots=Array.isArray(existing)?existing as DemoShipmentLot[]:[];if(!lots.some(lot=>lot.loadingRecordId===record.id))window.localStorage.setItem(shipmentKey,JSON.stringify([shipment,...lots]));window.dispatchEvent(new Event("cement-loading-created"));}catch{/* shipment linkage unavailable in this browser session */}
  setProducts(current=>current.map(p=>p.id===item.id?{...p,stock:p.stock-amount,loadedToday:p.loadedToday+amount}:p));
  setLoads(current=>[record,...current].slice(0,40));
  setQuantity("");setVehicle("");setDestination("");setMessage("بارگیری ثبت شد؛ پرونده ارسال "+shipment.id+" نیز ایجاد شد. تکمیل ارسال نیازمند ثبت QC، حواله و باسکول است.");
 };
 const updatePlan=(id:string,value:string)=>{const amount=Math.max(0,Number(value)||0);setProducts(current=>current.map(p=>p.id===id?{...p,dailyPlan:amount}:p));};
 if(compact)return <section className="finished-overview panel">
  <div className="finished-head"><div><span className="finished-kicker">انبار محصول نهایی</span><h3>موجودی محصول و برنامه بارگیری امروز</h3><p>موجودی آماده ارسال، برنامه بارگیری و عملکرد انجام‌شده</p></div><button type="button" className="text-btn" onClick={onOpen}>ورود به مدیریت محصولات <span>←</span></button></div>
  <div className="finished-kpis"><article><small>موجودی کل محصول</small><b>{fmt(totalStock)} <i>تن</i></b><span>در سیلوها و انبار محصول</span></article><article><small>برنامه بارگیری امروز</small><b>{fmt(totalPlan)} <i>تن</i></b><span>برنامه ثبت‌شده روزانه</span></article><article><small>بارگیری انجام‌شده</small><b>{fmt(totalLoaded)} <i>تن</i></b><span>{totalPlan?Math.round(totalLoaded/totalPlan*100).toLocaleString("fa-IR"):"۰"}٪ از برنامه</span></article><article><small>باقی‌مانده برنامه</small><b>{fmt(remaining)} <i>تن</i></b><span>تا پایان برنامه امروز</span></article></div>
  <div className="finished-product-grid compact">{products.map(p=><article className="finished-product-card" key={p.id}><div><b>{p.name}</b><span>{p.silo}</span></div><strong>{fmt(p.stock)} <small>تن موجود</small></strong><div className="finished-progress"><i style={{width:Math.min(100,p.dailyPlan?p.loadedToday/p.dailyPlan*100:0)+"%"}}/></div><footer><span>برنامه: {fmt(p.dailyPlan)} تن</span><span>بارگیری: {fmt(p.loadedToday)} تن</span></footer></article>)}</div>
  <div className="finished-demo-note">داده‌های این بخش نمونه و قابل ویرایش‌اند؛ پس از اتصال، موجودی از باسکول، سیلوها و سامانه انبار و بارگیری دریافت می‌شود.</div>
 </section>;
 return <section className="monthly-section finished-workspace">
  <div className="section-title"><div><h2>مدیریت محصولات و موجودی محصول نهایی</h2><small>موجودی سیلوها، برنامه بارگیری روزانه و ثبت محموله‌های خروجی</small></div><span className="demo-tag">داده نمونه • قابل ویرایش</span></div>
  <div className="finished-kpis"><article><small>موجودی کل محصول</small><b>{fmt(totalStock)} <i>تن</i></b><span>موجودی فعلی قابل‌دسترس</span></article><article><small>برنامه بارگیری امروز</small><b>{fmt(totalPlan)} <i>تن</i></b><span>جمع برنامه همه محصولات</span></article><article><small>بارگیری ثبت‌شده امروز</small><b>{fmt(totalLoaded)} <i>تن</i></b><span>بر اساس ثبت‌های این نسخه</span></article><article><small>باقی‌مانده برنامه</small><b>{fmt(remaining)} <i>تن</i></b><span>{totalLoaded>totalPlan?"برنامه امروز محقق شده و از آن عبور کرده‌اید.":"مقدار باقی‌مانده تا تحقق برنامه"}</span></article></div>
  <section className="panel finished-loading-panel" style={{marginTop:16}}>
   <div className="panel-heading"><div><h3>کنترل تطبیق تولید، موجودی و بارگیری</h3><small>مقایسه مقدار بارگیری تجمیعی محصولات با دفتر ثبت بارگیری روزانه</small></div><span className="demo-tag">{reconciliationIssues.length?"نیازمند بررسی":"تطبیق‌شده"}</span></div>
   <div className="finished-kpis" style={{marginTop:10}}>
    <article><small>بارگیری در شاخص محصولات</small><b>{fmt(totalLoaded)} <i>تن</i></b><span>جمع مقدار بارگیری‌شده</span></article>
    <article><small>جمع دفتر بارگیری</small><b>{fmt(ledgerTotal)} <i>تن</i></b><span>{loads.length.toLocaleString("fa-IR")} رکورد ثبت‌شده</span></article>
    <article><small>مغایرت کل</small><b>{fmt(Math.abs(totalDifference))} <i>تن</i></b><span>{Math.abs(totalDifference)<=0.001?"بدون مغایرت":totalDifference>0?"شاخص بیشتر از دفتر":"دفتر بیشتر از شاخص"}</span></article>
    <article><small>محصولات نیازمند بررسی</small><b>{reconciliationIssues.length.toLocaleString("fa-IR")}</b><span>شامل مغایرت یا عبور از برنامه</span></article>
   </div>
   <div className="finished-load-list" style={{marginTop:12}}>
    <div className="finished-load-row head"><span>محصول</span><span>شاخص بارگیری</span><span>دفتر بارگیری</span><span>اختلاف</span><span>کنترل برنامه</span></div>
    {productReconciliation.map(item=><div className="finished-load-row" key={item.id}><b>{item.name}</b><span>{fmt(item.loaded)} تن</span><span>{fmt(item.ledger)} تن</span><strong>{item.difference===0?"۰":(item.difference>0?"+":"")+fmt(item.difference)+" تن"}</strong><span>{item.overPlan?"بالاتر از برنامه":"در محدوده برنامه"}</span></div>)}
   </div>
   <div className="finished-demo-note">{reconciliationIssues.length? "مغایرت‌ها برای بررسی علامت‌گذاری شده‌اند؛ در این نسخه هیچ داده‌ای به‌صورت خودکار اصلاح نمی‌شود.":"مقادیر شاخص بارگیری و دفتر روزانه با هم تطبیق دارند."} این کنترل صرفاً بر داده‌های نمایشی ذخیره‌شده در همین مرورگر انجام می‌شود.</div>
  </section>
  <div className="finished-section-heading"><div><h3>موجودی به تفکیک نوع محصول</h3><p>برای هر محصول، موجودی، محل ذخیره و برنامه بارگیری امروز مشخص است.</p></div></div>
  <div className="finished-product-grid">{products.map(p=><article className="finished-product-card" key={p.id}><div className="finished-product-top"><span className="finished-product-icon">▦</span><span className="finished-product-silo">{p.silo}</span></div><h3>{p.name}</h3><strong className="finished-stock-number">{fmt(p.stock)} <small>تن موجودی</small></strong><div className="finished-progress"><i style={{width:Math.min(100,p.dailyPlan?p.loadedToday/p.dailyPlan*100:0)+"%"}}/></div><div className="finished-product-stats"><span>برنامه امروز <b>{fmt(p.dailyPlan)} تن</b></span><span>بارگیری‌شده <b>{fmt(p.loadedToday)} تن</b></span><span>مانده برنامه <b>{fmt(Math.max(0,p.dailyPlan-p.loadedToday))} تن</b></span></div><label className="finished-plan-input">برنامه بارگیری امروز (تن)<input type="number" min="0" value={p.dailyPlan} onChange={e=>updatePlan(p.id,e.target.value)}/></label></article>)}</div>
  <section className="panel finished-loading-panel"><div className="panel-heading"><div><h3>ثبت بارگیری محصول</h3><small>با ثبت مقدار بارگیری، موجودی همان محصول به‌صورت خودکار کاهش می‌یابد.</small></div></div><form className="finished-loading-form" onSubmit={addLoading}><label>نوع محصول<select value={selectedProduct} onChange={e=>setSelectedProduct(e.target.value)}>{products.map(p=><option key={p.id} value={p.id}>{p.name} • موجودی {fmt(p.stock)} تن</option>)}</select></label><label>مقدار بارگیری (تن)<input type="number" min="0.001" step="0.001" value={quantity} onChange={e=>setQuantity(e.target.value)} placeholder="مثلاً ۲۵"/></label><label>پلاک / شناسه خودرو<input value={vehicle} onChange={e=>setVehicle(e.target.value)} placeholder="مثلاً ۱۲ ع ۳۴۵ ایران"/></label><label>مقصد / مشتری<input value={destination} onChange={e=>setDestination(e.target.value)} placeholder="مقصد ارسال"/></label><button type="submit">ثبت بارگیری و کسر از موجودی</button></form>{message&&<div className="finished-message">{message}</div>}</section>
  <section className="panel finished-loading-panel"><div className="panel-heading"><div><h3>دفتر بارگیری امروز</h3><small>سوابق ثبت‌شده در نسخه نمایشی</small></div><span className="demo-tag">{loads.length.toLocaleString("fa-IR")} رکورد</span></div>{loads.length?<div className="finished-load-list"><div className="finished-load-row head"><span>شناسه</span><span>محصول</span><span>مقدار بارگیری</span><span>خودرو / پلاک</span><span>مقصد</span><span>زمان ثبت</span></div>{loads.map(load=><div className="finished-load-row" key={load.id}><b>{load.id}</b><span>{load.product}</span><strong>{fmt(load.quantity)} تن</strong><span>{load.vehicle}</span><span>{load.destination}</span><small>{load.at}</small></div>)}</div>:<div className="finished-empty">هنوز بارگیری‌ای ثبت نشده است. از فرم بالا اولین محموله را ثبت کنید.</div>}</section>
  <div className="finished-demo-note">این اطلاعات برای ارائه و شبیه‌سازی هستند و به سیلو، باسکول، سفارش فروش یا سامانه حمل واقعی متصل نیستند. ثبت بارگیری در این نسخه فقط در حافظه مرورگر همین دستگاه ذخیره می‌شود.</div>
 </section>;
}

type SmartAlertItem={id:string;date:string;time:string;equipment:string;severity:string;title:string;detail:string;type:string;action:string};
function SmartAlertsWorkspace({events,onOpenEquipment}:{events:SmartAlertItem[];onOpenEquipment:(name:string)=>void}){
 const [level,setLevel]=useState("همه");const [query,setQuery]=useState("");const [done,setDone]=useState<string[]>([]);
 const filtered=events.filter(e=>(level==="همه"||e.severity===level)&&(!query||[e.date,e.time,e.equipment,e.title,e.detail,e.type].some(v=>v.toLocaleLowerCase("fa-IR").includes(query.toLocaleLowerCase("fa-IR")))));
 const open=events.filter(e=>!done.includes(e.id)).length;
 return <section className="monthly-section"><div className="section-title"><div><h2>مرکز هشدارهای هوشمند</h2><small>اولویت‌بندی رخدادها، ثبت تأیید اولیه و دسترسی مستقیم به پرونده تجهیز</small></div><span className="demo-tag">داده شبیه‌سازی‌شده</span></div>
 <div className="monthly-kpis"><article><small>هشدارهای باز</small><b>{open.toLocaleString("fa-IR")}</b><span>در این نشست</span></article><article><small>تأییدشده</small><b>{done.length.toLocaleString("fa-IR")}</b><span>تأیید اولیه محلی</span></article><article><small>بحرانی و بالا</small><b>{events.filter(e=>(e.severity==="بحرانی"||e.severity==="بالا")&&!done.includes(e.id)).length.toLocaleString("fa-IR")}</b><span>نیازمند اولویت</span></article><article><small>کل رخدادها</small><b>{events.length.toLocaleString("fa-IR")}</b><span>در بازه نمایشی</span></article></div>
 <section className="panel" style={{padding:14}}><div className="event-tools"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجوی تجهیز، عنوان یا شرح هشدار..."/><select value={level} onChange={e=>setLevel(e.target.value)} style={{padding:9,borderRadius:8,background:"#102235",color:"#e8f0f7",border:"1px solid #38516a"}}>{["همه","بحرانی","بالا","متوسط","اطلاع"].map(x=><option key={x}>{x}</option>)}</select></div>
 <div className="event-card-list">{filtered.map(e=><article className={"event-card "+(e.severity==="بحرانی"?"critical":e.severity==="بالا"?"high":e.severity==="متوسط"?"medium":"info")} key={e.id}><div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap",padding:12}}><div><b>{e.title}</b><div style={{fontSize:12,color:"#aebdca",marginTop:5}}>{e.date} • {e.time} • {e.equipment} • {e.type}</div></div><span className={"event-severity "+(e.severity==="بحرانی"?"critical":e.severity==="بالا"?"high":e.severity==="متوسط"?"medium":"info")}>{e.severity}</span></div><div style={{padding:"0 12px 12px",color:"#c8d6e3",fontSize:13}}>{e.detail}<div style={{marginTop:8}}><b>اقدام پیشنهادی:</b> {e.action}</div><div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}><button type="button" className="secondary-button" onClick={()=>setDone(prev=>prev.includes(e.id)?prev.filter(id=>id!==e.id):[...prev,e.id])}>{done.includes(e.id)?"بازگشایی پیگیری":"تأیید و بستن پیگیری"}</button><button type="button" className="secondary-button" onClick={()=>onOpenEquipment(e.equipment)}>مشاهده تجهیز</button><small style={{alignSelf:"center",color:"#8fa6b8"}}>{done.includes(e.id)?"تأییدشده در این نشست":"باز • نمونه"}</small></div></div></article>)}{!filtered.length&&<div className="event-empty">هشداری با این فیلتر پیدا نشد.</div>}</div></section>
 <div className="manager-note">تأیید هشدار در این صفحه فقط برای نشست جاری است و جایگزین گردش‌کار رسمی نیست. اتصال واقعی باید از آستانه‌های تأییدشده، Historian و سامانه اعلان سازمانی تغذیه شود.</div></section>;
}
function ProductionForecastWorkspace({data}:{data:typeof monthlyPlantData}) {
  const history=data.slice(-14);
  const values=history.map(d=>d.productionTons);
  const mean=values.reduce((sum,v)=>sum+v,0)/Math.max(values.length,1);
  const xMean=(values.length-1)/2;
  const denominator=values.reduce((sum,_v,i)=>sum+(i-xMean)**2,0)||1;
  const slope=values.reduce((sum,v,i)=>sum+(i-xMean)*(v-mean),0)/denominator;
  const intercept=mean-slope*xMean;
  const residuals=values.map((v,i)=>v-(intercept+slope*i));
  const spread=Math.sqrt(residuals.reduce((sum,v)=>sum+v*v,0)/Math.max(1,residuals.length-2));
  const forecast=Array.from({length:7},(_,i)=>{const predicted=Math.max(0,Math.round(intercept+slope*(values.length+i)));const uncertainty=Math.round(spread*(1+0.12*i));const target=Math.round(history.reduce((sum,d)=>sum+d.targetTons,0)/Math.max(1,history.length));return {day:i+1,value:predicted,low:Math.max(0,predicted-uncertainty),high:predicted+uncertainty,target};});
  const averageForecast=forecast.reduce((sum,p)=>sum+p.value,0)/forecast.length;
  const totalForecast=forecast.reduce((sum,p)=>sum+p.value,0);
  const totalTarget=forecast.reduce((sum,p)=>sum+p.target,0);
  const max=Math.max(1,...forecast.map(p=>Math.max(p.high,p.target)));
  const fmt=(n:number)=>Math.round(n).toLocaleString("fa-IR");
  return <section className="monthly-section">
    <div className="section-title"><div><h2>پیش‌بینی روند تولید</h2><small>برآورد هفت روز آینده بر اساس روند خطی ۱۴ روز اخیر و دامنه عدم‌قطعیت تاریخی</small></div><span className="demo-tag">مدل آماری پایه • داده نمونه</span></div>
    <div className="monthly-kpis"><article><small>میانگین تولید پیش‌بینی‌شده</small><b>{fmt(averageForecast)} تن/روز</b><span>برای ۷ روز آینده</span></article><article><small>تولید تجمعی پیش‌بینی‌شده</small><b>{fmt(totalForecast)} تن</b><span>برآورد هفت‌روزه</span></article><article><small>برنامه تجمعی</small><b>{fmt(totalTarget)} تن</b><span>بر اساس میانگین هدف روزانه</span></article><article><small>انحراف پیش‌بینی از برنامه</small><b className={totalForecast>=totalTarget?"resolved":"pending"}>{totalForecast-totalTarget>=0?"+":""}{fmt(totalForecast-totalTarget)} تن</b><span>برآورد، نه تعهد تولید</span></article></div>
    <section className="panel" style={{padding:16}}><div className="panel-heading"><div><h3>افق پیش‌بینی ۷ روزه</h3><small>میله اصلی: پیش‌بینی • خط زرد: برنامه • بازه کمینه تا بیشینه: عدم‌قطعیت</small></div></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:10,alignItems:"end",minHeight:240,paddingTop:20}}>
        {forecast.map(p=><div key={p.day} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:7,minWidth:0}}><b style={{fontSize:11,color:"#eaf2f8"}}>{fmt(p.value)}</b><div style={{height:150,width:"100%",maxWidth:54,display:"flex",alignItems:"end",position:"relative",background:"rgba(255,255,255,.035)",borderRadius:"7px 7px 0 0",overflow:"hidden"}}><i style={{position:"absolute",bottom:(p.target/max*100)+"%",left:0,right:0,height:2,background:"#efc46e",zIndex:2}}/><i style={{position:"absolute",bottom:(p.low/max*100)+"%",height:Math.max(2,(p.high-p.low)/max*150)+"px",left:"28%",width:"44%",background:"rgba(105,174,214,.35)",border:"1px solid rgba(135,194,228,.55)"}}/><i style={{height:(p.value/max*100)+"%",width:"100%",background:"linear-gradient(180deg,#38b9ad,#267b88)",borderRadius:"5px 5px 0 0"}}/></div><small style={{fontSize:10,color:"#b9c9d6"}}>روز {p.day.toLocaleString("fa-IR")}</small><small style={{fontSize:9,color:"#8fa6b8",textAlign:"center"}}>{fmt(p.low)}–{fmt(p.high)}</small></div>)}
      </div><div style={{display:"flex",gap:16,flexWrap:"wrap",fontSize:11,color:"#b9c9d6",marginTop:12}}><span>■ پیش‌بینی</span><span>━ برنامه</span><span>▧ دامنه عدم‌قطعیت</span></div>
    </section>
    <section className="panel" style={{padding:16,marginTop:14}}><div className="panel-heading"><div><h3>جزئیات محاسبه</h3><small>قابل بازبینی و بدون ادعای هوش مصنوعی آموزش‌دیده</small></div></div><div className="downtime-table"><div className="downtime-row downtime-head"><span>افق</span><span>پیش‌بینی</span><span>حد پایین</span><span>حد بالا</span><span>برنامه</span></div>{forecast.map(p=><div className="downtime-row" key={p.day}><b>روز {p.day.toLocaleString("fa-IR")}</b><span>{fmt(p.value)} تن</span><span>{fmt(p.low)}</span><span>{fmt(p.high)}</span><span>{fmt(p.target)} تن</span></div>)}</div></section>
    <div className="manager-note">روش محاسبه: رگرسیون خطی روی ۱۴ روز اخیر و دامنه عدم‌قطعیت بر پایه خطای باقی‌مانده‌های همان بازه. با تغییر داده‌های تاریخچه، خروجی تغییر می‌کند؛ این مدل هنوز فصل‌پذیری، سفارش‌ها، محدودیت خوراک، تعمیرات برنامه‌ای یا تغییر ترکیب محصول را لحاظ نمی‌کند و برای برنامه‌ریزی قطعی کافی نیست. پس از اتصال Historian و ERP باید با داده تاریخی طولانی‌تر اعتبارسنجی شود.</div>
  </section>;
}
function EnergyCostEstimator({totalElectricity}:{totalElectricity:number}){const [tariff,setTariff]=useState("0");const cost=totalElectricity*Math.max(0,Number(tariff)||0);return <section className="panel" style={{padding:14,marginBottom:14}}><label style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",fontSize:12,color:"#cbd8e2"}}><b>تعرفه هر کیلووات‌ساعت (تومان)</b><input type="number" min="0" value={tariff} onChange={e=>setTariff(e.target.value)} style={{...inputStyle,width:220}} placeholder="تعرفه مصوب را وارد کنید"/><small>هزینه با تعرفه واردشده محاسبه می‌شود؛ پیش‌فرض صفر و بدون فرض تعرفه است.</small></label><div style={{marginTop:8,color:"#f3d28a",fontWeight:700}}>هزینه برآوردی برق: {cost.toLocaleString("fa-IR")} تومان</div></section>;}

function FinancialEfficiencyCenter({data}:{data:Array<{day:number;dateLabel:string;productionTons:number;targetTons:number;electricityKwh:number;electricityKwhPerTon:number;downtimeMinutes:number}>}) {
  const [tariff,setTariff]=useState("0");
  const [otherCost,setOtherCost]=useState("0");
  const [downtimeHourCost,setDowntimeHourCost]=useState("0");
  const [budgetPerTon,setBudgetPerTon]=useState("0");
  const production=data.reduce((sum,d)=>sum+d.productionTons,0);
  const electricity=data.reduce((sum,d)=>sum+(d.electricityKwh||d.productionTons*d.electricityKwhPerTon),0);
  const downtimeMinutes=data.reduce((sum,d)=>sum+d.downtimeMinutes,0);
  const rate=Math.max(0,Number(tariff)||0);
  const other=Math.max(0,Number(otherCost)||0);
  const stopRate=Math.max(0,Number(downtimeHourCost)||0);
  const budget=Math.max(0,Number(budgetPerTon)||0);
  const energyPerTon=production?electricity/production:0;
  const energyCostPerTon=energyPerTon*rate;
  const downtimeCost=downtimeMinutes/60*stopRate;
  const downtimeCostPerTon=production?downtimeCost/production:0;
  const totalPerTon=energyCostPerTon+other+downtimeCostPerTon;
  const totalCost=production*totalPerTon;
  const budgetGap=budget>0?totalPerTon-budget:null;
  const fmt=(n:number)=>Math.round(n).toLocaleString("fa-IR");
  const fields=[
    {label:"انرژی",value:energyCostPerTon,note:"مصرف ویژه × تعرفه برق"},
    {label:"سایر هزینه‌های عملیاتی",value:other,note:"عدد ورودی کاربر به ازای هر تن"},
    {label:"سهم هزینه توقف",value:downtimeCostPerTon,note:"هزینه توقف دوره ÷ تولید دوره"}
  ];
  const maxCost=Math.max(1,...fields.map(x=>x.value));
  return <section className="monthly-section">
    <div className="section-title"><div><h2>مرکز هزینه و بهره‌وری مالی</h2><small>برآورد هزینه متغیر هر تن، اثر توقف و انحراف از بودجه</small></div><span className="demo-tag">محاسبات نمایشی؛ ورودی‌ها قابل تنظیم</span></div>
    <div className="monthly-kpis">
      <article><small>هزینه برآوردی هر تن</small><b>{fmt(totalPerTon)} تومان</b><span>بر اساس ورودی‌های همین صفحه</span></article>
      <article><small>هزینه کل دوره</small><b>{fmt(totalCost)} تومان</b><span>هزینه واحد × تولید ثبت‌شده</span></article>
      <article><small>هزینه انرژی هر تن</small><b>{fmt(energyCostPerTon)} تومان</b><span>{energyPerTon.toFixed(1)} kWh/t × تعرفه</span></article>
      <article><small>هزینه توقف دوره</small><b>{fmt(downtimeCost)} تومان</b><span>{(downtimeMinutes/60).toFixed(1)} ساعت توقف × نرخ واردشده</span></article>
    </div>
    <section className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>پارامترهای مالی و بودجه</h3><small>مقادیر را از واحد مالی و تولید دریافت و وارد کنید؛ مقدار صفر یعنی هنوز داده ثبت نشده است.</small></div></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:12,marginTop:12}}>
        <label>تعرفه برق (تومان / kWh)<input type="number" min="0" value={tariff} onChange={e=>setTariff(e.target.value)} style={inputStyle}/></label>
        <label>سایر هزینه عملیاتی (تومان / تن)<input type="number" min="0" value={otherCost} onChange={e=>setOtherCost(e.target.value)} style={inputStyle}/></label>
        <label>هزینه هر ساعت توقف (تومان)<input type="number" min="0" value={downtimeHourCost} onChange={e=>setDowntimeHourCost(e.target.value)} style={inputStyle}/></label>
        <label>بودجه هدف هزینه هر تن (تومان)<input type="number" min="0" value={budgetPerTon} onChange={e=>setBudgetPerTon(e.target.value)} style={inputStyle}/></label>
      </div>
    </section>
    <div className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>ترکیب هزینه متغیر هر تن</h3><small>سهم هر جزء از مجموع هزینه‌های واردشده</small></div></div>
      <div style={{display:"grid",gap:15,marginTop:16}}>
        {fields.map(item=><div key={item.label}>
          <div style={{display:"flex",justifyContent:"space-between",gap:12,marginBottom:6}}><b>{item.label}</b><strong>{fmt(item.value)} تومان/تن</strong></div>
          <div style={{height:10,borderRadius:20,background:"rgba(130,160,185,.16)",overflow:"hidden"}}><i style={{display:"block",height:"100%",width:`${Math.min(100,item.value/maxCost*100)}%`,background:"#48a6d9",borderRadius:20}}/></div>
          <small style={{color:"var(--muted,#91a4b7)"}}>{item.note}</small>
        </div>)}
      </div>
    </div>
    <div className="monthly-kpis">
      <article><small>انحراف از بودجه هر تن</small><b>{budgetGap===null?"بودجه وارد نشده":`${budgetGap>=0?"+":""}${fmt(budgetGap)} تومان`}</b><span>{budgetGap===null?"برای مقایسه، بودجه را وارد کنید":budgetGap>0?"بالاتر از بودجه هدف":budgetGap<0?"پایین‌تر از بودجه هدف":"مطابق بودجه هدف"}</span></article>
      <article><small>تولید دوره</small><b>{fmt(production)} تن</b><span>مبنای محاسبه هزینه واحد</span></article>
      <article><small>زمان توقف ثبت‌شده</small><b>{(downtimeMinutes/60).toFixed(1)} ساعت</b><span>جمع توقفات داده نمایشی</span></article>
      <article><small>وضعیت کفایت داده مالی</small><b>{rate>0&&other>0&&stopRate>0&&budget>0?"قابل مقایسه":"ناقص"}</b><span>برای گزارش معتبر، همه ورودی‌ها باید تأیید شوند</span></article>
    </div>
    <div className="manager-note"><b>ملاحظه مدیریتی:</b> این برآورد، مدل ساده هزینه متغیر است و جایگزین بهای تمام‌شده حسابداری نیست. استهلاک، حقوق، مواد، سوخت، کلینکر، سربار، موجودی اول و پایان دوره و هزینه‌های مالی تا زمان دریافت اطلاعات واقعی در آن لحاظ نشده‌اند. از این اعداد برای تصمیم مالی واقعی استفاده نکنید.</div>
  </section>;
}


function ProductionEfficiencyCenter({data}:{data:Array<{day:number;dateLabel:string;productionTons:number;targetTons:number;clinkerTons:number;electricityKwh:number;electricityKwhPerTon:number;downtimeMinutes:number;availabilityPct:number;qualityPassPct:number}>}) {
  const total=data.reduce((sum,d)=>sum+d.productionTons,0);
  const target=data.reduce((sum,d)=>sum+d.targetTons,0);
  const clinker=data.reduce((sum,d)=>sum+d.clinkerTons,0);
  const electricity=data.reduce((sum,d)=>sum+(d.electricityKwh||d.productionTons*d.electricityKwhPerTon),0);
  const downtime=data.reduce((sum,d)=>sum+d.downtimeMinutes,0);
  const achievement=target?total/target*100:0;
  const clinkerFactor=total?clinker/total*100:0;
  const intensity=total?electricity/total:0;
  const avgAvailability=data.length?data.reduce((sum,d)=>sum+d.availabilityPct,0)/data.length:0;
  const avgQuality=data.length?data.reduce((sum,d)=>sum+d.qualityPassPct,0)/data.length:0;
  const underPlan=data.filter(d=>d.targetTons>0&&d.productionTons<d.targetTons*0.95);
  const lowDays=underPlan.map(d=>({...d,gap:d.targetTons-d.productionTons,reason:d.downtimeMinutes>180?"افت تولید همراه با توقف قابل‌توجه؛ بررسی محدودیت تجهیز و برنامه تعمیرات":"افت تولید بدون توقف متناظر بالا؛ بررسی خوراک، کیفیت مواد و محدودیت فرایند"})).sort((a,b)=>b.gap-a.gap);
  const fmt=(n:number)=>Math.round(n).toLocaleString("fa-IR");
  return <section className="panel" style={{padding:16,marginTop:16}}>
    <div className="panel-heading"><div><h3>مرکز بهره‌وری و راندمان تولید</h3><small>تحلیل تحقق برنامه، بازده کلینکر، شدت انرژی، آمادگی و کیفیت</small></div><span className="demo-tag">داده شبیه‌سازی‌شده</span></div>
    <div className="monthly-kpis" style={{marginTop:12}}>
      <article><small>تحقق برنامه تولید</small><b>{achievement.toFixed(1).replace(".", "٫")}٪</b><span>{fmt(total)} تن از {fmt(target)} تن برنامه</span></article>
      <article><small>نسبت کلینکر به سیمان</small><b>{clinkerFactor.toFixed(1).replace(".", "٫")}٪</b><span>{fmt(clinker)} تن کلینکر / تولید سیمان</span></article>
      <article><small>مصرف ویژه تجمیعی</small><b>{intensity.toFixed(1).replace(".", "٫")} kWh/t</b><span>برق تجمیعی ÷ تولید تجمیعی</span></article>
      <article><small>میانگین آمادگی / کیفیت</small><b>{avgAvailability.toFixed(1).replace(".", "٫")}٪ / {avgQuality.toFixed(1).replace(".", "٫")}٪</b><span>میانگین روزانه در بازه</span></article>
    </div>
    <div className="panel" style={{padding:14,marginTop:12}}>
      <div className="panel-heading"><div><h3>گلوگاه‌های احتمالی تولید</h3><small>روزهای با تحقق کمتر از ۹۵٪؛ علت‌ها فرضیه بررسی هستند نه نتیجه قطعی</small></div><b>{underPlan.length.toLocaleString("fa-IR")} روز</b></div>
      {lowDays.length?<div className="downtime-table" style={{marginTop:10}}>
        <div className="downtime-row downtime-head"><span>روز</span><span>تولید / برنامه</span><span>کسری</span><span>توقف</span><span>مسیر بررسی پیشنهادی</span></div>
        {lowDays.slice(0,8).map(d=><div className="downtime-row" key={d.day}><b>{d.dateLabel}</b><span>{fmt(d.productionTons)} / {fmt(d.targetTons)} تن</span><span>{fmt(d.gap)} تن</span><span>{fmt(d.downtimeMinutes)} دقیقه</span><span>{d.reason}</span></div>)}
      </div>:<div className="manager-note">در این بازه، روزی با تحقق کمتر از ۹۵٪ برنامه در داده‌های نمونه شناسایی نشد.</div>}
    </div>
    <div className="manager-note">زمان توقف تجمیعی: {(downtime/60).toFixed(1).replace(".", "٫")} ساعت. نسبت کلینکر به سیمان در این صفحه صرفاً نسبت تولیدهای ثبت‌شده است و با توجه به تغییر موجودی کلینکر، ضایعات و انتقال بین دوره‌ها معادل دقیق ضریب مصرف مواد نیست.</div>
  </section>;
}

function ExecutiveManagementPanel({data}:{data:Array<{day:number;dateLabel:string;productionTons:number;targetTons:number;clinkerTons:number;electricityKwh:number;electricityKwhPerTon:number;downtimeMinutes:number;availabilityPct:number;qualityPassPct:number}>}) {
  const production=data.reduce((sum,d)=>sum+d.productionTons,0);
  const target=data.reduce((sum,d)=>sum+d.targetTons,0);
  const electricity=data.reduce((sum,d)=>sum+(d.electricityKwh||d.productionTons*d.electricityKwhPerTon),0);
  const downtime=data.reduce((sum,d)=>sum+d.downtimeMinutes,0);
  const intensity=production?electricity/production:0;
  const availability=data.length?data.reduce((sum,d)=>sum+d.availabilityPct,0)/data.length:0;
  const quality=data.length?data.reduce((sum,d)=>sum+d.qualityPassPct,0)/data.length:0;
  const achievement=target?production/target*100:0;
  const alerts=[
    {label:"تحقق برنامه تولید",value:achievement,unit:"٪",bad:achievement<95,detail:"آستانه پایش نمونه: ۹۵٪"},
    {label:"مصرف ویژه برق",value:intensity,unit:" kWh/t",bad:intensity>95,detail:"خط مبنای نمونه: ۹۵ kWh/t"},
    {label:"آمادگی تجهیزات",value:availability,unit:"٪",bad:availability<90,detail:"آستانه پایش نمونه: ۹۰٪"},
    {label:"انطباق کیفیت",value:quality,unit:"٪",bad:quality<95,detail:"آستانه پایش نمونه: ۹۵٪"}
  ];
  const fmt=(n:number)=>Math.round(n).toLocaleString("fa-IR");
  const priority=alerts.filter(x=>x.bad).length;
  return <section className="panel" style={{padding:16,marginBottom:16}}>
    <div className="panel-heading"><div><h3>داشبورد یکپارچه مدیرعامل</h3><small>نمای خلاصه تولید، انرژی، نگهداری و کیفیت در بازه انتخاب‌شده</small></div><span className="demo-tag">خلاصه مدیریتی • داده نمونه</span></div>
    <div className="monthly-kpis" style={{marginTop:12}}>
      <article><small>تولید در بازه</small><b>{fmt(production)} تن</b><span>تحقق برنامه: {achievement.toFixed(1).replace(".", "٫")}٪</span></article>
      <article><small>مصرف برق دوره</small><b>{fmt(electricity)} kWh</b><span>شدت: {intensity.toFixed(1).replace(".", "٫")} kWh/t</span></article>
      <article><small>زمان توقف</small><b>{(downtime/60).toFixed(1).replace(".", "٫")} ساعت</b><span>تجمیع توقف روزانه نمونه</span></article>
      <article><small>شاخص‌های نیازمند توجه</small><b>{priority.toLocaleString("fa-IR")} از ۴</b><span>بر اساس آستانه‌های نمونه</span></article>
    </div>
    <div className="module-cards" style={{marginTop:12}}>
      {alerts.map(item=><article key={item.label}><small>{item.label}</small><b>{item.value.toFixed(1).replace(".", "٫")}{item.unit}</b><span>{item.bad?"نیازمند بررسی":"در محدوده آستانه نمونه"}</span><span>{item.detail}</span></article>)}
    </div>
    <div className="manager-note">این نمای مدیریتی فقط از شاخص‌های موجود در مجموعه داده نمونه استفاده می‌کند. هزینه مالی، موجودی، کیفیت تفصیلی و وضعیت بارگیری در کارت‌های تخصصی خود باقی می‌مانند تا بدون منبع داده معتبر، عدد تجمیعی ساختگی تولید نشود.</div>
  </section>;
}

function PresentationReadinessCenter({data}:{data:Array<{day:number;dateLabel:string;productionTons:number;targetTons:number;clinkerTons:number;electricityKwh:number;electricityKwhPerTon:number;downtimeMinutes:number;availabilityPct:number;qualityPassPct:number}>}) {
  const checks=[
    {label:"وجود داده روزانه",ok:data.length>0,detail:`${data.length} رکورد در بازه انتخاب‌شده`},
    {label:"تولید و هدف معتبر",ok:data.every(d=>Number.isFinite(d.productionTons)&&d.productionTons>=0&&Number.isFinite(d.targetTons)&&d.targetTons>0),detail:"مقادیر تولید غیرمنفی و هدف بزرگ‌تر از صفر"},
    {label:"مصرف انرژی معتبر",ok:data.every(d=>Number.isFinite(d.electricityKwhPerTon)&&d.electricityKwhPerTon>=0&&Number.isFinite(d.electricityKwh)&&d.electricityKwh>=0),detail:"مصرف برق و مصرف ویژه عددی و غیرمنفی"},
    {label:"شاخص‌های کیفیت و آمادگی در بازه",ok:data.every(d=>d.qualityPassPct>=0&&d.qualityPassPct<=100&&d.availabilityPct>=0&&d.availabilityPct<=100),detail:"درصدها بین صفر و صد"},
    {label:"توقفات غیرمنفی",ok:data.every(d=>Number.isFinite(d.downtimeMinutes)&&d.downtimeMinutes>=0),detail:"مدت توقف عددی و غیرمنفی"},
    {label:"شفافیت وضعیت اتصال",ok:true,detail:"نسخه نمایشی است؛ اتصال PLC/SCADA و پایگاه داده فعال نیست"}
  ];
  const passed=checks.filter(c=>c.ok).length;
  return <section className="panel" style={{padding:16,marginTop:16}}>
    <div className="panel-heading"><div><h3>کنترل کیفیت نسخه و آمادگی پرزنت</h3><small>چک‌لیست خودکار داده‌های بازه انتخاب‌شده و محدودیت‌های نسخه</small></div><span className="demo-tag">{passed}/{checks.length} کنترل</span></div>
    <div className="module-cards" style={{marginTop:12}}>
      {checks.map(item=><article key={item.label}><small>{item.ok?"✓ کنترل‌شده":"! نیازمند اصلاح"}</small><b>{item.label}</b><span>{item.detail}</span></article>)}
    </div>
    <div className="manager-note">این چک‌لیست کنترل‌های پایه سمت رابط کاربری است و جایگزین تست امنیت، تست بار، تأیید کاربران کارخانه، صحت‌سنجی با داده واقعی یا آزمون اتصال نیست. پیش از ارائه، بازه زمانی و همه ورودی‌های مالی را با برچسب «داده نمایشی» مشخص کنید.</div>
  </section>;
}



function ModuleWorkspace({ active, startDay, endDay, selectedPlantId, selectedRole, sessionPermissions, onRoleChange, selectedDay, onBack, onOpenDay, onOpenEquipment, events }: { active: string; startDay:number; endDay:number; selectedPlantId:string; selectedRole:AccessRole; sessionPermissions:Permission[]; onRoleChange:(role:AccessRole)=>void; selectedDay:number|null; onBack:()=>void; onOpenDay:(day:number)=>void; onOpenEquipment:(name:string)=>void; events:Array<{id:string;date:string;time:string;equipment:string;severity:string;title:string;detail:string;type:string;action:string}> }) {
  if(!canAccessSection(selectedRole,active,sessionPermissions)) return <section className="monthly-section"><div className="section-title"><div><h2>دسترسی به این بخش مجاز نیست</h2><small>این نقش مجوز مشاهده این صفحه را ندارد. از منوی مجاز خود استفاده کنید.</small></div><span className="demo-tag">کنترل دسترسی نمایشی</span></div></section>;
  const selectedPlantData = monthlyPlantData.filter(d=>d.day>=startDay && d.day<=endDay);
  const totalProduction = selectedPlantData.reduce((s, d) => s + d.productionTons, 0);
  const totalElectricity = selectedPlantData.reduce((s, d) => s + d.electricityKwh, 0);
  const totalDowntime = selectedPlantData.reduce((s, d) => s + d.downtimeMinutes, 0);
  const avgEnergy = selectedPlantData.reduce((s, d) => s + d.electricityKwhPerTon, 0) / selectedPlantData.length;
  const Card = ({ label, value, note }: {label:string; value:string; note:string}) => <article><small>{label}</small><b>{value}</b><span>{note}</span></article>;
  const aiInsights = analyzePlantSnapshot(selectedPlantData, equipmentStates, simulatedAlarms);
  if (active === "جزئیات روزانه") {
    const dayRecord = selectedDay===null ? undefined : monthlyPlantData.find(item=>item.day===selectedDay);
    if (!dayRecord) return <section className="monthly-section"><div className="panel"><h3>اطلاعات روز انتخاب‌شده در دسترس نیست</h3><button className="text-btn" onClick={onBack}>بازگشت</button></div></section>;
    const dayStops=monthlyDowntimeEvents.filter(event=>event.dateLabel===dayRecord.dateLabel);
    const stopMinutes=dayStops.reduce((sum,event)=>sum+event.durationMinutes,0);
    return <section className="monthly-section">
      <div className="section-title"><div><h2>پرونده روزانه تولید • {dayRecord.dateLabel}</h2><small>جزئیات شاخص‌های تولید، انرژی، کیفیت، آمادگی و توقفات همان روز</small></div><button className="text-btn" onClick={onBack}>بازگشت به نمودار</button></div>
      <div className="monthly-kpis">
        <Card label="تولید واقعی" value={dayRecord.productionTons.toLocaleString("fa-IR")+" تن"} note={"هدف: "+dayRecord.targetTons.toLocaleString("fa-IR")+" تن"}/>
        <Card label="تحقق برنامه" value={(dayRecord.productionTons/dayRecord.targetTons*100).toFixed(1).replace(".", "٫")+"٪"} note="نسبت تولید واقعی به هدف"/>
        <Card label="تولید کلینکر" value={dayRecord.clinkerTons.toLocaleString("fa-IR")+" تن"} note="ثبت روزانه نمونه"/>
        <Card label="مصرف ویژه برق" value={dayRecord.electricityKwhPerTon.toLocaleString("fa-IR")+" kWh/t"} note={"برق کل: "+dayRecord.electricityKwh.toLocaleString("fa-IR")+" kWh"}/>
      </div>
      <div className="monthly-kpis">
        <Card label="آمادگی تجهیزات" value={dayRecord.availabilityPct.toLocaleString("fa-IR")+"٪"} note="شاخص روزانه"/>
        <Card label="کیفیت محصول" value={dayRecord.qualityPassPct.toLocaleString("fa-IR")+"٪"} note="نرخ انطباق نمونه"/>
        <Card label="توقف ثبت‌شده" value={stopMinutes.toLocaleString("fa-IR")+" دقیقه"} note={dayStops.length.toLocaleString("fa-IR")+" رویداد ثبت‌شده در دفتر توقفات"}/>
        <Card label="انحراف تولید از هدف" value={(dayRecord.productionTons-dayRecord.targetTons).toLocaleString("fa-IR")+" تن"} note="مقدار مثبت یعنی بالاتر از برنامه"/>
      </div>
      
      
      <div className="manager-note">این پرونده از داده‌های شبیه‌سازی‌شده همین نسخه ساخته شده است و جایگزین گزارش شیفت، لاگ PLC یا تأیید رسمی آزمایشگاه نیست.</div>
    </section>;
  }
  if (active === "پیش‌بینی تولید") return <ProductionForecastWorkspace data={selectedPlantData}/>;
  if (active === "مرکز هشدارهای هوشمند") return <SmartAlertsWorkspace events={events} onOpenEquipment={onOpenEquipment}/>;
  if (active === "مواد اولیه و موجودی انبار") return <RawMaterialsWorkspace plantId={selectedPlantId} />;
  if (active === "محصولات و موجودی محصول") return <ProductInventoryDashboard plantId={selectedPlantId} />;
  if (active === "وضعیت کارخانه") return <section className="monthly-section">
    <div className="section-title"><div><h2>وضعیت کارخانه</h2><small>خلاصه وضعیت عملیاتی واحدهای اصلی خط تولید</small></div><span className="demo-tag">داده شبیه‌سازی‌شده</span></div>
    <div className="monthly-kpis">
      <Card label="واحدهای پایش‌شده" value={equipmentStates.length.toLocaleString("fa-IR")} note="تجهیزات اصلی خط" />
      <Card label="در حال کار" value={equipmentStates.filter(e=>e.state==="running").length.toLocaleString("fa-IR")} note="وضعیت نمونه" />
      <Card label="متوقف" value={equipmentStates.filter(e=>e.state==="stopped").length.toLocaleString("fa-IR")} note="نیازمند پیگیری" />
      <Card label="تعمیرات" value={equipmentStates.filter(e=>e.state==="maintenance").length.toLocaleString("fa-IR")} note="در حال تعمیر" />
    </div>
    <section className="panel"><div className="panel-heading"><div><h3>وضعیت واحدهای تولیدی</h3><small>برای مشاهده علت توقف و جزئیات هر واحد، کارت آن را انتخاب کنید.</small></div></div>
      <div className="equipment-card-grid">{equipmentStates.map(e=><button type="button" className={"equipment-module-card "+e.state} key={e.name} onClick={()=>onOpenEquipment(e.name)}><div className="equipment-module-card-top"><span className="equipment-module-icon">◈</span><span className={"equipment-module-state "+e.state}><i/>{e.label}</span></div><b>{e.name}</b><p>{e.detail}</p><div className="equipment-module-card-foot"><span>وضعیت عملیاتی</span><strong>مشاهده جزئیات <ArrowDownLeft size={14}/></strong></div></button>)}</div>
    </section>
    <div className="manager-note">این صفحه در نسخه فعلی از داده‌های نمونه استفاده می‌کند و هنوز به سامانه کنترل و داده‌های واقعی کارخانه متصل نیست.</div>
  </section>;
  if (active === "تولید") return <section className="monthly-section">
    <div className="section-title"><div><h2>عملکرد تولید</h2><small>روند روزانه تولید سیمان و کلینکر در ۳۰ روز نمونه</small></div><span className="demo-tag">داده شبیه‌سازی‌شده</span></div>
    <div className="monthly-kpis"><Card label="تولید تجمعی ماه" value={totalProduction.toLocaleString("fa-IR")+" تن"} note="جمع ۳۰ روز" /><Card label="میانگین تولید روزانه" value={Math.round(totalProduction/30).toLocaleString("fa-IR")+" تن"} note="در روز" /><Card label="تولید کلینکر" value={selectedPlantData.reduce((s,d)=>s+d.clinkerTons,0).toLocaleString("fa-IR")+" تن"} note="مجموع ماه" /><Card label="تحقق میانگین هدف" value={(selectedPlantData.reduce((s,d)=>s+d.productionTons/d.targetTons,0)/30*100).toFixed(1).replace(".", "٫")+"٪"} note="نسبت تولید واقعی به برنامه" /></div>
    <section className="panel month-chart-panel"><div className="panel-heading"><div><h3>نمودار تولید روزانه</h3><small>تن در روز؛ روزهای کم‌تولید با رنگ متفاوت مشخص شده‌اند</small></div></div><InteractiveBarChart compact title="تولید روزانه" onPointOpen={point=>{if(point.day!==undefined)onOpenDay(point.day);}} points={selectedPlantData.map(d=>({day:d.day,label:d.dateLabel,value:d.productionTons,unit:"تن",target:d.targetTons,detail:`کلینکر: ${d.clinkerTons.toLocaleString("fa-IR")} تن • مصرف ویژه برق: ${d.electricityKwhPerTon} kWh/t • توقف: ${d.downtimeMinutes} دقیقه • آمادگی: ${d.availabilityPct}٪.`}))}/></section>
    <section className="panel"><div className="panel-heading"><div><h3>دفتر تولید روزانه</h3><small>مقایسه تولید واقعی و برنامه</small></div></div><div className="downtime-table"><div className="downtime-row downtime-head"><span>روز</span><span>تولید واقعی</span><span>برنامه</span><span>کلینکر</span><span>تحقق</span></div>{selectedPlantData.map(d=><div className="downtime-row" key={d.day}><span>{d.dateLabel}</span><b>{d.productionTons.toLocaleString("fa-IR")} تن</b><span>{d.targetTons.toLocaleString("fa-IR")}</span><span>{d.clinkerTons.toLocaleString("fa-IR")}</span><span>{(d.productionTons/d.targetTons*100).toFixed(0)}٪</span></div>)}</div></section>
    <ProductionEfficiencyCenter data={selectedPlantData}/>
  </section>;
  if (active === "انرژی") return <><EnergyAnalytics data={selectedPlantData}/><FinancialEfficiencyCenter data={selectedPlantData}/></>;
  if (active === "تجهیزات") return <section className="monthly-section equipment-center">
    <div className="section-title"><div><h2>مرکز پایش تجهیزات</h2><small>برای مشاهده وضعیت، شاخص‌ها، روندها، هشدارها و سوابق هر تجهیز روی آن کلیک کنید.</small></div><span className="demo-tag">وضعیت‌های نمونه</span></div>
    <div className="monthly-kpis"><Card label="تجهیزات پایش‌شده" value={equipmentStates.length.toLocaleString("fa-IR")} note="تجهیز اصلی خط" /><Card label="در حال کار" value={equipmentStates.filter(e=>e.state==="running").length.toLocaleString("fa-IR")} note="در سناریوی نمونه" /><Card label="متوقف" value={equipmentStates.filter(e=>e.state==="stopped").length.toLocaleString("fa-IR")} note="نیازمند بررسی" /><Card label="تعمیرات" value={equipmentStates.filter(e=>e.state==="maintenance").length.toLocaleString("fa-IR")} note="برنامه‌ریزی‌شده" /></div>
    <section className="panel equipment-flow-panel">
      <div className="panel-heading"><div><h3>شماتیک مسیر فرایند تولید</h3><small>نمای ساده ارتباط بخش‌های اصلی خط؛ انتخاب هر بخش، صفحه اختصاصی تجهیز را باز می‌کند.</small></div><span className="demo-tag">شماتیک مفهومی</span></div>
      <div className="equipment-flow" aria-label="شماتیک فرایند تولید سیمان">
        {(["سنگ‌شکن","آسیاب مواد","پیش‌گرمکن","کوره دوار","خنک‌کن کلینکر","آسیاب سیمان","سیلو و بارگیری"] as const).map((name,index)=>{
          const item=equipmentStates.find(e=>e.name===name);
          return <div className="equipment-flow-step" key={name}>
            <button type="button" className={"equipment-flow-node "+(item?.state??"running")} onClick={()=>onOpenEquipment(name)} aria-label={"مشاهده جزئیات "+name}>
              <span className="flow-step-number">{(index+1).toLocaleString("fa-IR")}</span>
              <span className="flow-node-symbol">{["◈","▤","⌁","◉","▥","⚙","▦"][index]}</span>
              <b>{name}</b>
              <small><i/> {item?.label??"وضعیت نامشخص"}</small>
            </button>
            {index<6?<span className="equipment-flow-arrow" aria-hidden="true">←</span>:null}
          </div>;
        })}
      </div>
      <div className="equipment-flow-legend"><span><i className="running"/> در حال کار</span><span><i className="stopped"/> متوقف</span><span><i className="maintenance"/> تعمیرات</span><small>شماتیک برای مسیریابی و پایش مدیریتی است؛ نقشه مهندسی و مقیاس‌دار نیست.</small></div>
    </section>
    <div className="equipment-card-grid">
      {equipmentStates.map(e=>{
        const lifecycle=equipmentLifecycle.find(item=>item.equipment===e.name);
        return <button type="button" className={"equipment-module-card "+e.state} key={e.name} onClick={()=>onOpenEquipment(e.name)} aria-label={"ورود به وضعیت "+e.name}>
          <div className="equipment-module-card-top"><span className="equipment-module-icon">◈</span><span className={"equipment-module-state "+e.state}><i/>{e.label}</span></div>
          <b>{e.name}</b><p>{e.detail}</p>
          <div className="equipment-module-card-foot"><span>{lifecycle?("دستورکار: "+lifecycle.workOrder):"مشاهده شاخص‌ها و روند عملکرد"}</span><strong>مشاهده وضعیت <ArrowDownLeft size={14}/></strong></div>
        </button>;
      })}
    </div>
    <div className="manager-note">با انتخاب هر تجهیز وارد پرونده اختصاصی آن می‌شوید: شاخص‌های عملکرد، روند ۱۲ روزه، تگ‌های پایش، هشدارهای مرتبط، چک‌لیست مدیریتی و سوابق نگهداری. تمام اعداد و وضعیت‌های این نسخه نمایشی هستند و هنوز به PLC/SCADA متصل نشده‌اند.</div>
  </section>;

  if (active === "تحلیل هوشمند") return <section className="monthly-section">
    <div className="section-title"><div><h2>موتور تحلیل هوشمند کارخانه</h2><small>تحلیل پویا بر اساس بازه تقویم انتخاب‌شده، وضعیت تجهیزات و هشدارها</small></div><span className="demo-tag">AI Engine v1 • قواعد توضیح‌پذیر</span></div>
    <div className="monthly-kpis"><Card label="یافته‌های تحلیلی" value={aiInsights.length.toLocaleString("fa-IR")} note="محاسبه‌شده در همین بازه" /><Card label="موارد بحرانی" value={aiInsights.filter(x=>x.severity==="بحرانی").length.toLocaleString("fa-IR")} note="نیازمند بررسی اولویت‌دار" /><Card label="هشدارها" value={aiInsights.filter(x=>x.severity==="هشدار").length.toLocaleString("fa-IR")} note="انحراف از قواعد پایه" /><Card label="فرمان کنترلی" value="۰" note="موتور فقط تحلیل و پیشنهاد می‌دهد" /></div>
    <div className="module-cards">{aiInsights.map((item)=><article key={item.id}>
      <small>{item.area} • اطمینان: {item.confidence}</small><b>{item.title}</b>
      <span><strong>شدت:</strong> {item.severity}</span>
      <span><strong>شواهد داده‌ای:</strong> {item.evidence.join(" | ")}</span>
      <span><strong>علت‌های احتمالی:</strong> {item.possibleCauses.join("؛ ")}</span>
      <span><strong>بررسی پیشنهادی:</strong> {item.recommendedChecks.join(" ")}</span>
      <span><strong>محدودیت:</strong> {item.limitation}</span>
    </article>)}</div>
    <div className="manager-note">موتور نسخه اول، قواعد تحلیل توضیح‌پذیر است و به‌صورت پویا روی داده‌های انتخاب‌شده اجرا می‌شود؛ هنوز مدل یادگیری ماشین آموزش‌دیده یا LLM متصل نیست. همه داده‌های فعلی شبیه‌سازی‌شده‌اند. علت ریشه‌ای باید با داده واقعی و نظر متخصص تأیید شود.</div>
  </section>;
  if (active === "فرهنگ شاخص‌ها") return <section className="monthly-section">
    <div className="section-title"><div><h2>فرهنگ شاخص‌های کلیدی کارخانه</h2><small>فرمول، منبع داده، تناوب، مالک شاخص و حدود هشدار پیشنهادی</small></div><span className="demo-tag">{kpiCatalog.length.toLocaleString("fa-IR")} شاخص تعریف‌شده</span></div>
    <div className="monthly-kpis"><Card label="تولید و فرایند" value={kpiCatalog.filter(k=>k.area==="تولید").length.toLocaleString("fa-IR")} note="شاخص" /><Card label="انرژی و تجهیزات" value={kpiCatalog.filter(k=>k.area==="انرژی"||k.area==="تجهیزات").length.toLocaleString("fa-IR")} note="شاخص" /><Card label="کیفیت و نگهداری" value={kpiCatalog.filter(k=>k.area==="کیفیت"||k.area==="نگهداری").length.toLocaleString("fa-IR")} note="شاخص" /><Card label="هزینه، انبار و محیط‌زیست" value={kpiCatalog.filter(k=>["هزینه","انبار","محیط زیست","ارسال"].includes(k.area)).length.toLocaleString("fa-IR")} note="شاخص" /></div>
    <div className="module-cards">{kpiCatalog.map(k=><article key={k.id}><small>{k.id} • {k.area} • {k.equipment}</small><b>{k.name} <i>{k.unit}</i></b><span><strong>فرمول:</strong> {k.formula}</span><span><strong>منبع:</strong> {k.source} • <strong>تناوب:</strong> {k.frequency}</span><span><strong>مالک:</strong> {k.owner}</span><span><strong>هدف:</strong> {k.target} • <strong>هشدار:</strong> {k.warning}</span><span><strong>یادداشت:</strong> {k.notes}</span></article>)}</div>
    <div className="manager-note">مقادیر هدف و هشدار تا زمان دریافت مشخصات سازنده، خط مبنای واقعی و تأیید مهندسی کارخانه قطعی نیستند. هیچ حد عمومی جایگزین حد مجاز تجهیز نمی‌شود.</div>
  </section>;
  if (active === "نگهداری و تعمیرات") return <MaintenanceWorkspace plantId={selectedPlantId} />;
  if (active === "توقفات") return <DowntimeManagement plantId={selectedPlantId} />;
  if (active === "عملکرد شیفت‌ها") return <ShiftPerformance startDay={startDay} endDay={endDay} plantId={selectedPlantId} />;
  if (active === "تحلیل شیفت و توقف") return <ShiftEventCorrelation startDay={startDay} endDay={endDay} plantId={selectedPlantId} />;
  if (active === "کیفیت محصول") return <QualityControlWorkspace startDay={startDay} endDay={endDay} plantId={selectedPlantId} />;
  if (active === "بارگیری و ارسال") return <ShipmentTraceability plantId={selectedPlantId} />;
    if (active === "گزارش‌ها") return <section className="monthly-section">
    <ManagementPdfReport plantName={getPlantById(selectedPlantId).name}/>
    <div className="section-title"><div><h2>مرکز گزارش‌های مدیریتی</h2><small>خلاصه هفتگی و ماهانه شاخص‌های کارخانه • {selectedPlantData[0]?.dateLabel ?? "بدون داده"} تا {selectedPlantData[selectedPlantData.length-1]?.dateLabel ?? "بدون داده"}</small></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="text-btn" onClick={()=>{const headers=["تاریخ","تولید سیمان (تن)","هدف تولید (تن)","تولید کلینکر (تن)","برق کل (kWh)","مصرف ویژه برق (kWh/t)","توقف (دقیقه)","آمادگی تجهیزات (%)","کیفیت (%)"];const esc=(value:unknown)=>'"'+String(value??"").replace(/"/g,'""')+'"';const rows=selectedPlantData.map(d=>[d.dateLabel,d.productionTons,d.targetTons,d.clinkerTons,d.electricityKwh,d.electricityKwhPerTon,d.downtimeMinutes,d.availabilityPct,d.qualityPassPct]);const csv="\uFEFF"+[headers,...rows].map(row=>row.map(esc).join(",")).join("\r\n");const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="cementiq-operational-report.csv";document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);}}>دانلود گزارش CSV</button></div></div>
    <div className="monthly-kpis"><Card label="تولید ماهانه" value={totalProduction.toLocaleString("fa-IR")+" تن"} note="مجموع ۳۰ روز" /><Card label="مصرف ویژه برق" value={avgEnergy.toFixed(1).replace(".", "٫")+" kWh/t"} note="میانگین ماه" /><Card label="دسترس‌پذیری هفتگی" value={weeklyManagement.availabilityPct.toLocaleString("fa-IR")+"٪"} note="شاخص هفت روز اخیر" /><Card label="توقفات ماهانه" value={(totalDowntime/60).toFixed(1).replace(".", "٫")+" ساعت"} note="بر اساس داده روزانه" /></div>
    <WeeklyManagement />
    <PresentationReadinessCenter data={selectedPlantData}/>
    <section className="panel" style={{marginTop:16,padding:16}}>
      <div className="panel-heading"><div><h3>داشبورد نمودارهای تحلیلی کارخانه</h3><small>روند روزانه شاخص‌ها در بازه انتخاب‌شده • برای مشاهده مقدار و توضیحات هر روز روی ستون آن کلیک کنید</small></div><span className="demo-tag">داده نمایشی</span></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,420px),1fr))",gap:14,marginTop:14}}>
        <div className="panel" style={{padding:12,background:"#0d2030"}}><InteractiveBarChart title="روند تولید کلینکر" points={selectedPlantData.map(d=>({label:d.dateLabel,value:d.clinkerTons,unit:"تن",target:Math.round(d.targetTons*.78),detail:`تولید سیمان: ${d.productionTons.toLocaleString("fa-IR")} تن • تحقق هدف سیمان: ${d.targetTons?((d.productionTons/d.targetTons)*100).toFixed(1):"—"}٪ • توقف: ${d.downtimeMinutes} دقیقه.`}))}/></div>
        <div className="panel" style={{padding:12,background:"#0d2030"}}><InteractiveBarChart title="مصرف ویژه برق روزانه" points={selectedPlantData.map(d=>({label:d.dateLabel,value:d.electricityKwhPerTon,unit:"kWh/t",target:95,detail:`مصرف کل برق: ${d.electricityKwh.toLocaleString("fa-IR")} kWh • تولید روز: ${d.productionTons.toLocaleString("fa-IR")} تن • بودجه ۹۵ صرفاً فرض نمایشی است.`}))}/></div>
        <div className="panel" style={{padding:12,background:"#0d2030"}}><InteractiveBarChart title="آمادگی و دسترس‌پذیری تجهیزات" points={selectedPlantData.map(d=>({label:d.dateLabel,value:d.availabilityPct,unit:"٪",target:92,detail:`توقف ثبت‌شده: ${d.downtimeMinutes.toLocaleString("fa-IR")} دقیقه • هدف ۹۲٪ یک معیار نمونه است و باید با هدف مصوب کارخانه جایگزین شود.`}))}/></div>
        <div className="panel" style={{padding:12,background:"#0d2030"}}><InteractiveBarChart title="کیفیت محصول و انطباق آزمایشگاهی" points={selectedPlantData.map(d=>({label:d.dateLabel,value:d.qualityPassPct,unit:"٪",target:98,detail:`نرخ انطباق نمونه روزانه • برای گزارش واقعی باید نتایج آزمایشگاه و مشخصات هر محصول متصل شود.`}))}/></div>
        <div className="panel" style={{padding:12,background:"#0d2030"}}><InteractiveBarChart title="روند توقفات روزانه" points={selectedPlantData.map(d=>({label:d.dateLabel,value:d.downtimeMinutes,unit:"دقیقه",detail:`معادل ${(d.downtimeMinutes/60).toFixed(1)} ساعت توقف ثبت‌شده • برای تحلیل علت، به تفکیک مکانیکی، برقی، فرایندی و کمبود خوراک نیاز است.`}))}/></div>
        <div className="panel" style={{padding:12,background:"#0d2030"}}><InteractiveBarChart title="تولید سیمان در برابر هدف روزانه" points={selectedPlantData.map(d=>({label:d.dateLabel,value:d.productionTons,unit:"تن",target:d.targetTons,detail:`انحراف از برنامه: ${(d.productionTons-d.targetTons)>=0?"+":""}${(d.productionTons-d.targetTons).toLocaleString("fa-IR")} تن • کلینکر: ${d.clinkerTons.toLocaleString("fa-IR")} تن.`}))}/></div>
      </div>
      <div className="manager-note">نمودارها با تغییر بازه تاریخ گزارش به‌روزرسانی می‌شوند. انتخاب هر ستون، مقدار همان روز و توضیح شاخص را نمایش می‌دهد. اعداد و اهداف فعلی نمایشی‌اند و پس از اتصال به داده معتبر کارخانه و مصوبات بهره‌برداری جایگزین می‌شوند.</div>
    </section>
    <ExecutiveInsightsReport startDay={startDay} endDay={endDay}/>
    <PlantComparisonReport startDay={startDay} endDay={endDay}/>
    <div className="manager-note">خروجی CSV شامل ردیف‌های روزانه بازه انتخاب‌شده و شاخص‌های عملیاتی است. خروجی PDF از مسیر چاپ مرورگر تهیه می‌شود. تمام داده‌ها در این نسخه نمایشی هستند؛ ارسال زمان‌بندی‌شده و Excel پیشرفته در مراحل بعدی اضافه می‌شوند.</div>
  </section>;
  if (active === "کاربران و دسترسی") return <AdminConsole selectedPlantId={selectedPlantId} selectedRole={selectedRole} sessionPermissions={sessionPermissions} onRoleChange={onRoleChange} />;
  if (active === "تنظیمات سامانه") return <section className="monthly-section">
    <div className="section-title"><div><h2>تنظیمات سامانه</h2><small>پیکربندی نمایشی اتصال‌ها و سیاست‌های دسترسی</small></div><span className="demo-tag">حالت فقط‌خواندنی</span></div>
    <div className="module-cards"><article><small>وضعیت اتصال داده</small><b>شبیه‌ساز فعال</b><span>هیچ اتصال زنده‌ای به OT برقرار نیست</span></article><article><small>مسیر پیشنهادی</small><b>OT → DMZ → IT</b><span>درگاه واسط فقط‌خواندنی</span></article><article><small>سطح دسترسی</small><b>Read Only</b><span>بدون ارسال فرمان به PLC/DCS</span></article><article><small>منابع موردنیاز</small><b>PLC / SCADA / LIMS</b><span>به‌همراه ERP و CMMS</span></article></div>
    <section className="panel" style={{marginTop:14}}><div className="panel-heading"><div><h3>چک‌لیست اتصال صنعتی</h3><small>موارد موردنیاز برای مرحله پیاده‌سازی واقعی</small></div></div>{["دریافت Tag List و شرح سیگنال‌های PLC","تعیین Historian یا روش جمع‌آوری تاریخچه","تعریف Gateway و شبکه DMZ با دسترسی فقط‌خواندنی","تطبیق شناسه تجهیزات میان SCADA و CMMS","تأیید واحدها، نرخ نمونه‌برداری و محدوده هشدارها","تست کیفیت داده و ثبت لاگ دسترسی"].map(x=><div className="month-alert" key={x}><span className="alert-symbol info"><ShieldCheck size={16}/></span><div><b>{x}</b><small>نیازمند تأیید تیم اتوماسیون و فناوری اطلاعات</small></div></div>)}</section>
  </section>;
}


const jalaliSampleDates = Array.from({length:30},(_,i)=> i<10 ? `${(i+21).toLocaleString("fa-IR")} آبان ۱۴۰۵` : `${(i-9).toLocaleString("fa-IR")} آذر ۱۴۰۵`);


type DemoPMPlan={id:string;plantId:string;equipment:string;task:string;intervalDays:number;lastDone:string;assignee:string;priority:string;workOrderId?:string;completionCount?:number;lastCompletedAt?:string};
const pmSeed:DemoPMPlan[]=[
{id:"PM-001",plantId:"plant-demo-central",equipment:"آسیاب مواد",task:"بازرسی وضعیت یاتاقان‌ها و ارتعاش",intervalDays:30,lastDone:"2026-11-18",assignee:"تعمیرات مکانیک",priority:"بالا"},
{id:"PM-002",plantId:"plant-demo-central",equipment:"کوره دوار",task:"بازرسی سیستم روانکاری و نشتی‌ها",intervalDays:14,lastDone:"2026-12-02",assignee:"تعمیرات مکانیک",priority:"بحرانی"},
{id:"PM-003",plantId:"plant-demo-central",equipment:"فن ID",task:"بازرسی ارتعاش، کوپلینگ و وضعیت موتور",intervalDays:7,lastDone:"2026-12-08",assignee:"تعمیرات برق",priority:"بالا"},
{id:"PM-004",plantId:"plant-demo-central",equipment:"خنک‌کن کلینکر",task:"بازرسی نازل‌ها و فن‌های خنک‌کاری",intervalDays:30,lastDone:"2026-11-28",assignee:"تعمیرات مکانیک",priority:"متوسط"}
];
function addDaysISO(date:string,days:number){const d=new Date(date+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
function todayISO(){const d=new Date();return new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())).toISOString().slice(0,10);}
function PMPlanner({plantId}:{plantId:string}){
 const [plans,setPlans]=useState<DemoPMPlan[]>(pmSeed);const [ready,setReady]=useState(false);const [workOrders,setWorkOrders]=useState<DemoWorkOrder[]>([]);
 const [equipment,setEquipment]=useState("آسیاب مواد");const [task,setTask]=useState("");const [interval,setInterval]=useState("30");const [lastDone,setLastDone]=useState("2026-12-01");const [assignee,setAssignee]=useState("تعمیرات مکانیک");const [priority,setPriority]=useState("متوسط");
 const storageKey="cement-intelligence-demo-pm-v1";
 useEffect(()=>{try{const raw=window.localStorage.getItem(storageKey);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setPlans(parsed as DemoPMPlan[]);}}catch{/* ignore invalid demo data */}setReady(true);},[]);
 useEffect(()=>{if(ready){try{window.localStorage.setItem(storageKey,JSON.stringify(plans));window.dispatchEvent(new Event("cement-pm-updated"));}catch{/* local demo storage unavailable */}}},[plans,ready]);
 useEffect(()=>{const refresh=()=>{try{const raw=window.localStorage.getItem("cement-intelligence-demo-workorders-v1");if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setWorkOrders(parsed as DemoWorkOrder[]);}}catch{/* ignore demo data */}};refresh();window.addEventListener("cement-workorders-updated",refresh);return()=>window.removeEventListener("cement-workorders-updated",refresh);},[]);
 const scoped=plans.filter(p=>p.plantId===plantId).map(p=>({...p,nextDue:addDaysISO(p.lastDone,p.intervalDays)})).sort((a,b)=>a.nextDue.localeCompare(b.nextDue));
 const today=todayISO();const overdue=scoped.filter(p=>p.nextDue<today);const dueSoon=scoped.filter(p=>p.nextDue>=today&&p.nextDue<=addDaysISO(today,7));
 const completedThisMonth=scoped.filter(p=>p.lastCompletedAt&&p.lastCompletedAt.slice(0,10)>=addDaysISO(today,-30)).length;
 const linkedPlans=scoped.filter(p=>!!p.workOrderId);
 const linkedClosed=linkedPlans.filter(p=>workOrders.some(o=>o.id===p.workOrderId&&o.plantId===plantId&&o.status==="بسته‌شده")).length;
 const pmCompletionRate=scoped.length?completedThisMonth/scoped.length*100:0;
 const equipmentPM=Array.from(new Set(scoped.map(p=>p.equipment))).map(name=>({name,total:scoped.filter(p=>p.equipment===name).length,late:scoped.filter(p=>p.equipment===name&&p.nextDue<today).length,linked:scoped.filter(p=>p.equipment===name&&!!p.workOrderId).length,completed:scoped.filter(p=>p.equipment===name&&p.lastCompletedAt&&p.lastCompletedAt.slice(0,10)>=addDaysISO(today,-30)).length}));
 const addPlan=(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();if(!task.trim()||!assignee.trim())return;setPlans(current=>[{id:"PM-DEMO-"+Date.now().toString().slice(-7),plantId,equipment,task:task.trim(),intervalDays:Math.max(1,Math.floor(Number(interval)||1)),lastDone,assignee:assignee.trim(),priority},...current]);setTask("");};
 const complete=(id:string)=>setPlans(current=>current.map(p=>p.id===id?{...p,lastDone:today,lastCompletedAt:new Date().toISOString(),completionCount:(p.completionCount??0)+1}:p));
 const createWorkOrder=(plan:DemoPMPlan & {nextDue:string})=>{if(plan.workOrderId)return;let existing:DemoWorkOrder[]=[];try{const raw=window.localStorage.getItem("cement-intelligence-demo-workorders-v1");if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))existing=parsed as DemoWorkOrder[];}}catch{/* use empty demo list */}
 const order:DemoWorkOrder={id:"WO-PM-"+Date.now().toString().slice(-7),plantId:plan.plantId,equipment:plan.equipment,workType:"PM برنامه‌ای",priority:plan.priority,description:plan.task,assignee:plan.assignee,dueDate:plan.nextDue,status:"باز",createdAt:today,partsUsed:[]};
 try{window.localStorage.setItem("cement-intelligence-demo-workorders-v1",JSON.stringify([order,...existing]));window.dispatchEvent(new Event("cement-workorders-updated"));}catch{/* browser storage unavailable */}
 setPlans(current=>current.map(p=>p.id===plan.id?{...p,workOrderId:order.id}:p));
 };
 return <section className="panel" style={{padding:16,marginTop:14,marginBottom:14}}>
  <div className="panel-heading"><div><h3>برنامه‌ریزی سرویس‌های دوره‌ای (PM)</h3><small>محاسبه خودکار موعد بعدی بر اساس آخرین سرویس و فاصله زمانی</small></div><span className="demo-tag">برنامه نمایشی</span></div>
  <div className="monthly-kpis" style={{marginBottom:14}}>
   <article><small>کل برنامه‌ها</small><b>{scoped.length.toLocaleString("fa-IR")}</b><span>برای کارخانه انتخاب‌شده</span></article>
   <article><small>عقب‌افتاده</small><b style={{color:overdue.length?"#f08b82":undefined}}>{overdue.length.toLocaleString("fa-IR")}</b><span>نیازمند تعیین تکلیف</span></article>
   <article><small>سررسید تا ۷ روز</small><b>{dueSoon.length.toLocaleString("fa-IR")}</b><span>آماده برنامه‌ریزی</span></article>
   <article><small>ثبت انجام در ۳۰ روز</small><b>{completedThisMonth.toLocaleString("fa-IR")}</b><span>نرخ ثبت انجام: {pmCompletionRate.toFixed(0).replace(".", "٫")}٪ از برنامه‌ها</span></article>
  </div>
  <div className="panel" style={{padding:14,marginBottom:14,background:"#0c1c2b"}}>
   <div className="panel-heading"><div><h3>کنترل انطباق برنامه و دستورکار</h3><small>پیوند برنامه PM با دستورکارهای تعمیراتی همین کارخانه</small></div></div>
   <div className="monthly-kpis">
    <article><small>برنامه‌های دارای دستورکار</small><b>{linkedPlans.length.toLocaleString("fa-IR")}</b><span>از {scoped.length.toLocaleString("fa-IR")} برنامه</span></article>
    <article><small>دستورکار PM بسته‌شده</small><b>{linkedClosed.toLocaleString("fa-IR")}</b><span>تطبیق با وضعیت دفتر دستورکار</span></article>
    <article><small>دستورکار PM باز / غیرمختومه</small><b>{Math.max(0,linkedPlans.length-linkedClosed).toLocaleString("fa-IR")}</b><span>نیازمند پیگیری</span></article>
   </div>
   <div className="downtime-table" style={{marginTop:12}}><div className="downtime-row downtime-head"><span>تجهیز</span><span>برنامه‌ها</span><span>عقب‌افتاده</span><span>دارای دستورکار</span><span>انجام در ۳۰ روز</span></div>
    {equipmentPM.map(item=><div className="downtime-row" key={item.name}><b>{item.name}</b><span>{item.total.toLocaleString("fa-IR")}</span><span className={item.late?"pending":""}>{item.late.toLocaleString("fa-IR")}</span><span>{item.linked.toLocaleString("fa-IR")}</span><span>{item.completed.toLocaleString("fa-IR")}</span></div>)}
   </div>
  </div>
  <form onSubmit={addPlan} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,marginBottom:16}}>
   <label>تجهیز<select value={equipment} onChange={e=>setEquipment(e.target.value)} style={inputStyle}>{["سنگ‌شکن","آسیاب مواد","پیش‌گرمکن","کوره دوار","فن ID","خنک‌کن کلینکر","آسیاب سیمان","سپراتور","سیلو و بارگیری"].map(v=><option key={v}>{v}</option>)}</select></label>
   <label>فاصله سرویس (روز)<input type="number" min="1" max="365" value={interval} onChange={e=>setInterval(e.target.value)} style={inputStyle}/></label>
   <label>آخرین سرویس<input type="date" required value={lastDone} onChange={e=>setLastDone(e.target.value)} style={inputStyle}/></label>
   <label>اولویت<select value={priority} onChange={e=>setPriority(e.target.value)} style={inputStyle}><option>کم</option><option>متوسط</option><option>بالا</option><option>بحرانی</option></select></label>
   <label>مسئول اجرا<input required value={assignee} onChange={e=>setAssignee(e.target.value)} style={inputStyle}/></label>
   <label style={{gridColumn:"1 / -1"}}>شرح سرویس / چک‌لیست<input required value={task} onChange={e=>setTask(e.target.value)} placeholder="مثلاً کنترل ارتعاش، دما و روانکاری" style={inputStyle}/></label>
   <div style={{gridColumn:"1 / -1"}}><button className="primary-button" type="submit" style={{padding:"9px 18px",border:0,borderRadius:8,cursor:"pointer"}}>افزودن برنامه PM</button></div>
  </form>
  <div className="downtime-table"><div className="downtime-row downtime-head"><span>تجهیز / شناسه</span><span>فعالیت / مسئول</span><span>آخرین سرویس</span><span>موعد بعدی</span><span>وضعیت / اقدام</span></div>
   {scoped.map(p=>{const state=p.nextDue<today?"عقب‌افتاده":p.nextDue<=addDaysISO(today,7)?"سررسید نزدیک":"برنامه‌ریزی‌شده";return <div className="downtime-row" key={p.id}><span><b>{p.equipment}</b><small>{p.id}</small></span><span>{p.task}<small>{p.assignee} • {p.priority}</small></span><span>{p.lastDone}</span><span className={state==="عقب‌افتاده"?"pending":""}>{p.nextDue}<small>{state}</small></span><span style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>{p.workOrderId?<span className="demo-tag">دستورکار: {p.workOrderId}</span>:<button type="button" onClick={()=>createWorkOrder(p)} className="secondary-button" style={{padding:"7px 10px",borderRadius:7,cursor:"pointer"}}>ایجاد دستورکار</button>}{state==="عقب‌افتاده"&&!p.workOrderId?<button type="button" onClick={()=>complete(p.id)} className="secondary-button" style={{padding:"7px 10px",borderRadius:7,cursor:"pointer"}}>ثبت انجام سرویس</button>:null}</span></div>;})}
   {!scoped.length&&<p style={{padding:12,color:"#aebdca"}}>برای این کارخانه هنوز برنامه PM ثبت نشده است.</p>}
  </div>
  <div className="manager-note">با انتخاب «ثبت انجام سرویس»، تاریخ آخرین سرویس در داده نمایشی به امروز تغییر می‌کند و موعد بعدی دوباره محاسبه می‌شود. در نسخه عملیاتی، تکمیل سرویس باید به تأیید سرپرست، چک‌لیست فنی و دستورکار CMMS متصل شود.</div>
 </section>;
}


type LiveLine={name:string;state:"running"|"stopped"|"maintenance";production:number;load:number;temperature:number;speed:number;note:string};
const liveLineSeed:LiveLine[]=[
{name:"خط سنگ‌شکن",state:"running",production:420,load:78,temperature:64,speed:2.8,note:"خوراک‌دهی و خردایش پایدار"},
{name:"خط آسیاب مواد",state:"running",production:285,load:83,temperature:72,speed:3.1,note:"آماده‌سازی خوراک کوره"},
{name:"خط کوره و پیش‌گرمکن",state:"running",production:156,load:91,temperature:865,speed:2.4,note:"پایش دمای ناحیه پخت"},
{name:"خط خنک‌کن کلینکر",state:"running",production:152,load:74,temperature:118,speed:2.2,note:"خنک‌کاری کلینکر خروجی"},
{name:"خط آسیاب سیمان ۱",state:"maintenance",production:0,load:0,temperature:39,speed:0,note:"توقف برنامه‌ای؛ در انتظار پایان تعمیرات"},
{name:"خط بسته‌بندی و بارگیری",state:"running",production:96,load:67,temperature:43,speed:1.8,note:"آماده‌سازی سفارش‌های خروجی"}
];
function LiveLinesPanel(){
 const [tick,setTick]=useState(0);const [lastUpdate,setLastUpdate]=useState(new Date());const [selectedLineName,setSelectedLineName]=useState<string|null>(null);
 useEffect(()=>{const timer=window.setInterval(()=>{setTick(v=>v+1);setLastUpdate(new Date());},3000);return()=>window.clearInterval(timer);},[]);
 const lines=liveLineSeed.map((line,i)=>{if(line.state!=="running")return line;const wave=Math.sin((tick+i*2)*.55);return {...line,production:Math.max(0,Math.round(line.production+wave*4)),load:Math.max(0,Math.min(100,Math.round(line.load+wave*2))),temperature:Math.round(line.temperature+wave*1.5)};});
 const running=lines.filter(x=>x.state==="running").length,stopped=lines.filter(x=>x.state==="stopped").length,maintenance=lines.filter(x=>x.state==="maintenance").length;
 const time=lastUpdate.toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
 const selectedLine=lines.find(line=>line.name===selectedLineName)??null;
 const equipmentByLine:Record<string,string[]>={"خط سنگ‌شکن":["سنگ‌شکن فکی","سنگ‌شکن چکشی","نوار نقاله خوراک"],"خط آسیاب مواد":["آسیاب مواد ۱","سپراتور مواد خام","فن آسیاب مواد"],"خط کوره و پیش‌گرمکن":["برج پیش‌گرمکن","کوره دوار","فن ID کوره"],"خط خنک‌کن کلینکر":["گریت کولر","فن‌های خنک‌کن","نوار انتقال کلینکر"],"خط آسیاب سیمان ۱":["آسیاب سیمان ۱","سپراتور سیمان","فن سیرکولاسیون"],"خط بسته‌بندی و بارگیری":["بسته‌بند دوار","نوار بارگیری","باسکول خروجی"]};
 const lineIndex=selectedLine?liveLineSeed.findIndex(x=>x.name===selectedLine.name):0;
 const trend=selectedLine?Array.from({length:12},(_,i)=>Math.max(0,Math.round(selectedLine.production*(.88+Math.sin(i*.72+lineIndex)*.09)))):[];
 const maxTrend=Math.max(1,...trend);
 const statusLabel=(state:string)=>state==="running"?"در حال کار":state==="stopped"?"متوقف":"تعمیرات";
 return <section className="live-lines-panel" aria-label="وضعیت لحظه‌ای خطوط تولید">
 <div className="live-lines-heading"><div><div className="live-lines-kicker"><span className="live-pulse"/> پایش پیوسته خطوط</div><h2>وضعیت لحظه‌ای خطوط تولید</h2><p>نمایش آزمایشی زنده؛ مقادیر با فاصله سه ثانیه به‌روزرسانی نمایشی می‌شوند.</p></div><div className="live-lines-meta"><span className="live-demo-chip">شبیه‌سازی زنده • بدون اتصال PLC/SCADA</span><small>آخرین به‌روزرسانی: {time}</small></div></div>
 <div className="live-lines-summary"><div><small>خطوط در حال تولید</small><b className="live-green">{running.toLocaleString("fa-IR")}</b></div><div><small>خطوط متوقف</small><b className="live-red">{stopped.toLocaleString("fa-IR")}</b></div><div><small>در تعمیرات</small><b className="live-orange">{maintenance.toLocaleString("fa-IR")}</b></div><div><small>کل خطوط پایش‌شده</small><b>{lines.length.toLocaleString("fa-IR")}</b></div></div>
 <div className="live-lines-grid">{lines.map((line,i)=><button type="button" className={`live-line-card live-line-card-button ${line.state}`} key={line.name} onClick={()=>setSelectedLineName(line.name)} aria-label={`مشاهده جزئیات ${line.name}`}>
 <span className="live-line-top"><b>{line.name}</b><span className={`live-state-pill ${line.state}`}><i/>{statusLabel(line.state)}</span></span>
 <span className="live-line-load"><span><small>بار عملیاتی</small><b>{line.load.toLocaleString("fa-IR")}٪</b></span><span className="live-line-track"><i style={{width:line.load+"%"}}/></span></span>
 <span className="live-line-metrics"><span><small>نرخ تولید</small><b>{line.production.toLocaleString("fa-IR")} <i>{i===5?"بسته/دقیقه":"تن/ساعت"}</i></b></span><span><small>دمای پایش</small><b>{line.temperature.toLocaleString("fa-IR")} <i>°C</i></b></span><span><small>سرعت / دور</small><b>{line.speed.toLocaleString("fa-IR")} <i>rpm</i></b></span></span><span className="live-line-note">{line.note}</span><span className="live-line-open">مشاهده جزئیات خط <span aria-hidden="true">←</span></span></button>)}</div>
 <div className="live-lines-foot"><span><i className="live-pulse"/> به‌روزرسانی نمایشی هر ۳ ثانیه</span><span>برای داده واقعی، اتصال فقط‌خواندنی از لایه امن OT/DMZ لازم است.</span></div>
 {selectedLine&&<div className="live-detail-overlay" role="dialog" aria-modal="true" aria-label={`جزئیات ${selectedLine.name}`} onMouseDown={e=>{if(e.target===e.currentTarget)setSelectedLineName(null);}}>
  <section className="live-detail-modal">
   <div className="live-detail-header"><div><span className="detail-kicker">پرونده عملیاتی خط • داده نمایشی</span><h2>{selectedLine.name}</h2><p>نمای وضعیت، روند تولید و تجهیزات وابسته به خط انتخاب‌شده</p></div><button type="button" className="outline-btn" onClick={()=>setSelectedLineName(null)}><X size={16}/> بستن جزئیات</button></div>
   <div className="live-detail-status"><span className={`live-state-pill ${selectedLine.state}`}><i/>{statusLabel(selectedLine.state)}</span><span>آخرین به‌روزرسانی نمایشی: {time}</span><span className="live-demo-chip">بدون اتصال PLC/SCADA</span></div>
   <div className="live-detail-kpis"><article><small>نرخ تولید فعلی</small><b>{selectedLine.production.toLocaleString("fa-IR")} <i>{lineIndex===5?"بسته/دقیقه":"تن/ساعت"}</i></b></article><article><small>بار عملیاتی</small><b>{selectedLine.load.toLocaleString("fa-IR")}٪</b></article><article><small>دمای پایش</small><b>{selectedLine.temperature.toLocaleString("fa-IR")} °C</b></article><article><small>سرعت / دور</small><b>{selectedLine.speed.toLocaleString("fa-IR")} rpm</b></article></div>
   <div className="live-detail-grid">
    <section className="live-detail-card"><div className="panel-heading"><div><h3>روند نرخ تولید</h3><small>۱۲ بازه نمونه اخیر • واحد مطابق خط</small></div><span className="demo-tag">شبیه‌سازی‌شده</span></div><div className="live-detail-chart">{trend.map((v,i)=><div className="live-detail-bar-wrap" key={i}><b>{v.toLocaleString("fa-IR")}</b><i style={{height:Math.max(5,v/maxTrend*100)+"%"}}/><small>{(i+1).toLocaleString("fa-IR")}</small></div>)}</div><p className="live-detail-note">نمودار صرفاً برای نمایش تعامل و ساختار گزارش است؛ تاریخچه واقعی پس از اتصال منبع داده ثبت خواهد شد.</p></section>
    <section className="live-detail-card"><div className="panel-heading"><div><h3>تجهیزات وابسته</h3><small>فهرست تجهیزات کلیدی این خط</small></div></div><div className="live-equipment-list">{(equipmentByLine[selectedLine.name]??[]).map((name,i)=><div key={name}><span className="live-equipment-dot"/><b>{name}</b><small>{selectedLine.state==="maintenance"?"در انتظار تکمیل تعمیرات":selectedLine.state==="stopped"?"متوقف":"پایش نمونه"}</small></div>)}</div></section>
   </div>
   <section className="live-detail-card live-events-card"><div className="panel-heading"><div><h3>رویدادها و نکات عملیاتی</h3><small>خلاصه وضعیت ثبت‌شده برای خط</small></div></div><div className="live-event-row"><b>{selectedLine.state==="maintenance"?"تعمیرات برنامه‌ای":selectedLine.state==="stopped"?"توقف خط":"پایش عادی خط"}</b><span>{selectedLine.note}</span><small>{selectedLine.state==="maintenance"?"نیازمند ثبت زمان شروع و پایان دستورکار":selectedLine.state==="stopped"?"علت توقف باید توسط مسئول شیفت ثبت و تأیید شود":"مقادیر در بازه نمایشی نوسان محدود دارند"}</small></div><div className="live-event-row"><b>پارامترهای قابل پایش</b><span>نرخ تولید، بار عملیاتی، دما، سرعت و وضعیت تجهیز</span><small>در نسخه متصل، تاریخچه تغییرات و هشدارهای آستانه‌ای به این پرونده افزوده می‌شوند.</small></div></section>
   <div className="live-detail-disclaimer">تمام مقادیر این صفحه ساختگی و نمایشی هستند و برای تصمیم عملیاتی یا کنترل تجهیزات استفاده نشوند.</div>
  </section>
 </div>}
 </section>;
}

function EnergyAnalytics({data}:{data:Array<{day:number;dateLabel:string;productionTons:number;targetTons:number;electricityKwh:number;electricityKwhPerTon:number;downtimeMinutes:number}>}) {
  const [target,setTarget]=useState("95");
  const [tariff,setTariff]=useState("0");
  const targetValue=Math.max(0,Number(target)||0);
  const tariffValue=Math.max(0,Number(tariff)||0);
  const totalProduction=data.reduce((sum,d)=>sum+d.productionTons,0);
  const totalKwh=data.reduce((sum,d)=>sum+(d.electricityKwh||d.productionTons*d.electricityKwhPerTon),0);
  const actualIntensity=totalProduction?totalKwh/totalProduction:0;
  const targetKwh=totalProduction*targetValue;
  const varianceKwh=totalKwh-targetKwh;
  const estimatedCost=totalKwh*tariffValue;
  const excessCost=Math.max(0,varianceKwh)*tariffValue;
  const aboveTarget=data.filter(d=>d.electricityKwhPerTon>targetValue);
  const maxIntensity=Math.max(targetValue,...data.map(d=>d.electricityKwhPerTon),1);
  const average=(values:number[])=>values.length?values.reduce((sum,value)=>sum+value,0)/values.length:0;
  const avgDowntime=average(data.map(d=>d.downtimeMinutes));
  const dailyRows=data.map((d,index)=>{
    const prior=data.slice(Math.max(0,index-3),index);
    const baseline=prior.length>=2?average(prior.map(x=>x.electricityKwhPerTon)):null;
    const intensitySpike=baseline!==null&&d.electricityKwhPerTon>baseline*1.06&&d.electricityKwhPerTon>targetValue;
    const productionGap=d.targetTons>0&&d.productionTons<d.targetTons*0.95;
    const downtimeCoincidence=d.downtimeMinutes>avgDowntime*1.25&&d.electricityKwhPerTon>targetValue;
    return {...d,kwh:d.electricityKwh||d.productionTons*d.electricityKwhPerTon,delta:d.electricityKwhPerTon-targetValue,baseline,intensitySpike,productionGap,downtimeCoincidence};
  });
  const energyAlerts=dailyRows.filter(d=>d.intensitySpike||d.productionGap||d.downtimeCoincidence);
  const energyCritical=energyAlerts.filter(d=>d.intensitySpike&&d.productionGap).length;
  const energyReport=energyAlerts.length
    ? energyAlerts.slice().reverse().map(d=>({day:d.dateLabel,detail:[d.intensitySpike?"شدت مصرف بیش از ۶٪ بالاتر از میانگین سه روز قبل":null,d.productionGap?"تولید بیش از ۵٪ پایین‌تر از برنامه":null,d.downtimeCoincidence?"توقف روزانه هم‌زمان با مصرف بالاتر از هدف":null].filter(Boolean).join("؛ "),action:d.intensitySpike?"بررسی بار و توان تجهیزات، نرخ خوراک و شرایط فرایندی در همان روز":d.productionGap?"بررسی برنامه تولید، محدودیت خوراک و توقفات ثبت‌شده":"مقایسه روند مصرف و توقف در سطح شیفت"}) )
    : [];
  return <section className="monthly-section">
    <div className="section-title"><div><h2>پایش انرژی و مصرف ویژه</h2><small>مصرف برق، انحراف از هدف و برآورد هزینه انرژی</small></div><span className="demo-tag">داده شبیه‌سازی‌شده</span></div>
    <div className="monthly-kpis">
      <article><small>برق مصرفی دوره</small><b>{Math.round(totalKwh).toLocaleString("fa-IR")} kWh</b><span>تجمیع مصرف روزانه نمایشی</span></article>
      <article><small>مصرف ویژه تجمیعی</small><b>{actualIntensity.toFixed(1).replace(".", "٫")} kWh/t</b><span>برق کل تقسیم بر تولید کل</span></article>
      <article><small>انحراف از هدف</small><b>{(varianceKwh>=0?"+":"")+Math.round(varianceKwh).toLocaleString("fa-IR")} kWh</b><span>{"هدف "+targetValue+" kWh/t"}</span></article>
      <article><small>روزهای بالاتر از هدف</small><b>{aboveTarget.length.toLocaleString("fa-IR")}</b><span>{"از "+data.length.toLocaleString("fa-IR")+" روز انتخاب‌شده"}</span></article>
    </div>
    <section className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>تنظیم خط مبنا و تعرفه انرژی</h3><small>مقادیر هدف و تعرفه را واحد انرژی/مالی تعیین کند؛ پیش‌فرض‌ها مبنای تصمیم‌گیری نیستند.</small></div></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12,marginTop:12}}>
        <label>هدف مصرف ویژه (kWh/t)<input type="number" min="0" step="0.1" value={target} onChange={e=>setTarget(e.target.value)} style={inputStyle}/></label>
        <label>تعرفه هر kWh (تومان)<input type="number" min="0" value={tariff} onChange={e=>setTariff(e.target.value)} style={inputStyle}/></label>
      </div>
      <div className="monthly-kpis" style={{marginTop:12}}>
        <article><small>هزینه تخمینی برق دوره</small><b>{Math.round(estimatedCost).toLocaleString("fa-IR")} تومان</b><span>برق کل × تعرفه واردشده</span></article>
        <article><small>هزینه اضافه نسبت به هدف</small><b>{Math.round(excessCost).toLocaleString("fa-IR")} تومان</b><span>فقط انحراف مثبت × تعرفه</span></article>
        <article><small>انحراف مصرف ویژه</small><b>{(actualIntensity-targetValue>=0?"+":"")+(actualIntensity-targetValue).toFixed(1).replace(".", "٫")} kWh/t</b><span>مصرف ویژه واقعی محاسباتی منهای هدف</span></article>
      </div>
    </section>
    <section className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>روند روزانه مصرف ویژه و انحراف از هدف</h3><small>ستون هر روز در مقایسه با خط مبنای قابل تنظیم نمایش داده می‌شود.</small></div></div>
      <div style={{display:"grid",gap:10,marginTop:14}}>
        {dailyRows.map(d=><div key={d.day} style={{display:"grid",gridTemplateColumns:"minmax(70px,1fr) minmax(100px,3fr) minmax(90px,1fr)",gap:10,alignItems:"center"}}>
          <b style={{fontSize:12}}>{d.dateLabel}</b>
          <div style={{height:13,background:"#243b50",borderRadius:20,overflow:"hidden",position:"relative"}}><div style={{height:"100%",width:Math.min(100,d.electricityKwhPerTon/maxIntensity*100)+"%",background:d.delta>0?"#d99a45":"#36a58a",borderRadius:20}}/></div>
          <span style={{fontSize:12,textAlign:"left",color:d.delta>0?"#f0bd76":"#8ed9c1"}}>{d.electricityKwhPerTon.toFixed(1)} <small>({d.delta>=0?"+":""}{d.delta.toFixed(1)})</small></span>
        </div>)}
      </div>
      <div className="manager-note">مقیاس میله‌ها نسبت به بیشترین مقدار همین بازه و هدف تنظیم‌شده است؛ رنگ نارنجی یعنی بالاتر از هدف و سبز یعنی در هدف یا پایین‌تر.</div>
    </section>
    <section className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>جدول تحلیل روزانه انرژی</h3><small>مصرف کل، شدت انرژی، انحراف از هدف و ارتباط زمانی با توقفات ثبت‌شده</small></div></div>
      <div className="downtime-table">
        <div className="downtime-row downtime-head"><span>روز</span><span>تولید</span><span>برق کل</span><span>مصرف ویژه / انحراف</span><span>توقف</span></div>
        {dailyRows.map(d=><div className="downtime-row" key={d.day}><span>{d.dateLabel}</span><span>{d.productionTons.toLocaleString("fa-IR")} تن</span><span>{Math.round(d.kwh).toLocaleString("fa-IR")} kWh</span><span className={d.delta>0?"pending":"resolved"}>{d.electricityKwhPerTon.toFixed(1)} / {d.delta>=0?"+":""}{d.delta.toFixed(1)} kWh/t</span><span>{d.downtimeMinutes.toLocaleString("fa-IR")} دقیقه</span></div>)}
      </div>
      <div className="manager-note">برای بررسی اثر توقف بر مصرف، هم‌زمانی روزانه صرفاً سرنخ است؛ تحلیل معتبر به داده زمان‌مهرشده مصرف، تولید و وضعیت تجهیز در سطح شیفت یا دقیقه نیاز دارد.</div>
    </section>
    <section className="panel" style={{padding:16,marginBottom:14}}>
      <div className="panel-heading"><div><h3>موتور تشخیص انحراف انرژی</h3><small>قواعد توضیح‌پذیر برای شناسایی افزایش شدت مصرف، افت تولید و هم‌زمانی با توقفات</small></div><span className="demo-tag">تحلیل قاعده‌محور</span></div>
      <div className="monthly-kpis" style={{marginTop:12}}>
        <article><small>روزهای دارای نشانه انحراف</small><b>{energyAlerts.length.toLocaleString("fa-IR")}</b><span>حداقل یک قاعده فعال</span></article>
        <article><small>افزایش شدت نسبت به خط مبنا</small><b>{dailyRows.filter(d=>d.intensitySpike).length.toLocaleString("fa-IR")}</b><span>بیش از ۶٪ نسبت به سه روز قبل و بالاتر از هدف</span></article>
        <article><small>هم‌زمانی افت تولید و شدت بالا</small><b>{energyCritical.toLocaleString("fa-IR")}</b><span>نیازمند بررسی هم‌زمان، نه اثبات علت</span></article>
      </div>
      {energyReport.length? <div className="module-cards" style={{marginTop:12}}>{energyReport.map((item,index)=><article key={item.day+"-"+index}><small>{item.day} • اولویت {index+1}</small><b>{item.detail}</b><span><strong>اقدام پیشنهادی:</strong> {item.action}</span></article>)}</div>:<div className="manager-note">در این بازه با قواعد نمونه، نشانه‌ای از انحراف انرژی شناسایی نشد. این نتیجه تضمین نبود مشکل نیست.</div>}
      <div className="manager-note">روش تشخیص: افزایش بیش از ۶٪ نسبت به میانگین سه روز قبل و بالاتر از هدف؛ افت تولید بیش از ۵٪ نسبت به برنامه؛ یا هم‌زمانی توقف بالاتر از میانگین دوره با مصرف بالاتر از هدف. این آستانه‌ها نمایشی و قابل تنظیم‌اند. هم‌زمانی به معنی رابطه علت و معلولی نیست.</div>
    </section>
    <section className="panel" style={{padding:16}}>
      <div className="panel-heading"><div><h3>تفکیک مصرف به تفکیک تجهیزات</h3><small>آماده‌سازی ساختار تحلیل برای کنتورهای فرعی و تگ‌های انرژی</small></div><span className="demo-tag">نیازمند داده کنتور تجهیز</span></div>
      <div className="manager-note">در داده نمایشی فعلی فقط مصرف تجمیعی روزانه وجود دارد؛ سهم آسیاب‌ها، فن‌ها، کوره و سایر تجهیزات قابل استخراج معتبر نیست. پس از دریافت قرائت کنتورهای فرعی یا تگ‌های انرژی، این بخش به رتبه‌بندی واقعی تجهیزات و مقایسه بار در زمان تولید/توقف تبدیل می‌شود. هیچ سهم مصرفی به‌صورت حدسی ساخته نشده است.</div>
    </section>
    <div className="manager-note">تمام داده‌ها نمایشی هستند. هزینه‌ها فقط زمانی معنا دارند که تعرفه معتبر و قرارداد/دوره محاسبه مشخص باشد. این صفحه به PLC/SCADA متصل نیست و فرمان کنترلی ارسال نمی‌کند.</div>
  </section>;
}

function EventAlertCenter({events,onOpenEquipment}:{events:any[];onOpenEquipment:(name:string)=>void}) {
  const [level,setLevel]=useState("همه");
  const [acknowledged,setAcknowledged]=useState<string[]>([]);
  const [query,setQuery]=useState("");
  const [selectedEventId,setSelectedEventId]=useState<string|null>(null);
  const severityClass=(v:string)=>v==="بحرانی"?"critical":v==="بالا"?"high":v==="متوسط"?"medium":"info";
  const normalizedQuery=query.trim().toLocaleLowerCase("fa-IR");
  const filtered=events.filter(e=>(level==="همه"||String(e.severity).trim()===level)&&(!normalizedQuery||[e.date,e.time,e.equipment,e.type,e.title,e.detail,e.action].some(v=>String(v).toLocaleLowerCase("fa-IR").includes(normalizedQuery))));
  const openCount=events.filter(e=>!acknowledged.includes(e.id)).length;
  return <section className="panel event-center-panel">
    <div className="event-center-head"><div><span className="event-center-kicker">مرکز پایش رخدادها</span><h3>رویدادها و هشدارها</h3><p>با انتخاب هر سطح، فقط همان هشدارها نمایش داده می‌شوند. برای باز کردن گزارش، روی دکمه مشاهده گزارش بزنید.</p></div><div className="event-total"><b>{openCount.toLocaleString("fa-IR")}</b><small>هشدار باز از {events.length.toLocaleString("fa-IR")}</small></div></div>
    <div className="event-summary" role="group" aria-label="فیلتر سطح هشدار">
      {["بحرانی","بالا","متوسط","اطلاع"].map(s=><button type="button" key={s} aria-pressed={level===s} className={"event-summary-chip "+severityClass(s)+(level===s?" selected":"")} onClick={()=>{setLevel(s);setSelectedEventId(null);}}><i/>{s}<b>{events.filter(e=>String(e.severity).trim()===s).length.toLocaleString("fa-IR")}</b></button>)}
      <button type="button" aria-pressed={level==="همه"} className={"event-summary-chip all-events-chip"+(level==="همه"?" selected":"")} onClick={()=>{setLevel("همه");setSelectedEventId(null);}}>همه</button>
    </div>
    <div className="event-tools"><input aria-label="جست‌وجوی رخداد" value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجو در تجهیز، عنوان یا شرح رخداد…"/><button type="button" onClick={()=>{setLevel("همه");setQuery("");setSelectedEventId(null);}}>پاک‌کردن فیلترها</button></div>
    <div className="event-filter-status" aria-live="polite">{level==="همه"?"نمایش همه سطوح":`فقط هشدارهای سطح «${level}»`} • ${filtered.length.toLocaleString("fa-IR")} مورد</div>
    <div className="event-card-list">{filtered.map(e=><article className={"event-card "+severityClass(e.severity)} key={e.id}>
      <div className="event-card-trigger" role="button" tabIndex={0} aria-expanded={selectedEventId===e.id} onClick={()=>setSelectedEventId(current=>current===e.id?null:e.id)} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();setSelectedEventId(current=>current===e.id?null:e.id);}}}>
        <span className="event-card-time"><b>{e.time}</b><small>{e.date}</small></span>
        <span className="event-card-main"><b>{e.title}</b><small>{e.equipment} <i>•</i> {e.type}</small></span>
        <span className={"event-severity "+severityClass(e.severity)}>{e.severity}</span>
        <button type="button" className="event-open-report" aria-expanded={selectedEventId===e.id} onClick={event=>{event.stopPropagation();setSelectedEventId(current=>current===e.id?null:e.id);}}>{selectedEventId===e.id?"بستن گزارش":"مشاهده گزارش"} <b>{selectedEventId===e.id?"⌃":"⌄"}</b></button>
      </div>
      {selectedEventId===e.id&&<div className="event-inline-report">
        <div className="event-report-meta"><span>{e.date} • {e.time}</span><span>{e.equipment}</span><span className={"event-severity "+severityClass(e.severity)}>{e.severity}</span></div>
        <div className="event-report-section"><b>شرح رویداد</b><p>{e.detail}</p></div>
        <div className="event-report-section"><b>اقدام پیشنهادی</b><p>{e.action}</p></div>
        <footer><small>{acknowledged.includes(e.id)?"تأییدشده در این نشست":"باز • داده شبیه‌سازی‌شده"}</small><div>
          <button type="button" className="event-ack-button" onClick={()=>setAcknowledged(prev=>prev.includes(e.id)?prev.filter(id=>id!==e.id):[...prev,e.id])}>{acknowledged.includes(e.id)?"بازگشایی هشدار":"تأیید و بستن پیگیری"}</button>
          <button type="button" className="event-equipment-button" onClick={()=>onOpenEquipment(e.equipment)}>مشاهده صفحه تجهیز ←</button>
        </div></footer>
      </div>}
    </article>)}{!filtered.length&&<div className="event-empty">موردی با این فیلتر پیدا نشد. سطح هشدار یا عبارت جست‌وجو را تغییر دهید.</div>}</div>
    <div className="event-center-foot">وضعیت تأیید فقط در حافظه همین نشست نگهداری می‌شود و تأیید رسمی یا گردش‌کار سازمانی نیست. رویدادها نمونه‌اند؛ سطح هشدار و اقدام‌ها در اتصال واقعی باید از آستانه‌های تأییدشده کارخانه تغذیه شوند.</div>
  </section>;
}


function MonthlyDowntimeRegister({events,onOpenEquipment}:{events:typeof monthlyDowntimeEvents;onOpenEquipment:(name:string)=>void}) {
  const [status,setStatus]=useState("همه");
  const [query,setQuery]=useState("");
  const [expanded,setExpanded]=useState<string|null>(null);
  const filtered=events.filter(e=>(status==="همه"||e.status===status)&&(!query||[e.id,e.equipment,e.category,e.cause,e.area,e.action].some(v=>v.toLocaleLowerCase("fa-IR").includes(query.toLocaleLowerCase("fa-IR")))));
  const totalMinutes=filtered.reduce((sum,e)=>sum+e.durationMinutes,0);
  const lost=filtered.reduce((sum,e)=>sum+e.lostProductionTons,0);
  return <section className="panel downtime-register-panel">
    <div className="downtime-register-head"><div><span className="event-center-kicker">ثبت و پیگیری توقف</span><h3>دفتر ثبت توقفات</h3><p>هر توقف یک پرونده مستقل دارد؛ جزئیات علت، اثر تولید و اقدام اصلاحی در همان کارت قابل مشاهده است.</p></div><span className="downtime-record-count">{filtered.length.toLocaleString("fa-IR")} <small>از {events.length.toLocaleString("fa-IR")} رکورد</small></span></div>
    <div className="downtime-register-kpis"><article><small>مدت توقف در فهرست</small><b>{(totalMinutes/60).toFixed(1).replace(".", "٫")} <i>ساعت</i></b></article><article><small>تولید ازدست‌رفته</small><b>{lost.toLocaleString("fa-IR")} <i>تن</i></b></article><article><small>نیازمند پیگیری</small><b>{filtered.filter(e=>e.status!=="رفع شده").length.toLocaleString("fa-IR")}</b></article></div>
    <div className="downtime-register-tools"><input aria-label="جست‌وجوی توقف" value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجوی تجهیز، علت یا شناسه توقف…"/><div>{["همه","در حال پیگیری","رفع شده"].map(s=><button type="button" key={s} className={status===s?"active":""} onClick={()=>setStatus(s)}>{s}</button>)}</div></div>
    <div className="downtime-record-list">{filtered.map(e=><article className={"downtime-record-card "+(e.status==="رفع شده"?"closed":"open")} key={e.id}>
      <button type="button" className="downtime-record-main" aria-expanded={expanded===e.id} onClick={()=>setExpanded(expanded===e.id?null:e.id)}>
        <span className="downtime-record-date"><b>{e.dateLabel}</b><small>{e.startTime} • {e.area}</small></span>
        <span className="downtime-record-equipment"><b>{e.equipment}</b><small>{e.category} • {e.id}</small></span>
        <span className="downtime-record-impact"><b>{e.durationMinutes.toLocaleString("fa-IR")} دقیقه</b><small>{e.lostProductionTons.toLocaleString("fa-IR")} تن اثر تولیدی</small></span>
        <span className={"downtime-record-status "+(e.status==="رفع شده"?"closed":"open")}>{e.status}</span><span className="downtime-record-chevron">{expanded===e.id?"−":"+"}</span>
      </button>
      {expanded===e.id&&<div className="downtime-record-details"><div><small>علت ثبت‌شده</small><p>{e.cause}</p></div><div><small>اقدام اصلاحی / پیگیری</small><p>{e.action}</p></div><footer style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}><span>شناسه: {e.id} • مدت: {e.durationMinutes.toLocaleString("fa-IR")} دقیقه • اثر: {e.lostProductionTons.toLocaleString("fa-IR")} تن</span><button type="button" onClick={()=>onOpenEquipment(e.equipment)} style={{border:"1px solid #47718c",background:"#18364c",color:"#eaf4fb",borderRadius:8,padding:"7px 11px",font:"inherit",cursor:"pointer"}}>مشاهده صفحه تجهیز ←</button></footer></div>}
    </article>)}{!filtered.length&&<div className="event-empty">توقفی با این شرایط پیدا نشد.</div>}</div>
    <div className="event-center-foot">اطلاعات دفتر ثبت توقفات در این صفحه شبیه‌سازی‌شده است و برای ثبت رسمی باید به گردش‌کار تأیید شیفت و تعمیرات متصل شود.</div>
  </section>;
}


export default function Dashboard() {
  const [isAuthenticated,setIsAuthenticated] = useState(false);
  const [authReady,setAuthReady] = useState(false);
  const [loginUsername,setLoginUsername] = useState("");
  const [loginPassword,setLoginPassword] = useState("");
  const [loginError,setLoginError] = useState("");
  const [sessionUser,setSessionUser] = useState("مدیر سامانه");
  const [sessionPlantIds,setSessionPlantIds] = useState<string[]>(["*"]);
  const [sessionPermissions,setSessionPermissions] = useState<Permission[]>(roleDefinitions[0].permissions);
  useEffect(()=>{
    const saved=localStorage.getItem("cementiq-demo-session");
    if(saved){
      try{
        const session=JSON.parse(saved) as {userId?:string};
        const adminRaw=localStorage.getItem("cement-intelligence-demo-admin-v1");
        const adminData=adminRaw?JSON.parse(adminRaw) as {users?:AdminUser[];permissions?:Record<string,Permission[]>}:{};
        const accounts=Array.isArray(adminData.users)?adminData.users:demoUsers;
        const user=accounts.find(item=>item.id===session.userId&&item.status==="فعال");
        if(user&&Array.isArray(user.plantIds)&&user.plantIds.length){
          const permissions=adminData.permissions?.[user.id]??roleDefinitions.find(item=>item.id===user.role)?.permissions??[];
          setIsAuthenticated(true);setSessionUser(user.name);setSelectedRole(user.role);setSessionPlantIds(user.plantIds);setSessionPermissions(permissions);
          const firstAllowed=user.plantIds.includes("*")?plantRegistry[0].id:user.plantIds[0];
          if(!canAccessPlant(user.plantIds,plantId))setPlantId(firstAllowed);
        }else localStorage.removeItem("cementiq-demo-session");
      }catch{localStorage.removeItem("cementiq-demo-session");}
    }
    const savedView=sessionStorage.getItem("cementiq-return-view");
    if(savedView){
      try{
        const view=JSON.parse(savedView) as {active?:string;startDay?:number;endDay?:number;period?:string;selectedDay?:number|null;plantId?:string};
        if(view.active)setActive(view.active);
        if(typeof view.startDay==="number")setStartDay(view.startDay);
        if(typeof view.endDay==="number")setEndDay(view.endDay);
        if(view.period)setPeriod(view.period);
        if(view.selectedDay===null||typeof view.selectedDay==="number")setSelectedDay(view.selectedDay);
        if(view.plantId)setPlantId(view.plantId);
      }catch{sessionStorage.removeItem("cementiq-return-view");}
      sessionStorage.removeItem("cementiq-return-view");
    }else{
      const savedActive=sessionStorage.getItem("orbita-active-view");
      if(savedActive)setActive(savedActive);
    }
    setAuthReady(true);
  },[]);
  const [active, setActive] = useState("نمای کلی");
  const [monitoringFullscreen,setMonitoringFullscreen] = useState(false);
  useEffect(()=>{
    if(active!=="مانیتورینگ" && document.fullscreenElement?.classList.contains("monitoring-tv-shell")){
      document.exitFullscreen().catch(error=>console.error("Fullscreen cleanup failed:",error));
    }
  },[active]);
  useEffect(()=>{
    const syncFullscreen=()=>setMonitoringFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange",syncFullscreen);
    syncFullscreen();
    return()=>document.removeEventListener("fullscreenchange",syncFullscreen);
  },[]);
  // Keep the current dashboard section across browser refreshes in this tab.
  useEffect(()=>{
    if(!authReady)return;
    try{sessionStorage.setItem("orbita-active-view",active);}catch{}
  },[active,authReady]);
  const [monitorClock,setMonitorClock] = useState("--:--:--");
  useEffect(()=>{const update=()=>setMonitorClock(new Date().toLocaleTimeString("fa-IR"));update();const timer=window.setInterval(update,1000);return()=>window.clearInterval(timer);},[]);
  const [selectedKpi,setSelectedKpi] = useState<KpiKey|null>(null);
  const [previousActive,setPreviousActive] = useState("نمای کلی");
  const [selectedDay,setSelectedDay] = useState<number|null>(null);
  const [period, setPeriod] = useState("۳۰ روز اخیر");
  const [startDay,setStartDay] = useState(1);
  const [endDay,setEndDay] = useState(30);
  const [previousStartDay,setPreviousStartDay] = useState(1);
  const [previousEndDay,setPreviousEndDay] = useState(30);
  const [previousPeriod,setPreviousPeriod] = useState("۳۰ روز اخیر");
  const [calendarOpen,setCalendarOpen] = useState(false);
  const [calendarFirstPick,setCalendarFirstPick] = useState(true);
  const [plantId, setPlantId] = useState("plant-demo-central");
  const [selectedRole,setSelectedRole] = useState<AccessRole>("platform_admin");
  const activePlant = getPlantById(plantId);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState(false);
  const [notificationsOpen,setNotificationsOpen] = useState(false);
  const [readNotifications,setReadNotifications] = useState<string[]>([]);
  const notificationItems = [
    ...simulatedAlarms.map(a=>({id:a.id,equipment:a.equipment,title:a.signal.includes("دمای")?"افزایش دمای تجهیز":a.signal.includes("ارتعاش")?"هشدار ارتعاش":"هشدار عملیاتی",detail:a.signal,time:a.time,severity:a.severity,status:a.state,kind:a.signal.includes("دمای")?"temperature":"alarm"})),
    ...equipmentStates.filter(e=>e.state==="stopped"||e.state==="maintenance").map((e,i)=>({id:"STATE-"+i,equipment:e.name,title:e.state==="stopped"?"توقف تجهیز":"تجهیز در وضعیت تعمیرات",detail:e.detail,time:"وضعیت ثبت‌شده در داده نمونه",severity:e.state==="stopped"?"بالا":"متوسط",status:"نیازمند بررسی",kind:"stopped"}))
  ];
  const unreadCount=notificationItems.filter(n=>!readNotifications.includes(n.id)).length;
  const [selectedProcess, setSelectedProcess] = useState("سنگ‌شکن");

  const router = useRouter();
  useEffect(()=>{
    if(!canAccessSection(selectedRole,active,sessionPermissions)){
      setActive("نمای کلی");
      setSelectedKpi(null);
      setMenuOpen(false);
    }
  },[active,selectedRole]);
  useEffect(()=>{
    if(!isAuthenticated||!sessionPlantIds.length)return;
    if(!canAccessPlant(sessionPlantIds,plantId)){
      const fallback=sessionPlantIds.includes("*")?plantRegistry[0].id:sessionPlantIds[0];
      if(fallback)setPlantId(fallback);
    }
  },[isAuthenticated,sessionPlantIds,plantId]);
  const openEquipmentFromRecord = (name:string) => { const value=name.toLocaleLowerCase("fa-IR"); const target=value.includes("آسیاب مواد")?"آسیاب مواد":value.includes("آسیاب سیمان")||value.includes("سپراتور")?"آسیاب سیمان":value.includes("پیش‌گرمکن")?"پیش‌گرمکن":value.includes("فن")||value.includes("کوره")?"کوره دوار":value.includes("خنک‌کن")?"خنک‌کن کلینکر":value.includes("سنگ‌شکن")||value.includes("نوار")||value.includes("انتقال")?"سنگ‌شکن":value.includes("سیلو")||value.includes("بارگیری")?"سیلو و بارگیری":"سنگ‌شکن"; openEquipment(target); };
  const openEquipment = (name: string) => {
    setSelectedProcess(name);
    sessionStorage.setItem("cementiq-return-view",JSON.stringify({active,startDay,endDay,period,selectedDay,plantId}));
    const slugs: Record<string,string> = {"سنگ‌شکن":"crusher","آسیاب مواد":"raw-mill","پیش‌گرمکن":"preheater","کوره دوار":"rotary-kiln","خنک‌کن کلینکر":"clinker-cooler","آسیاب سیمان":"cement-mill","سیلو و بارگیری":"silos-loading"};
    router.push(`/equipment/${slugs[name] ?? "crusher"}`);
  };
  const processInfo: Record<string, {desc:string; metrics:string[]}> = {
    "سنگ‌شکن": {desc:"خردایش اولیه مواد معدنی و آماده‌سازی خوراک سالن اختلاط.",metrics:["ظرفیت ورودی: ۴۲۰ تن/ساعت","وضعیت: در حال کار","شاخص پایش: جریان موتور و تناژ نوار"]},
    "آسیاب مواد": {desc:"آسیاب و همگن‌سازی مواد خام برای تأمین خوراک یکنواخت کوره.",metrics:["توان مصرفی: ۲٫۴ مگاوات","وضعیت: متوقف در رویداد نمونه روز ۱۹","شاخص پایش: دما، ارتعاش و توان"]},
    "پیش‌گرمکن": {desc:"بازیابی حرارت گازهای خروجی و گرم‌کردن تدریجی خوراک کوره.",metrics:["دمای خروجی: ۸۶۰°C","وضعیت: پایدار","شاخص پایش: دما و افت فشار"]},
    "کوره دوار": {desc:"پخت مواد خام و تولید کلینکر؛ مهم‌ترین بخش حرارتی خط.",metrics:["دمای پخت: ۱,۴۵۰°C","وضعیت: در حال کار","شاخص پایش: دمای زون‌ها و دور کوره"]},
    "خنک‌کن کلینکر": {desc:"کاهش دمای کلینکر و بازیابی بخشی از حرارت فرایند.",metrics:["دمای خروجی: ۹۵°C","وضعیت: در حال کار","شاخص پایش: دمای خروجی و فشار فن"]},
    "آسیاب سیمان": {desc:"آسیاب کلینکر به همراه افزودنی‌ها و تولید سیمان نهایی.",metrics:["توان مصرفی: ۳٫۱ مگاوات","وضعیت: توقف حفاظتی نمونه در روز ۱۲","شاخص پایش: بلین، دما، ارتعاش و توان"]},
    "سیلو و بارگیری": {desc:"ذخیره‌سازی سیمان و ارسال محصول فله یا پاکتی.",metrics:["ظرفیت ارسال: ۱۸۰ تن/ساعت","وضعیت: آماده‌به‌کار","شاخص پایش: سطح سیلو و باسکول"]}
  };



const timelineTemplates = [
  {time:"۰۱:۲۰",equipment:"سنگ‌شکن",type:"پایش فرایند",severity:"اطلاع",title:"ثبت نوسان کوتاه‌مدت خوراک ورودی",detail:"دبی خوراک برای چند دقیقه از میانگین شیفت فاصله گرفت و سپس به محدوده معمول برگشت.",action:"روند باسکول و ثبت اپراتور شیفت بازبینی شود."},
  {time:"۰۳:۴۵",equipment:"آسیاب مواد",type:"هشدار مکانیکی",severity:"بالا",title:"افزایش ارتعاش یاتاقان",detail:"شاخص ارتعاش در سناریوی نمونه از حد هشدار عبور کرد؛ علت قطعی مشخص نیست.",action:"روند ارتعاش و دمای یاتاقان توسط تعمیرات بررسی شود."},
  {time:"۰۶:۱۰",equipment:"پیش‌گرمکن",type:"هشدار فرایندی",severity:"متوسط",title:"تغییر افت فشار مرحله دوم",detail:"افت فشار نسبت به میانگین چند ساعت قبل افزایش نشان داد.",action:"فشار، نرخ خوراک و وضعیت ابزار دقیق با هم مقایسه شوند."},
  {time:"۰۸:۳۰",equipment:"کوره دوار",type:"پایش حرارتی",severity:"اطلاع",title:"ثبت نوسان دمای ناحیه پخت",detail:"نوسان محدود دما در داده نمایشی ثبت شد و نیازمند بررسی روند است.",action:"روند دمای زون‌ها و خوراک ورودی مرور شود."},
  {time:"۱۰:۱۵",equipment:"خنک‌کن کلینکر",type:"هشدار انرژی",severity:"متوسط",title:"افزایش بار فن خنک‌کن",detail:"بار یکی از فن‌ها در سناریوی آزمایشی بالاتر از میانگین ثبت شد.",action:"جریان موتور و فشار هوای خنک‌کن بررسی شود."},
  {time:"۱۲:۴۰",equipment:"آسیاب سیمان",type:"هشدار کیفیت",severity:"بالا",title:"افت موقت شاخص نرمی سیمان",detail:"نتیجه نمونه آزمایشگاهی از محدوده هدف نمونه فاصله گرفته است.",action:"نتیجه LIMS، نرخ خوراک و تنظیمات فرایندی با مسئول کیفیت تطبیق داده شود."},
  {time:"۱۴:۰۰",equipment:"سیلو و بارگیری",type:"عملیات ارسال",severity:"اطلاع",title:"افزایش صف بارگیری",detail:"زمان انتظار خودروها نسبت به برنامه شیفت بیشتر ثبت شد.",action:"برنامه ورود ناوگان و ظرفیت باسکول بازبینی شود."},
  {time:"۱۶:۲۵",equipment:"نوار انتقال مواد",type:"هشدار تجهیز",severity:"متوسط",title:"ثبت هشدار انحراف نوار",detail:"سیگنال انحراف نوار در داده نمونه فعال شد.",action:"سوابق سوئیچ انحراف و بازدید ایمن مسیر توسط مسئول شیفت بررسی شود."},
  {time:"۱۸:۱۰",equipment:"آسیاب مواد",type:"نگهداری و تعمیرات",severity:"اطلاع",title:"انجام بازدید برنامه‌ای",detail:"بازدید دوره‌ای و ثبت وضعیت روانکاری در سناریوی نمونه انجام شد.",action:"چک‌لیست PM و اقلام مصرفی در دستورکار ثبت شوند."},
  {time:"۲۱:۵۰",equipment:"فن ID کوره",type:"هشدار برق",severity:"بحرانی",title:"ثبت تریپ حفاظتی درایو",detail:"رویداد حفاظتی در داده شبیه‌سازی‌شده ثبت شده و علت نهایی نیازمند بررسی تخصصی است.",action:"گزارش خطای درایو و کیفیت تغذیه توسط برق صنعتی مجاز بررسی شود؛ راه‌اندازی فقط طبق مجوز و رویه کارخانه."}
];
const monthlyTimeline = monthlyPlantData.map((day,index)=>{
  const template=timelineTemplates[(index*7+Math.floor(index/3))%timelineTemplates.length];
  const severity = index===5||index===17||index===27 ? "بحرانی" : index===2||index===11||index===22 ? "بالا" : template.severity;
  return {id:"EVT-"+String(day.day).padStart(2,"0"),date:day.dateLabel,...template,severity};
});





function MonthlyOperations({ startDay, endDay }: {startDay:number;endDay:number}) {
  const selectedPlantData = monthlyPlantData.filter(d=>d.day>=startDay && d.day<=endDay);
  if(active==="جزئیات روزانه"){
    const dayRecord=selectedDay===null?undefined:monthlyPlantData.find(item=>item.day===selectedDay);
    if(!dayRecord)return <section className="monthly-section"><div className="panel"><h3>اطلاعات روز انتخاب‌شده در دسترس نیست</h3><button className="text-btn" onClick={()=>setActive(previousActive)}>بازگشت به {previousActive}</button></div></section>;
    const dayStops=monthlyDowntimeEvents.filter(event=>event.dateLabel===dayRecord.dateLabel);
    const stopMinutes=dayStops.reduce((sum,event)=>sum+event.durationMinutes,0);
    return <section className="monthly-section">
      <div className="section-title"><div><h2>پرونده روزانه تولید • {dayRecord.dateLabel}</h2><small>جزئیات شاخص‌های تولید، انرژی، کیفیت، آمادگی و توقفات همان روز</small></div><button className="text-btn" onClick={()=>setActive(previousActive)}>بازگشت به {previousActive}</button></div>
      <div className="monthly-kpis">
        <article><small>تولید واقعی</small><b>{dayRecord.productionTons.toLocaleString("fa-IR")} تن</b><span>هدف: {dayRecord.targetTons.toLocaleString("fa-IR")} تن</span></article>
        <article><small>تحقق برنامه</small><b>{(dayRecord.productionTons/dayRecord.targetTons*100).toFixed(1).replace(".", "٫")}٪</b><span>نسبت تولید واقعی به هدف</span></article>
        <article><small>تولید کلینکر</small><b>{dayRecord.clinkerTons.toLocaleString("fa-IR")} تن</b><span>ثبت روزانه نمونه</span></article>
        <article><small>مصرف ویژه برق</small><b>{dayRecord.electricityKwhPerTon.toLocaleString("fa-IR")} kWh/t</b><span>برق کل: {dayRecord.electricityKwh.toLocaleString("fa-IR")} kWh</span></article>
      </div>
      <div className="monthly-kpis">
        <article><small>آمادگی تجهیزات</small><b>{dayRecord.availabilityPct.toLocaleString("fa-IR")}٪</b><span>شاخص روزانه</span></article>
        <article><small>کیفیت محصول</small><b>{dayRecord.qualityPassPct.toLocaleString("fa-IR")}٪</b><span>نرخ انطباق نمونه</span></article>
        <article><small>توقف ثبت‌شده</small><b>{stopMinutes.toLocaleString("fa-IR")} دقیقه</b><span>{dayStops.length.toLocaleString("fa-IR")} رویداد ثبت‌شده</span></article>
        <article><small>انحراف تولید از هدف</small><b>{(dayRecord.productionTons-dayRecord.targetTons).toLocaleString("fa-IR")} تن</b><span>مثبت یعنی بالاتر از برنامه</span></article>
      </div>
      <section className="panel"><div className="panel-heading"><div><h3>رویدادهای توقف این روز</h3><small>رویدادهای دارای تاریخ منطبق</small></div><span className="demo-tag">داده نمونه</span></div>
        {dayStops.length?<div className="downtime-table"><div className="downtime-row downtime-head"><span>تجهیز</span><span>علت / دسته</span><span>مدت</span><span>اثر تولید</span></div>{dayStops.map((event,index)=><div className="downtime-row" key={index}><b>{event.equipment}</b><span>{event.category}</span><span>{event.durationMinutes.toLocaleString("fa-IR")} دقیقه</span><span>{event.lostProductionTons.toLocaleString("fa-IR")} تن</span></div>)}</div>:<div className="manager-note">برای این روز رویداد توقفی با تاریخ منطبق ثبت نشده است.</div>}
      </section>
      <div className="manager-note">این پرونده از داده‌های شبیه‌سازی‌شده ساخته شده و جایگزین گزارش رسمی شیفت، لاگ PLC یا تأیید آزمایشگاه نیست.</div>
    </section>;
  }
  const totalProduction = selectedPlantData.reduce((sum, day) => sum + day.productionTons, 0);
  const totalDowntime = selectedPlantData.reduce((sum, day) => sum + day.downtimeMinutes, 0);
  const avgEnergy = selectedPlantData.reduce((sum, day) => sum + day.electricityKwhPerTon, 0) / selectedPlantData.length;
  const maxEnergy = Math.max(...selectedPlantData.map(day => day.electricityKwhPerTon));
  if (active === "کاربران و دسترسی") return <AdminConsole selectedPlantId={plantId} selectedRole={selectedRole} sessionPermissions={sessionPermissions} onRoleChange={setSelectedRole} />;
  return <section className="monthly-section">
    <div className="section-title"><div><h2>گزارش مدیریتی ۳۰ روز اخیر</h2><small>عملکرد تولید، انرژی، توقفات و نگهداری تجهیزات</small></div><span className="demo-tag">۳۰ روز داده شبیه‌سازی‌شده</span></div>
    <div className="monthly-kpis">
      <article><small>تولید ماه</small><b>{totalProduction.toLocaleString("fa-IR")} <i>تن</i></b><span>مجموع ۳۰ روز</span></article>
      <article><small>میانگین مصرف ویژه برق</small><b>{avgEnergy.toFixed(1).replace(".", "٫")} <i>kWh/t</i></b><span>حد هشدار نمونه: ۱۰۲</span></article>
      <article><small>بیشترین مصرف ویژه</small><b>{maxEnergy.toLocaleString("fa-IR")} <i>kWh/t</i></b><span>نیازمند بررسی علت</span></article>
      <article><small>مجموع توقف ثبت‌شده</small><b>{(totalDowntime/60).toFixed(1).replace(".", "٫")} <i>ساعت</i></b><span>{monthlyDowntimeEvents.length.toLocaleString("fa-IR")} رویداد ثبت‌شده</span></article>
    </div>
    <section className="panel month-chart-panel"><div className="panel-heading"><div><h3>روند تولید روزانه در ماه</h3><small>ستون‌ها تولید واقعی؛ خط افقی راهنمای هدف روزانه است</small></div><span className="chart-legend"><i/> تولید واقعی</span></div>
      <InteractiveBarChart compact onPointOpen={point=>{if(point.day!==undefined){setPreviousActive(active);setPreviousStartDay(startDay);setPreviousEndDay(endDay);setPreviousPeriod(period);setSelectedDay(point.day);setStartDay(point.day);setEndDay(point.day);setPeriod("روز انتخاب‌شده");setActive("جزئیات روزانه");}}} points={selectedPlantData.map(day=>({day:day.day,label:day.dateLabel,value:day.productionTons,unit:"تن",target:day.targetTons,detail:`تاریخ: ${day.dateLabel} • تحقق برنامه: ${(day.productionTons/day.targetTons*100).toFixed(1).replace(".", "٫")}٪ • کلینکر: ${day.clinkerTons.toLocaleString("fa-IR")} تن • مصرف ویژه برق: ${day.electricityKwhPerTon.toLocaleString("fa-IR")} kWh/t • توقف: ${day.downtimeMinutes.toLocaleString("fa-IR")} دقیقه • آمادگی: ${day.availabilityPct.toLocaleString("fa-IR")}٪ • کیفیت: ${day.qualityPassPct.toLocaleString("fa-IR")}٪`}))} title="تولید روزانه"/>
    </section>
    <div className="monthly-lower">
      <section className="panel"><div className="panel-heading"><div><h3>تحلیل هوشمند علت‌های احتمالی</h3><small>استنتاج قابل‌توضیح از داده‌های نمونه؛ نه تشخیص قطعی</small></div><span className="ai-tag">AI • آزمایشی</span></div>
        {aiDiagnosticCases.map((c,i)=><details className="diagnostic-card" key={c.equipment} open={i===0}><summary><b>{c.equipment}</b><span>اطمینان: {c.confidence}</span></summary><div><small>شواهد داده‌ای</small><p>{c.evidence}</p><small>علت‌های محتمل</small><p>{c.likelyCause}</p><small>پیشنهاد بررسی</small><p>{c.recommendation}</p><em>{c.safety}</em></div></details>)}
      </section>
    </div>
<div className="manager-note"><b>توضیح داده:</b> تمام اعداد، آستانه‌ها، هشدارها و تحلیل‌ها ساختگی‌اند و فقط برای نمایش عملکرد سامانه استفاده می‌شوند. در اتصال واقعی، آستانه‌ها باید با مهندسی کارخانه و داده معتبر کالیبره شوند.</div>
  </section>;
}


  if(!authReady) return null;
  if(!isAuthenticated) return <main dir="rtl" style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"radial-gradient(circle at 15% 15%,#183b55 0,transparent 35%),linear-gradient(145deg,#071421,#0d2032 55%,#102b40)",color:"#e8f1f7",fontFamily:"inherit"}}>
    <section style={{width:"min(100%,440px)",padding:32,border:"1px solid #29465e",borderRadius:22,background:"rgba(12,30,46,.94)",boxShadow:"0 24px 80px rgba(0,0,0,.35)"}}>
      <div style={{display:"flex",alignItems:"center",gap:13,marginBottom:30}}>
        <div className="brand-mark orbita-mark" style={{width:52,height:52,borderRadius:15}}><Orbit size={29}/></div>
        <div><div style={{fontSize:23,fontWeight:900,letterSpacing:1}}>ORBITA</div><div style={{fontSize:10,letterSpacing:2,color:"#91a9bc"}}>One Platform. Total Visibility.</div></div>
      </div>
      <div style={{marginBottom:24}}><div style={{fontSize:22,fontWeight:800,marginBottom:7}}>ورود به سامانه</div><div style={{fontSize:13,color:"#9db2c3",lineHeight:1.9}}>برای مشاهده داشبورد، نام کاربری و رمز عبور خود را وارد کنید.</div></div>
      <form onSubmit={event=>{event.preventDefault();if(!loginUsername.trim()||!loginPassword.trim()){setLoginError("نام کاربری و رمز عبور را وارد کنید.");return;}const lookup=loginUsername.trim().toLocaleLowerCase("fa-IR");let adminData:{users?:AdminUser[];permissions?:Record<string,Permission[]>}={};try{const raw=localStorage.getItem("cement-intelligence-demo-admin-v1");if(raw)adminData=JSON.parse(raw);}catch{/* ignore invalid demo user store */}const accounts=Array.isArray(adminData.users)?adminData.users:demoUsers;const user=accounts.find(item=>item.status==="فعال"&&[item.id,item.email,item.name].some(value=>value.toLocaleLowerCase("fa-IR")===lookup));if(!user){setLoginError("کاربر فعال پیدا نشد. ابتدا کاربر را در پنل مدیریت فعال کنید و سپس با شناسه، ایمیل یا نام او وارد شوید.");return;}const permissions=adminData.permissions?.[user.id]??roleDefinitions.find(item=>item.id===user.role)?.permissions??[];const session={userId:user.id};localStorage.setItem("cementiq-demo-session",JSON.stringify(session));setSessionUser(user.name);setSelectedRole(user.role);setSessionPlantIds(user.plantIds);setSessionPermissions(permissions);if(!user.plantIds.includes("*")&&!canAccessPlant(user.plantIds,plantId))setPlantId(user.plantIds[0]);setIsAuthenticated(true);setLoginError("");}}>
        <label style={{display:"block",fontSize:12,color:"#c5d3df",marginBottom:8}}>نام کاربری</label>
        <input autoComplete="username" value={loginUsername} onChange={event=>setLoginUsername(event.target.value)} placeholder="نام کاربری" style={{width:"100%",boxSizing:"border-box",padding:"13px 14px",borderRadius:11,border:"1px solid #35536b",background:"#0a1a29",color:"#eef5fa",outline:"none",marginBottom:18}}/>
        <label style={{display:"block",fontSize:12,color:"#c5d3df",marginBottom:8}}>رمز عبور</label>
        <input type="password" autoComplete="current-password" value={loginPassword} onChange={event=>setLoginPassword(event.target.value)} placeholder="رمز عبور" style={{width:"100%",boxSizing:"border-box",padding:"13px 14px",borderRadius:11,border:"1px solid #35536b",background:"#0a1a29",color:"#eef5fa",outline:"none",marginBottom:12}}/>
        {loginError&&<div role="alert" style={{fontSize:12,color:"#ff9a91",marginBottom:12}}>{loginError}</div>}
        <button type="submit" style={{width:"100%",border:0,borderRadius:11,padding:"14px 16px",fontWeight:800,fontSize:14,color:"#17283a",background:"linear-gradient(90deg,#d9944d,#f0bc78)",cursor:"pointer"}}>ورود به داشبورد</button>
      </form>
      <div style={{marginTop:22,padding:13,borderRadius:10,background:"rgba(231,164,92,.08)",border:"1px solid rgba(231,164,92,.24)",fontSize:11,color:"#d7c3a9",lineHeight:1.9}}>نسخه نمایشی: این فرم فعلاً فقط ظاهر و جریان ورود را شبیه‌سازی می‌کند؛ هر نام کاربری و رمز غیرخالی پذیرفته می‌شود و هنوز احراز هویت امن سمت سرور فعال نیست.</div>
      <div style={{textAlign:"center",fontSize:10,color:"#6f879b",marginTop:20}}>© ۲۰۲۶ ORBITA</div>
    </section>
  </main>;
  if(active==="مانیتورینگ") {
    const productionPct=Math.min(100,Math.max(0,latestDemoDay.productionTons/latestDemoDay.targetTons*100));
    const openAlarms=simulatedAlarms.filter(a=>a.state==="در حال بررسی").slice(0,4);
    return <main className="monitoring-tv-shell" dir="rtl">
      <header className="monitoring-tv-header">
        <div className="monitoring-tv-brand"><span className="brand-mark orbita-mark"><Orbit size={23}/></span><div><b>ORBITA</b><small>MONITORING CENTER</small></div></div>
        <div className="monitoring-tv-title"><span className="monitoring-live"><i/> پایش مدیریتی کارخانه</span><h1>مرکز مانیتورینگ</h1></div>
        <div className="monitoring-tv-time"><Clock3 size={18}/><b>{monitorClock}</b><small>زمان سیستم</small></div>
        <button type="button" className="monitoring-tv-fullscreen" aria-label={monitoringFullscreen?"خروج از تمام‌صفحه":"نمایش تمام‌صفحه"} title={monitoringFullscreen?"خروج از تمام‌صفحه":"نمایش تمام‌صفحه"} onClick={async()=>{try{if(!document.fullscreenElement){const monitor=document.querySelector(".monitoring-tv-shell");if(monitor)await monitor.requestFullscreen();}else{await document.exitFullscreen();}}catch(error){console.error("Fullscreen unavailable:",error);}}}>{monitoringFullscreen?<Minimize2 size={18}/>:<Maximize2 size={18}/>}</button>
        <button className="monitoring-tv-exit" onClick={async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();}catch(error){console.error("Fullscreen exit failed:",error);}finally{setActive("نمای کلی");}}}><LayoutDashboard size={16}/> بازگشت به داشبورد</button>
      </header>
      <section className="monitoring-tv-workspace">
        <div className="monitoring-tv-factory">
          <Factory3D monitoringMode equipmentStates={equipmentStates.map(item=>({name:item.name,state:item.state,label:item.label}))} selected={selectedProcess} onSelect={setSelectedProcess} onOpenEquipment={()=>{}} onOpenStatus={()=>{}}/>
        </div>
        <aside className="monitoring-tv-left-column">
          <div className="monitoring-production-card">
            <div className="monitoring-tv-section-head"><div><b>تولید امروز</b><small>مقایسه تولید با تارگت روزانه</small></div><span className="demo-tag">امروز</span></div>
            <div className="monitoring-production-content">
              <div className="monitoring-production-donut" style={{background:`conic-gradient(#27d7a0 0 ${productionPct}%,#334b60 ${productionPct}% 100%)`}}>
                <div><b>{demoFmt(productionPct,1)}٪</b><small>تحقق هدف</small></div>
              </div>
              <div className="monitoring-production-values">
                <div><span><i className="production-legend-actual"/> تولید ثبت‌شده</span><b>{demoFmt(latestDemoDay.productionTons)} <small>تن</small></b></div>
                <div><span><i className="production-legend-target"/> تارگت امروز</span><b>{demoFmt(latestDemoDay.targetTons)} <small>تن</small></b></div>
                <div className="production-gap"><span>فاصله تا هدف</span><b>{demoFmt(Math.max(0,latestDemoDay.targetTons-latestDemoDay.productionTons))} تن</b></div>
              </div>
            </div>
          </div>
          <section className="monitoring-tv-daily monitoring-tv-summary-square">
            <div className="monitoring-tv-section-head"><div><b>خلاصه عملکرد امروز</b><small>شاخص‌های کلیدی عملیات</small></div></div>
            <div className="monitoring-tv-daily-grid">
              <div><span>تولید کلینکر</span><b>{demoFmt(latestDemoDay.clinkerTons)} تن</b></div>
              <div><span>انرژی مصرفی</span><b>{demoFmt(latestDemoDay.electricityKwh)} kWh</b></div>
              <div><span>مصرف ویژه برق</span><b>{demoFmt(latestDemoDay.electricityKwhPerTon,1)} kWh/t</b></div>
              <div><span>آمادگی تجهیزات</span><b>{demoFmt(latestDemoDay.availabilityPct,1)}٪</b></div>
              <div><span>انطباق کیفیت</span><b>{demoFmt(latestDemoDay.qualityPassPct,1)}٪</b></div>
              <div><span>مدت توقف</span><b>{demoFmt(latestDemoDay.downtimeMinutes)} دقیقه</b></div>
            </div>
          </section>
        </aside>
      </section>
      <section className="monitoring-tv-alerts">
        <div className="monitoring-tv-alerts-heading"><div><b><AlertTriangle size={17}/> هشدارهای مدیریتی</b><small>موارد حساس و نیازمند اقدام</small></div><span className="alert-count">{simulatedAlarms.filter(a=>a.state==="در حال بررسی").length} هشدار باز</span></div>
        <div className="monitoring-tv-alert-list">
          {openAlarms.map(alarm=><article className={alarm.severity==="بحرانی"?"monitoring-alert alert-critical":"monitoring-alert alert-warning"} key={alarm.id}>
            <span className="monitor-alert-icon"><AlertTriangle size={16}/></span><div><b>{alarm.equipment} • <span className={`monitor-severity-text ${alarm.severity==="بالا"?"high":alarm.severity==="متوسط"?"medium":alarm.severity==="بحرانی"?"critical":""}`}>{alarm.severity}</span></b><small>{alarm.signal}</small><time>{alarm.time}</time></div>
          </article>)}
          {openAlarms.length===0&&<div className="monitoring-alert-empty">در حال حاضر هشدار بازی ثبت نشده است.</div>}
        </div>
      </section>
      <footer className="monitoring-tv-footer"><span><i className="node-green"/> در حال کار</span><span><i className="node-yellow"/> تعمیرات</span><span><i className="node-red"/> متوقف</span><span className="monitoring-tv-data-note">داده‌های این نسخه نمایشی هستند؛ اتصال زنده PLC/SCADA هنوز برقرار نشده است.</span><b>One Platform. Total Visibility.</b></footer>
    </main>;
  }
  return <main className="app-shell">
    {menuOpen && <button type="button" className="sidebar-backdrop" aria-label="بستن منوی کناری" onClick={() => setMenuOpen(false)}/>}
    <aside className={menuOpen ? "sidebar open" : "sidebar"}>
      <div className="brand">
        <div className="brand-mark orbita-mark"><Orbit size={24} /></div>
        <div><strong>ORBITA</strong><small>One Platform. Total Visibility.</small></div>
        <button className="close-menu" onClick={() => setMenuOpen(false)} aria-label="بستن منو"><X size={18}/></button>
      </div>
      
      <div className="nav-caption">فضای کاری</div>
      <nav>{navItems.filter(({label})=>canAccessSection(selectedRole,label,sessionPermissions)).map(({label, icon: Icon}) => <button key={label} onClick={() => {setPreviousActive(active);setActive(label);setMenuOpen(false);}} className={active === label ? "nav-item selected" : "nav-item"}><Icon size={18}/><span>{label}</span>{label === "توقفات" && <b className="nav-count">۳</b>}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="secure-box"><ShieldCheck size={18}/><div><b>حالت نمایشی</b><small>اتصال واقعی کارخانه فعال نیست</small></div></div>
        {canAccessSection(selectedRole,"تنظیمات سامانه",sessionPermissions)&&<button className={active === "تنظیمات سامانه" ? "nav-item selected" : "nav-item"} onClick={() => {setActive("تنظیمات سامانه");setMenuOpen(false);}}><Settings2 size={18}/><span>تنظیمات سامانه</span></button>}
        <div className="profile"><div className="avatar">مد</div><div><b>{sessionUser}</b><small>نشست نمایشی</small></div><button type="button" aria-label="خروج از سامانه" title="خروج" onClick={()=>{localStorage.removeItem("cementiq-demo-session");setIsAuthenticated(false);setLoginPassword("");setLoginUsername("");setSessionPlantIds([]);setSessionPermissions([]);setSelectedRole("viewer");setPlantId(plantRegistry[0].id);setActive("نمای کلی");}} style={{background:"transparent",border:0,color:"#a9bac8",cursor:"pointer",padding:6}}><X size={18}/></button></div>
      </div>
    </aside>

    <section className="main-area">
      <header className="topbar">
        <div className="top-right"><div className="topbar-brand"><span className="brand-mark orbita-mark"><Orbit size={19}/></span><strong>ORBITA</strong></div><button className="icon-btn mobile-menu" onClick={() => setMenuOpen(value => !value)} aria-label="منو" aria-expanded={menuOpen}><Menu/></button><div className="breadcrumb">سامانه هوشمند <span>/</span> <b>{active}</b></div></div>
        <div className="top-left"><label aria-label="کارخانه فعال" style={{display:"flex",alignItems:"center",gap:8,padding:"7px 11px",border:"1px solid #38516a",borderRadius:10,background:"#102235",color:"#dce8f1",fontSize:12}}><Factory size={16}/><span style={{color:"#9fb1c2"}}>کارخانه</span><select aria-label="انتخاب کارخانه" value={plantId} onChange={(event)=>{const next=event.target.value;if(canAccessPlant(sessionPlantIds,next))setPlantId(next);}} style={{maxWidth:170,background:"transparent",color:"inherit",border:0,fontWeight:700,fontSize:12,outline:"none",cursor:"pointer"}}>{plantRegistry.filter(item=>canAccessPlant(sessionPlantIds,item.id)).map(item=><option key={item.id} value={item.id} style={{color:"#17212b"}}>{item.name}</option>)}</select></label><div className="live-status"><i/> نمایش داده‌های آزمایشی</div><div className="notification-wrapper">
            <button className="icon-btn notification-trigger" onClick={() => setNotificationsOpen(!notificationsOpen)} aria-label="اعلان‌ها" aria-expanded={notificationsOpen}><Bell size={19}/>{unreadCount>0&&<i className="notification-dot"/>}{unreadCount>0&&<span className="notification-badge">{unreadCount.toLocaleString("fa-IR")}</span>}</button>
            {notificationsOpen&&<div className="notification-popover" dir="rtl">
              <div className="notification-popover-head"><div><b>مرکز اعلان‌ها</b><small>{unreadCount.toLocaleString("fa-IR")} اعلان خوانده‌نشده</small></div><button onClick={()=>setReadNotifications(notificationItems.map(n=>n.id))}>خواندن همه</button></div>
              <div className="notification-list">{notificationItems.map(n=>{const read=readNotifications.includes(n.id);return <button key={n.id} className={read?"notification-row read":"notification-row unread"} onClick={()=>setReadNotifications(prev=>prev.includes(n.id)?prev:[...prev,n.id])}>
                <span className={"notification-kind "+(n.kind==="temperature"?"temperature":n.kind==="stopped"?"stopped":"alarm")}>{n.kind==="temperature"?<Thermometer size={17}/>:n.kind==="stopped"?<AlertTriangle size={17}/>:<Activity size={17}/>}</span>
                <span className="notification-copy"><b>{n.title} • {n.equipment}</b><small>{n.detail}</small><time>{n.time} • {n.status}</time></span>
                {!read&&<i className="notification-unread-dot"/>}
              </button>})}</div>
              <div className="notification-popover-foot">این اعلان‌ها از داده‌های شبیه‌سازی‌شده ساخته شده‌اند؛ اعلان زنده پس از اتصال به PLC/SCADA فعال می‌شود.</div>
            </div>}
          </div><button className="icon-btn" aria-label="جستجو"><Search size={19}/></button><div className="top-date"><CalendarDays size={16}/> بازه انتخاب‌شده: {period}</div></div>
      </header>

      <div className="content" data-active={active}>
        <div className="page-heading">
          <div><div className="eyebrow">داشبورد مدیریتی <span>•</span> نسخه آزمایشی</div><h1>{active === "نمای کلی" ? "نمای کلی عملکرد کارخانه" : active}</h1><p>وضعیت لحظه‌ای تولید، انرژی و عملکرد تجهیزات را در یک نگاه بررسی کنید.</p></div>
          <div className="heading-actions"><button type="button" className="outline-btn monitoring-open-btn" onClick={()=>{setActive("مانیتورینگ");setMenuOpen(false);setCalendarOpen(false);}}><Monitor size={16}/> مانیتورینگ</button><div className="jalali-range-picker">
            <button className="period-control" onClick={()=>setCalendarOpen(!calendarOpen)}><CalendarDays size={16}/><span>{jalaliSampleDates[startDay-1]} تا {jalaliSampleDates[endDay-1]}</span><ChevronDown size={15}/></button>
            {calendarOpen && <div className="jalali-calendar">
              <div className="jalali-calendar-head"><b>تقویم شمسی • ۳۰ روز اخیر</b><button onClick={()=>{setStartDay(1);setEndDay(30);setCalendarFirstPick(true);setPeriod("۳۰ روز اخیر");}}>بازنشانی</button></div>
              <div className="jalali-calendar-hint">{calendarFirstPick?"روز شروع بازه را انتخاب کن":"حالا روز پایان بازه را انتخاب کن"}</div>
              <div className="jalali-calendar-grid">{jalaliSampleDates.map((date,i)=>{const day=i+1;const selected=day===startDay||day===endDay;const inRange=day>startDay&&day<endDay;return <button key={date} className={selected?"selected":inRange?"in-range":""} title={date} onClick={()=>{if(calendarFirstPick){setStartDay(day);setEndDay(day);setCalendarFirstPick(false);}else{if(day<startDay){setEndDay(startDay);setStartDay(day);}else{setEndDay(day);}setCalendarFirstPick(true);setPeriod("بازه سفارشی");setCalendarOpen(false);}}}>{day.toLocaleString("fa-IR")}</button>})}</div>
              <div className="jalali-calendar-foot"><span>شروع: {jalaliSampleDates[startDay-1]}</span><span>پایان: {jalaliSampleDates[endDay-1]}</span></div>
            </div>}
          </div><button type="button" className="primary-btn" aria-label="رفتن به مرکز گزارش‌های عملکرد" onClick={() => {setCalendarOpen(false);setActive("گزارش‌ها");setNotice(false);setMenuOpen(false);}} style={{position:"relative",zIndex:3,pointerEvents:"auto"}}> <Activity size={16}/> گزارش عملکرد</button></div>
        </div>

        <div className="demo-banner"><span className="demo-icon"><CircleHelp size={17}/></span><span><b>داده‌های نمایشی</b> — اعداد این نسخه آزمایشی هستند و هنوز به تجهیزات واقعی کارخانه متصل نشده‌اند.</span><button onClick={() => setNotice(false)} aria-label="بستن"><X size={16}/></button></div>

        {active === "مانیتورینگ" ? <section className="monitoring-page">
          <div className="monitoring-head panel">
            <div><span className="monitoring-live"><i/> صفحه پایش مدیریتی</span><h2>مرکز مانیتورینگ ORBITA</h2><p>نمای یکپارچه وضعیت عملیات، تولید، انرژی و هشدارهای مجموعه</p></div>
            <div className="monitoring-clock"><Clock3 size={18}/><b>{monitorClock}</b><small>ساعت سیستم • به‌روزرسانی ساعت</small></div>
          </div>
          <div className="monitoring-kpis">
            <article className="monitoring-kpi"><span><Factory size={17}/> تولید روزانه</span><b>{demoFmt(latestDemoDay.productionTons)} <small>تن</small></b><em>هدف: {demoFmt(latestDemoDay.targetTons)} تن</em></article>
            <article className="monitoring-kpi"><span><Activity size={17}/> تحقق برنامه</span><b>{demoFmt(latestDemoDay.productionTons/latestDemoDay.targetTons*100,1)} <small>٪</small></b><div className="monitoring-progress"><i style={{width:Math.min(100,latestDemoDay.productionTons/latestDemoDay.targetTons*100)+"%"}}/></div></article>
            <article className="monitoring-kpi"><span><Zap size={17}/> مصرف ویژه برق</span><b>{demoFmt(latestDemoDay.electricityKwhPerTon,1)} <small>kWh/t</small></b><em>شاخص روزانه</em></article>
            <article className="monitoring-kpi"><span><Gauge size={17}/> آمادگی تجهیزات</span><b>{demoFmt(latestDemoDay.availabilityPct,1)} <small>٪</small></b><em>شاخص روزانه</em></article>
            <article className="monitoring-kpi"><span><ShieldCheck size={17}/> انطباق کیفیت</span><b>{demoFmt(latestDemoDay.qualityPassPct,1)} <small>٪</small></b><em>نتیجه نمونه روزانه</em></article>
            <article className="monitoring-kpi"><span><AlertTriangle size={17}/> هشدارهای باز</span><b>{simulatedAlarms.filter(a=>a.state==="در حال بررسی").length.toLocaleString("fa-IR")} <small>مورد</small></b><em>{equipmentStates.filter(e=>e.state==="stopped").length.toLocaleString("fa-IR")} تجهیز متوقف</em></article>
          </div>
          <div className="monitoring-layout">
            <section className="panel monitoring-schematic">
              <div className="panel-heading"><div><h3>شماتیک وضعیت واحدهای شرکت</h3><small>برای مشاهده جزئیات، هر واحد را انتخاب کنید</small></div><span className="demo-tag">نمای شماتیک</span></div>
              <div className="monitoring-flow">{equipmentStates.map((item,index)=><div className="monitoring-node-wrap" key={item.name}>
                <button type="button" className={selectedProcess===item.name?"monitoring-node selected":"monitoring-node"} onClick={()=>setSelectedProcess(item.name)}>
                  <i className={item.state==="running"?"node-green":item.state==="stopped"?"node-red":item.state==="maintenance"?"node-yellow":"node-gray"}/>
                  <b>{item.name}</b><small>{item.label}</small>
                </button>{index<equipmentStates.length-1&&<span className="monitoring-arrow">←</span>}
              </div>)}</div>
              <div className="monitoring-selection"><b>واحد انتخاب‌شده: {selectedProcess}</b><span>{equipmentStates.find(e=>e.name===selectedProcess)?.detail??"برای این واحد جزئیات ثبت نشده است."}</span><button type="button" className="text-btn" onClick={()=>{setActive("وضعیت کارخانه");setMenuOpen(false);}}>رفتن به جزئیات وضعیت کارخانه ←</button></div>
              <div className="monitoring-legend"><span><i className="node-green"/> در حال کار</span><span><i className="node-yellow"/> تعمیرات</span><span><i className="node-red"/> متوقف</span></div>
            </section>
            <section className="panel monitoring-alerts">
              <div className="panel-heading"><div><h3>هشدارهای نیازمند پیگیری</h3><small>موارد باز در داده‌های نمونه</small></div><span className="alert-count">{simulatedAlarms.filter(a=>a.state==="در حال بررسی").length} باز</span></div>
              {simulatedAlarms.filter(a=>a.state==="در حال بررسی").slice(0,4).map(alarm=><div className="monitoring-alert" key={alarm.id}><span className={alarm.severity==="بحرانی"?"monitor-alert-danger":"monitor-alert-warn"}><AlertTriangle size={15}/></span><div><b>{alarm.equipment} • <span className={`monitor-severity-text ${alarm.severity==="بالا"?"high":alarm.severity==="متوسط"?"medium":alarm.severity==="بحرانی"?"critical":""}`}>{alarm.severity}</span></b><small>{alarm.signal}</small><time>{alarm.time} • {alarm.state}</time></div></div>)}
            </section>
          </div>
          <section className="panel monitoring-daily">
            <div className="panel-heading"><div><h3>خلاصه عملکرد روزانه</h3><small>مقایسه شاخص‌های اصلی با هدف یا محدوده نمونه</small></div><span className="demo-tag">گزارش روزانه</span></div>
            <div className="monitoring-daily-grid">
              <div><span>تولید کلینکر</span><b>{demoFmt(latestDemoDay.clinkerTons)} تن</b><small>برآورد ثبت‌شده روزانه</small></div>
              <div><span>انرژی مصرفی کل</span><b>{demoFmt(latestDemoDay.electricityKwh)} kWh</b><small>مصرف کل روزانه</small></div>
              <div><span>مدت توقف</span><b>{demoFmt(latestDemoDay.downtimeMinutes)} دقیقه</b><small>توقف ثبت‌شده روزانه</small></div>
              <div><span>تجهیزات در حال کار</span><b>{equipmentStates.filter(e=>e.state==="running").length.toLocaleString("fa-IR")} از {equipmentStates.length.toLocaleString("fa-IR")}</b><small>وضعیت فعلی نمونه</small></div>
            </div>
          </section>
          <div className="monitoring-disclaimer">توجه: این صفحه در حال حاضر با داده‌های نمایشی پروژه کار می‌کند. ساعت سیستم به‌روز می‌شود، اما شاخص‌ها و وضعیت تجهیزات هنوز زنده و متصل به PLC/SCADA نیستند؛ پس از اتصال منابع واقعی، همین صفحه به مانیتورینگ عملیاتی تبدیل خواهد شد.</div>
        </section> : active === "نمای کلی" ? <section className="panel process-panel"><div className="panel-heading"><div><h3>نمای پانورامای هوشمند کارخانه سیمان</h3><small>برای مشاهده اطلاعات هر بخش، روی آن کلیک کنید</small></div><span className="demo-tag">نمای تصویری دوبعدی</span></div><div className="factory-schematic-wrap">
  <div className="schematic-toolbar"><span><i className="schematic-live-dot"/> پایش تصویری خط تولید</span><small>انتخاب هر واحد با کلیک روی کارت اطلاعات</small></div>
  <Factory3D equipmentStates={equipmentStates.map(item=>({name:item.name,state:item.state,label:item.label}))} selected={selectedProcess} selectedDetails={<> <div className="process-detail"><div><span className="detail-kicker">اطلاعات بخش انتخاب‌شده</span><h4>{selectedProcess}</h4><p>{processInfo[selectedProcess].desc}</p></div><div className="process-metrics">{processInfo[selectedProcess].metrics.map(x=><span key={x}>{x}</span>)}</div></div>{equipmentLifecycle.filter(item=>item.equipment===selectedProcess).map(item=><div className="equipment-lifecycle" key={item.workOrder}><div className="lifecycle-head"><b>تاریخچه وضعیت تجهیز</b><span className={`lifecycle-state ${item.status}`}>{item.statusLabel}</span></div><div className="lifecycle-meta"><span>آخرین تغییر: {item.lastChange}</span><span>توقف ماه: {item.downtimeHoursThisMonth.toLocaleString("fa-IR")} ساعت</span><span>دستورکار: {item.workOrder}</span><span>مسئول پیگیری: {item.responsibleTeam}</span></div><div className="lifecycle-timeline">{item.history.map(event=><div className="lifecycle-event" key={event.time}><i/><div><b>{event.event}</b><time>{event.time}</time><p>{event.detail}</p></div></div>)}</div></div>)} </>} onSelect={setSelectedProcess} onOpenEquipment={openEquipment} onOpenStatus={()=>{setActive("وضعیت کارخانه");setMenuOpen(false);}}/>
  
</div><div className="process-legend"><span><i className="legend-green"/> در حال کار</span><span><i className="legend-red"/> متوقف</span><span><i className="legend-orange"/> تعمیرات</span></div><div className="process-note">رنگ تجهیز وضعیت ثبت‌شده در سناریوی نمونه را نشان می‌دهد. زمان‌ها و وضعیت‌ها واقعی نیستند و هنوز به PLC/SCADA متصل نشده‌اند.</div></section> : active === "گزارش برای دکتر عبیات" ? null : <ModuleWorkspace active={active} startDay={startDay} endDay={endDay} selectedPlantId={plantId} selectedRole={selectedRole} sessionPermissions={sessionPermissions} onRoleChange={setSelectedRole} selectedDay={selectedDay} onBack={()=>{setActive(previousActive);setStartDay(previousStartDay);setEndDay(previousEndDay);setPeriod(previousPeriod);}} onOpenEquipment={openEquipmentFromRecord} events={monthlyTimeline} onOpenDay={day=>{setPreviousActive(active);setPreviousStartDay(startDay);setPreviousEndDay(endDay);setPreviousPeriod(period);setSelectedDay(day);setStartDay(day);setEndDay(day);setPeriod("روز انتخاب‌شده");setActive("جزئیات روزانه");}} />}
        {(selectedRole === "platform_admin" || selectedRole === "plant_manager") && <div className="overview-only">
        <ExecutiveManagementPanel data={monthlyPlantData.filter(day=>day.day>=startDay&&day.day<=endDay)}/>
        <LiveLinesPanel />
        <div className="section-title"><div><h2>شاخص‌های کلیدی عملکرد</h2><small>خلاصه وضعیت کارخانه در بازه انتخاب‌شده</small></div><button className="text-btn" onClick={()=>setActive("گزارش‌ها")}>مشاهده همه شاخص‌ها <ArrowDownLeft size={15}/></button></div>
        <div className="kpi-grid">
          <article className="kpi-card" role="button" tabIndex={0} aria-label="جزئیات تولید روزانه" onClick={()=>setSelectedKpi("production")} onKeyDown={e=>e.key==="Enter"&&setSelectedKpi("production")}><div className="kpi-top"><span className="kpi-icon orange"><Factory size={19}/></span><span className="trend positive"><ArrowUpLeft size={14}/> {demoFmt(productionChange,1)}٪</span></div><div className="kpi-label">تولید روز نمونه • روز {demoFmt(latestDemoDay.day)}</div><div className="kpi-value">{demoFmt(latestDemoDay.productionTons)} <small>تن</small></div><div className="kpi-foot"><span>هدف روزانه: {demoFmt(latestDemoDay.targetTons)} تن</span><div className="progress"><i style={{width:`${Math.min(100,latestDemoDay.productionTons/latestDemoDay.targetTons*100)}%`}}/></div></div><Sparkline values={productionTrend} color="#f29a4a"/></article>
          <article className="kpi-card" role="button" tabIndex={0} aria-label="جزئیات مصرف ویژه برق" onClick={()=>setSelectedKpi("energy")} onKeyDown={e=>e.key==="Enter"&&setSelectedKpi("energy")}><div className="kpi-top"><span className="kpi-icon blue"><Zap size={19}/></span><span className="trend positive"><ArrowDownLeft size={14}/> {demoFmt(Math.abs(energyChange),1)}٪</span></div><div className="kpi-label">مصرف ویژه برق</div><div className="kpi-value">{demoFmt(latestDemoDay.electricityKwhPerTon,1)} <small>kWh/t</small></div><div className="kpi-foot"><span>هدف نمونه: حداکثر ۹۵</span><div className="progress blue-progress"><i style={{width:`${Math.min(100,latestDemoDay.electricityKwhPerTon/110*100)}%`}}/></div></div><Sparkline values={energyTrend} color="#5aa9e6"/></article>
          <article className="kpi-card" role="button" tabIndex={0} aria-label="جزئیات آمادگی تجهیزات" onClick={()=>setSelectedKpi("availability")} onKeyDown={e=>e.key==="Enter"&&setSelectedKpi("availability")}><div className="kpi-top"><span className="kpi-icon green"><Gauge size={19}/></span><span className="trend positive"><ArrowUpLeft size={14}/> {demoFmt(availabilityChange,1)}٪</span></div><div className="kpi-label">آمادگی تجهیزات (Availability)</div><div className="kpi-value">{demoFmt(latestDemoDay.availabilityPct,1)} <small>٪</small></div><div className="kpi-foot"><span>هدف نمونه: ۹۰٪</span><div className="progress green-progress"><i style={{width:`${Math.min(100,latestDemoDay.availabilityPct)}%`}}/></div></div><Sparkline values={availabilityTrend} color="#43bf91"/></article>
          <article className="kpi-card" role="button" tabIndex={0} aria-label="جزئیات تولید کلینکر" onClick={()=>setSelectedKpi("clinker")} onKeyDown={e=>e.key==="Enter"&&setSelectedKpi("clinker")}><div className="kpi-top"><span className="kpi-icon purple"><Package size={19}/></span><span className="trend positive"><ArrowUpLeft size={14}/> {demoFmt(clinkerChange,1)}٪</span></div><div className="kpi-label">تولید کلینکر</div><div className="kpi-value">{demoFmt(latestDemoDay.clinkerTons)} <small>تن</small></div><div className="kpi-foot"><span>هدف روزانه: {demoFmt(Math.round(latestDemoDay.targetTons*0.765))} تن</span><div className="progress purple-progress"><i style={{width:`${Math.min(100,latestDemoDay.clinkerTons/(latestDemoDay.targetTons*0.765)*100)}%`}}/></div></div><Sparkline values={clinkerTrend} color="#a58be8"/></article>
        </div>
        <div className="middle-grid">
          <section className="panel production-panel"><div className="panel-heading"><div><h3>روند تولید سیمان</h3><small>میزان تولید در ساعات شبانه‌روز</small></div><div className="legend"><i/> تولید واقعی <i className="legend-muted"/> ظرفیت برنامه‌ریزی</div><button className="dots"><MoreHorizontal/></button></div><div className="chart-summary"><strong>{demoFmt(latestDemoDay.productionTons)} <small>تن</small></strong><span className="trend positive">{demoFmt(productionChange,1)}٪ نسبت به روز قبل</span></div><ProductionChart total={latestDemoDay.productionTons} target={latestDemoDay.targetTons}/><div className="chart-foot"><span>واحد اندازه‌گیری: تن • مجموع ۱۲ بازه = تولید روزانه</span><span>روز {demoFmt(latestDemoDay.day)} در سناریوی نمونه</span></div></section>
          <section className="panel energy-panel"><div className="panel-heading"><div><h3>وضعیت مصرف انرژی</h3><small>مصرف برق به تفکیک بخش</small></div><button className="dots"><MoreHorizontal/></button></div><div className="energy-total"><strong>{demoFmt(latestDemoDay.electricityKwh)}</strong><small>کیلووات ساعت</small><span className="trend positive"><ArrowDownLeft size={14}/> {demoFmt(Math.abs(energyChange),1)}٪ مصرف ویژه کمتر از روز قبل</span></div><InteractiveBarChart compact title="سهم مصرف برق به تفکیک بخش" points={[{label:"آسیاب مواد",value:38,unit:"٪",detail:`سهم نمونه ۳۸٪ از کل برق؛ حدود ${demoFmt(latestDemoDay.electricityKwh*0.38)} kWh.`},{label:"کوره",value:32,unit:"٪",detail:`سهم نمونه ۳۲٪ از کل برق؛ حدود ${demoFmt(latestDemoDay.electricityKwh*0.32)} kWh.`},{label:"آسیاب سیمان",value:21,unit:"٪",detail:`سهم نمونه ۲۱٪ از کل برق؛ حدود ${demoFmt(latestDemoDay.electricityKwh*0.21)} kWh.`},{label:"سایر بخش‌ها",value:9,unit:"٪",detail:`سهم نمونه ۹٪ از کل برق؛ حدود ${demoFmt(latestDemoDay.electricityKwh*0.09)} kWh.`}]}/></section>
        </div>

        <div className="bottom-grid">
          <section className="panel equipment-panel"><div className="panel-heading"><div><h3>وضعیت تجهیزات کلیدی</h3><small>وضعیت تجهیزات در سناریوی شبیه‌سازی‌شده</small></div><button type="button" className="text-btn" aria-label="مشاهده جزئیات همه تجهیزات" onClick={()=>{setActive("تجهیزات");setMenuOpen(false);setSelectedProcess("سنگ‌شکن");}}>جزئیات تجهیزات <ArrowDownLeft size={14}/></button></div><div className="equipment-table"><div className="table-row table-head"><span>تجهیز</span><span>وضعیت</span><span>بار عملیاتی</span><span>دمای کاری</span></div><div className="table-row equipment-row-interactive" role="button" tabIndex={0} aria-label="مشاهده جزئیات آسیاب مواد ۱" onClick={()=>openEquipment("آسیاب مواد")} onKeyDown={e=>e.key==="Enter"&&openEquipment("آسیاب مواد")}><b><span className="machine-icon"><Waves size={16}/></span> آسیاب مواد ۱</b><span className="status stopped"><i/> متوقف</span><span>۰٪</span><span>—</span></div><div className="table-row equipment-row-interactive" role="button" tabIndex={0} aria-label="مشاهده جزئیات کوره دوار" onClick={()=>openEquipment("کوره دوار")} onKeyDown={e=>e.key==="Enter"&&openEquipment("کوره دوار")}><b><span className="machine-icon"><Thermometer size={16}/></span> کوره دوار</b><span className="status running"><i/> در حال کار</span><span>۹۲٪</span><span>۸۶۵°C</span></div><div className="table-row equipment-row-interactive" role="button" tabIndex={0} aria-label="مشاهده جزئیات آسیاب سیمان ۲" onClick={()=>openEquipment("آسیاب سیمان")} onKeyDown={e=>e.key==="Enter"&&openEquipment("آسیاب سیمان")}><b><span className="machine-icon"><Bolt size={16}/></span> آسیاب سیمان ۲</b><span className="status stopped"><i/> متوقف</span><span>۰٪</span><span>—</span></div><div className="table-row equipment-row-interactive" role="button" tabIndex={0} aria-label="مشاهده جزئیات فن ID کوره" onClick={()=>openEquipment("کوره دوار")} onKeyDown={e=>e.key==="Enter"&&openEquipment("کوره دوار")}><b><span className="machine-icon"><Activity size={16}/></span> فن ID کوره</b><span className="status running"><i/> در حال کار</span><span>۶۹٪</span><span>۶۴°C</span></div></div></section>
          
        </div>
        <section className="panel" style={{marginTop:16,padding:16}}>
          <div className="panel-heading"><div><h3>وضعیت انبار و محصول آماده ارسال</h3><small>موجودی مواد اولیه، موجودی محصول نهایی و برنامه بارگیری امروز</small></div></div>
          <RawMaterialDashboard />
          <ProductInventoryDashboard plantId={plantId} compact onOpen={()=>setActive("محصولات و موجودی محصول")} />
        </section>
        <ShipmentOverview plantId={plantId} onOpen={()=>setActive("بارگیری و ارسال")} />
        <MonthlyOperations startDay={startDay} endDay={endDay} />

        <div className="overview-only">
          <EventAlertCenter events={monthlyTimeline} onOpenEquipment={openEquipmentFromRecord} />
          <MonthlyDowntimeRegister events={monthlyDowntimeEvents} onOpenEquipment={openEquipmentFromRecord} />
        </div>
        </div>}
        {active==="جزئیات روزانه" ? <MonthlyOperations startDay={startDay} endDay={endDay} /> : null}
        <footer className="footer"><span>© ۲۰۲۶ ORBITA — سامانه هوشمند مدیریت و پایش سازمان</span><span>One Platform. Total Visibility.</span><span><i/> تمام داده‌ها در این نسخه آزمایشی هستند</span></footer>
      </div>
    </section>
    {selectedKpi && <KpiDetailPanel metric={selectedKpi} onClose={()=>setSelectedKpi(null)} onOpenDay={day=>{setSelectedKpi(null);setPreviousActive(active);setPreviousStartDay(startDay);setPreviousEndDay(endDay);setPreviousPeriod(period);setSelectedDay(day);setStartDay(day);setEndDay(day);setPeriod("روز انتخاب‌شده");setActive("جزئیات روزانه");}} />}
    {notice && <div className="toast"><CheckCircle2 size={18}/> این بخش در نسخه نمایشی آماده‌سازی شده است.<button onClick={() => setNotice(false)}><X size={15}/></button></div>}
  </main>;
}