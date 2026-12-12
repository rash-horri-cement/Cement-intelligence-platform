"use client";
import {useMemo,useState} from "react";

type Material={id:string;name:string;unit:string;stock:number;daily:number;minimum:number;warehouse:string};
type StockDay={day:number;opening:number;incoming:number;consumption:number;closing:number};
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
const factors=[.91,.96,1.03,1.08,.97,1.12,.93,.99,1.05,.96,.89,1.09,.98,1.04,.94];
function buildHistory(m:Material):StockDay[]{
 const usage=Array.from({length:30},(_,i)=>m.daily*factors[i%factors.length]);
 const receipts=Array.from({length:30},(_,i)=>[5,14,23].includes(i+1)?m.daily*5:0);
 let stock=m.stock- receipts.reduce((a,b)=>a+b,0)+usage.reduce((a,b)=>a+b,0);
 return usage.map((consumption,i)=>{const incoming=receipts[i],opening=stock;stock=opening+incoming-consumption;return {day:i+1,opening,incoming,consumption,closing:stock};});
}
export default function RawMaterialDashboard(){
 const [selected,setSelected]=useState<Material|null>(null);
 const [range,setRange]=useState(30);
 const [point,setPoint]=useState(29);
 const [historyTab,setHistoryTab]=useState<"chart"|"records">("chart");
 const history=useMemo(()=>selected?buildHistory(selected):[],[selected]);
 const visibleHistory=history.slice(-range);
 const selectedDay=history[point]??history[history.length-1];
 const openMaterial=(m:Material)=>{setSelected(m);setRange(30);setPoint(29);setHistoryTab("chart");};
 const coverage=(m:Material)=>m.stock/m.daily;
 const level=(m:Material)=>Math.min(100,m.stock/(m.minimum*2)*100);
 const state=(m:Material)=>m.stock<m.minimum?{label:"کمتر از حد ایمن",tone:"danger"}:m.stock<m.minimum*1.25?{label:"نیازمند تأمین",tone:"warning"}:{label:"موجودی کافی",tone:"good"};
 return <section className="panel raw-dashboard-panel">
 <div className="panel-heading"><div><h3>وضعیت مواد اولیه و موجودی انبار</h3><small>نمای شماتیک انبارها؛ برای مشاهده تاریخچه و گردش موجودی هر ماده، کارت آن را انتخاب کنید.</small></div><span className="demo-tag">داده شبیه‌سازی‌شده</span></div>
 <div className="raw-dashboard-summary"><div><small>تعداد اقلام</small><b>{materials.length.toLocaleString("fa-IR")}</b></div><div><small>اقلام نیازمند تأمین</small><b>{materials.filter(m=>m.stock<m.minimum*1.25).length.toLocaleString("fa-IR")}</b></div><div><small>اقلام زیر حد ایمن</small><b>{materials.filter(m=>m.stock<m.minimum).length.toLocaleString("fa-IR")}</b></div></div>
 <div className="raw-dashboard-grid">{materials.map(m=>{const s=state(m);return <button type="button" className={"raw-dashboard-card "+s.tone} key={m.id} onClick={()=>openMaterial(m)}>
  <span className="raw-dashboard-card-head"><b>{m.name}</b><small>{m.id}</small></span>
  <span className="raw-card-warehouse">{m.warehouse}</span>
  <strong>{fmt(m.stock)} <i>{m.unit}</i></strong>
  <span className="raw-stock-level-label"><small>سطح موجودی نسبت به حد ایمن</small><b>{s.label}</b></span>
  <span className="raw-stock-level-track"><i style={{width:level(m)+"%"}}/></span>
  <span className="raw-dashboard-foot"><b className={coverage(m)<14?"raw-danger":"raw-good"}>{fmt(coverage(m))} روز پوشش مصرف</b><em>تاریخچه موجودی ←</em></span>
 </button>;})}</div>
 <div className="manager-note">موجودی‌ها و گردش روزانه فعلاً نمونه نمایشی هستند؛ پس از اتصال انبار، رسیدها و حواله‌های مصرف با اطلاعات واقعی جایگزین می‌شوند.</div>
 {selected&&<div className="kpi-detail-overlay" role="dialog" aria-modal="true" aria-label={"تاریخچه موجودی "+selected.name}><section className="kpi-detail-view raw-forecast-view raw-history-view">
  <div className="kpi-detail-header"><div><span className="detail-kicker">کارت مواد اولیه • گردش و تاریخچه انبار</span><h2>{selected.name}</h2><p>{selected.warehouse} • کد کالا: {selected.id}</p></div><button type="button" className="outline-btn" onClick={()=>setSelected(null)}>بازگشت به مواد اولیه</button></div>
  <div className="kpi-detail-summary raw-history-summary"><article><small>موجودی پایان آخرین روز</small><b>{fmt(selected.stock)} <i>{selected.unit}</i></b></article><article><small>مصرف روزانه مبنا</small><b>{fmt(selected.daily)} <i>{selected.unit}</i></b></article><article><small>حداقل موجودی ایمن</small><b>{fmt(selected.minimum)} <i>{selected.unit}</i></b></article><article><small>پوشش موجودی</small><b>{fmt(coverage(selected))} <i>روز</i></b></article></div>
  <div className="raw-history-toolbar"><div><b>تاریخچه موجودی</b><small>مانده اول دوره، ورود، مصرف و مانده پایان روز</small></div><div className="kpi-range-buttons">{[{n:7,t:"۷ روز"},{n:15,t:"۱۵ روز"},{n:30,t:"۳۰ روز"}].map(x=><button type="button" key={x.n} className={range===x.n?"active":""} onClick={()=>{setRange(x.n);setPoint(29);}}>{x.t}</button>)}</div></div>
  <div className="raw-history-tabs"><button type="button" className={historyTab==="chart"?"active":""} onClick={()=>setHistoryTab("chart")}>نمودار تغییرات موجودی</button><button type="button" className={historyTab==="records"?"active":""} onClick={()=>setHistoryTab("records")}>دفتر گردش روزانه</button></div>
  {historyTab==="chart"?<section className="panel kpi-detail-chart"><div className="panel-heading"><div><h3>روند موجودی پایان روز</h3><small>انتخاب هر ستون، جزئیات همان روز را نمایش می‌دهد.</small></div><span className="demo-tag">۳۰ روز نمونه</span></div>
   <div className="raw-forecast-chart raw-stock-history-chart">{visibleHistory.map(d=>{const idx=d.day-1;const max=Math.max(...history.map(x=>x.closing),selected.minimum)*1.08;return <button type="button" key={d.day} className={point===idx?"active":""} onClick={()=>setPoint(idx)} title={"روز "+fmt(d.day)+" • مانده "+fmt(d.closing)}><b>{fmt(d.closing)}</b><i style={{height:Math.max(3,d.closing/max*100)+"%"}}/><small>{fmt(d.day)}</small></button>;})}</div>
   <div className="raw-forecast-selected"><b>روز {fmt(selectedDay.day)}</b><strong>{fmt(selectedDay.closing)} {selected.unit}</strong><span>مانده پایان روز</span><span>ورود: {fmt(selectedDay.incoming)} {selected.unit}</span><span>مصرف: {fmt(selectedDay.consumption)} {selected.unit}</span></div>
  </section>:<section className="panel raw-stock-ledger"><div className="raw-stock-ledger-head"><b>گردش موجودی روزانه {selected.name}</b><small>مقادیر به {selected.unit}</small></div><div className="raw-stock-ledger-scroll"><table><thead><tr><th>روز</th><th>مانده اول روز</th><th>ورود به انبار</th><th>مصرف</th><th>مانده پایان روز</th></tr></thead><tbody>{visibleHistory.slice().reverse().map(d=><tr key={d.day} className={point===d.day-1?"selected":""} onClick={()=>setPoint(d.day-1)}><td>{fmt(d.day)}</td><td>{fmt(d.opening)}</td><td className="ledger-in">{d.incoming?"+ "+fmt(d.incoming):"—"}</td><td className="ledger-out">− {fmt(d.consumption)}</td><td><b>{fmt(d.closing)}</b></td></tr>)}</tbody></table></div></section>}
  <section className="panel raw-forecast-insight"><h3>وضعیت تأمین ماده</h3><p>موجودی فعلی حدود {fmt(coverage(selected))} روز مصرف را پوشش می‌دهد. حداقل موجودی ایمن {fmt(selected.minimum)} {selected.unit} است.</p><p>تاریخچه بالا ورود محموله و مصرف روزانه را جداگانه نمایش می‌دهد تا تغییر مانده انبار قابل پیگیری باشد.</p></section>
  <div className="manager-note">تمام سوابق این نسخه نمونه و شبیه‌سازی‌شده‌اند و سند واقعی رسید انبار یا حواله مصرف محسوب نمی‌شوند.</div>
 </section></div>}
 </section>;
}
