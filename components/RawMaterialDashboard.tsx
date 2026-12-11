"use client";
import {useState} from "react";

type Material={id:string;name:string;unit:string;stock:number;daily:number;minimum:number;warehouse:string};
const materials:Material[]=[
{id:"RM-01",name:"سنگ آهک",unit:"تن",stock:18400,daily:620,minimum:9000,warehouse:"دپوی روباز A"},
{id:"RM-02",name:"مارل",unit:"تن",stock:7200,daily:210,minimum:4200,warehouse:"دپوی روباز B"},
{id:"RM-03",name:"خاک رس",unit:"تن",stock:2650,daily:95,minimum:1900,warehouse:"دپوی C"},
{id:"RM-04",name:"سنگ آهن",unit:"تن",stock:860,daily:24,minimum:500,warehouse:"سوله مواد اصلاحی"},
{id:"RM-05",name:"سیلیس",unit:"تن",stock:410,daily:18,minimum:360,warehouse:"سوله مواد اصلاحی"},
{id:"RM-06",name:"گچ",unit:"تن",stock:1900,daily:72,minimum:1100,warehouse:"انبار سرپوشیده D"},
{id:"RM-07",name:"پوزولان",unit:"تن",stock:1250,daily:48,minimum:800,warehouse:"دپوی E"},
{id:"RM-08",name:"افزودنی آسیاب",unit:"تن",stock:38,daily:1.2,minimum:20,warehouse:"انبار مواد افزودنی"}
];
const fmt=(n:number)=>n.toLocaleString("fa-IR",{maximumFractionDigits:1});
export default function RawMaterialDashboard(){
 const [selected,setSelected]=useState<Material|null>(null);
 const [range,setRange]=useState(7);
 const [point,setPoint]=useState(29);
 const [lastTap,setLastTap]=useState<{i:number;t:number}|null>(null);
 const useRate=(m:Material)=>m.daily*(range===7?1.04:range===15?1:0.97);
 return <section className="panel raw-dashboard-panel">
 <div className="panel-heading"><div><h3>پایش موجودی مواد اولیه و پیش‌بینی اتمام</h3><small>هر نمودار موجودی یک ماده را نشان می‌دهد؛ برای ورود به تحلیل روی آن بزنید.</small></div><span className="demo-tag">داده نمونه</span></div>
 <div className="raw-dashboard-grid">{materials.map(m=>{const cover=m.stock/m.daily;const bars=Array.from({length:12},(_,i)=>Math.max(3,100-i*7));return <button type="button" className="raw-dashboard-card" key={m.id} onClick={()=>{setSelected(m);setRange(7);setPoint(29);}}><span className="raw-dashboard-card-head"><b>{m.name}</b><small>{m.id}</small></span><strong>{fmt(m.stock)} <i>{m.unit}</i></strong><span className="raw-dashboard-sub">مصرف روزانه: {fmt(m.daily)} تن</span><span className="raw-dashboard-bars">{bars.map((v,i)=><i key={i} style={{height:v+"%",opacity:.45+i*.045}}/>)}</span><span className="raw-dashboard-foot"><b className={cover<14?"raw-danger":"raw-good"}>{fmt(cover)} روز پوشش</b><em>مشاهده جزئیات ←</em></span></button>;})}</div>
 <div className="manager-note">داده‌ها نمایشی هستند؛ پس از اتصال انبار و حواله‌های مصرف، نمودارها و پیش‌بینی بر اساس سوابق واقعی به‌روزرسانی می‌شوند.</div>
 {selected&&<div className="kpi-detail-overlay" role="dialog" aria-modal="true" aria-label={"پیش‌بینی موجودی "+selected.name}><section className="kpi-detail-view raw-forecast-view">
 <div className="kpi-detail-header"><div><span className="detail-kicker">تحلیل موجودی و پیش‌بینی مصرف</span><h2>{selected.name}</h2><p>{selected.warehouse} • موجودی فعلی: {fmt(selected.stock)} {selected.unit}</p></div><button type="button" className="outline-btn" onClick={()=>setSelected(null)}>بازگشت به داشبورد</button></div>
 <div className="kpi-range-row"><b>مبنای مصرف</b><div className="kpi-range-buttons">{[{n:7,t:"۷ روز اخیر"},{n:15,t:"۱۵ روز اخیر"},{n:30,t:"۳۰ روز اخیر"}].map(x=><button type="button" key={x.n} className={range===x.n?"active":""} onClick={()=>{setRange(x.n);setPoint(29);}}>{x.t}</button>)}</div></div>
 <div className="kpi-detail-summary"><article><small>موجودی فعلی</small><b>{fmt(selected.stock)} <i>{selected.unit}</i></b></article><article><small>مصرف روزانه مبنا</small><b>{fmt(useRate(selected))} <i>تن/روز</i></b></article><article><small>زمان تخمینی تا اتمام</small><b>{fmt(selected.stock/useRate(selected))} <i>روز</i></b></article><article><small>زمان تا حداقل ایمن</small><b>{fmt(Math.max(0,(selected.stock-selected.minimum)/useRate(selected)))} <i>روز</i></b></article></div>
 <section className="panel kpi-detail-chart"><div className="panel-heading"><div><h3>روند پیش‌بینی موجودی روزانه</h3><small>با فرض تداوم مصرف و عدم ورود محموله جدید</small></div><span className="demo-tag">مدل تخمینی</span></div>
 <div className="raw-forecast-chart">{Array.from({length:30},(_,i)=>{const v=Math.max(0,selected.stock-useRate(selected)*i);const pct=v/selected.stock*100;return <button type="button" key={i} className={point===i?"active":""} onClick={()=>{setPoint(i);const now=Date.now();setLastTap({i,t:now});}} title={"روز "+(i+1)+" : "+fmt(v)+" تن"}><b>{fmt(v)}</b><i style={{height:Math.max(2,pct)+"%"}}/><small>{(i+1).toLocaleString("fa-IR")}</small></button>;})}</div>
 <div className="raw-forecast-selected"><b>روز {(point+1).toLocaleString("fa-IR")}</b><strong>{fmt(Math.max(0,selected.stock-useRate(selected)*point))} {selected.unit}</strong><span>موجودی پیش‌بینی‌شده پایان روز</span></div></section>
 <section className="panel raw-forecast-insight"><h3>برداشت مدیریتی</h3><p>با فرض مصرف متوسط {fmt(useRate(selected))} تن در روز، موجودی فعلی حدود {fmt(selected.stock/useRate(selected))} روز پاسخ‌گوی مصرف خواهد بود.</p><p>برای حفظ حداقل موجودی ایمن {fmt(selected.minimum)} تن، برنامه تأمین باید حداکثر تا {fmt(Math.max(0,(selected.stock-selected.minimum)/useRate(selected)))} روز آینده پیگیری شود.</p></section>
 <div className="manager-note">این پیش‌بینی نمونه است و تغییر برنامه تولید، توقف خط، محموله‌های در راه و موجودی رزروشده را لحاظ نمی‌کند.</div></section></div>}
 </section>;
}
