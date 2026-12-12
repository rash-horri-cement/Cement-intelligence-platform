"use client";

type Equipment = { name: string; state: string; label: string };
type Props = { equipmentStates: Equipment[]; selected: string; onSelect: (name: string) => void };

const equipmentVisuals = [
  { key: "سنگ‌شکن", title: "سنگ‌شکن", value: "98%", line1: "72 t/h", line2: "42 °C", x: "7%", y: "23%" },
  { key: "آسیاب مواد", title: "آسیاب مواد", value: "95%", line1: "68 t/h", line2: "42 °C", x: "22%", y: "12%" },
  { key: "پیش‌گرمکن", title: "برج پیش‌گرمکن", value: "97%", line1: "730 °C", line2: "پایداری فرایند", x: "42%", y: "11%" },
  { key: "کوره دوار", title: "کوره دوار", value: "68%", line1: "1,420 °C", line2: "نیازمند پایش", x: "58%", y: "31%" },
  { key: "خنک‌کن کلینکر", title: "خنک‌کن کلینکر", value: "92%", line1: "280 °C", line2: "آمادگی عملیاتی", x: "74%", y: "34%" },
  { key: "آسیاب سیمان", title: "آسیاب سیمان", value: "94%", line1: "72 t/h", line2: "45 °C", x: "25%", y: "68%" },
  { key: "سیلو و بارگیری", title: "بارگیری و ارسال", value: "95%", line1: "220 t/h", line2: "بارگیری فعال", x: "80%", y: "69%" }
];

function Sparkline({ color = "#11c9f5" }: { color?: string }) {
  return <svg className="factory2d-spark" viewBox="0 0 90 25" preserveAspectRatio="none" aria-hidden="true"><path d="M1 21 L10 16 L18 18 L27 10 L36 14 L45 8 L54 12 L63 5 L72 9 L81 2 L89 5" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

export default function Factory3D({ equipmentStates, selected, onSelect }: Props) {
  const factoryImageSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/photo_5832275476272058866_y.jpg`;
  const stateFor = (name: string) => equipmentStates.find(e => e.name === name);
  const stopped = equipmentStates.filter(e => e.state === "stopped").length;
  const maintenance = equipmentStates.filter(e => e.state === "maintenance").length;
  const running = equipmentStates.length - stopped - maintenance;
  const overall = stopped > 0 ? "هشدار عملیاتی" : maintenance > 0 ? "عملیات با محدودیت" : "عملیات عادی";
  return <div className="factory2d-dashboard">
    <div className="factory2d-kpis">
      <div className="factory2d-kpi"><span>🏭</span><small>تولید کل امروز</small><b>۱۲٬۴۵۰ تن</b><em>▲ ۳٫۲٪ نسبت به برنامه</em><Sparkline/></div>
      <div className="factory2d-kpi"><span>🏗️</span><small>تولید کلینکر</small><b>۷٬۸۵۰ تن</b><em>▲ ۲٫۸٪ نسبت به برنامه</em><Sparkline/></div>
      <div className="factory2d-kpi"><span>ϟ</span><small>مصرف ویژه برق</small><b>۹۲٫۵ کیلووات‌ساعت/تن</b><em>▼ ۱٫۵٪ بهتر از هدف</em><Sparkline/></div>
      <div className="factory2d-kpi"><span>⚙</span><small>آمادگی تجهیزات</small><b>۹۳٫۲٪</b><em>▲ ۰٫۶٪ نسبت به برنامه</em><Sparkline/></div>
      <div className="factory2d-kpi"><span>⚗</span><small>کیفیت محصول (C3S)</small><b>۶۴٫۸٪</b><em>▲ ۰٫۴٪ نسبت به هدف</em><Sparkline/></div>
    </div>
    <div className="factory2d-plant">
      <img src={factoryImageSrc} alt="نمای پانورامای کارخانه سیمان" />
      <div className="factory2d-image-shade"/>
      {equipmentVisuals.map((v) => {
        const state = stateFor(v.key);
        const status = state?.state ?? "running";
        const statusText = status === "stopped" ? "متوقف" : status === "maintenance" ? "تعمیرات" : "در حال کار";
        const tone = status === "stopped" ? "stopped" : status === "maintenance" ? "standby" : "running";
        return <button key={v.key} className={`factory2d-hotspot ${tone} ${selected === v.key ? "selected" : ""}`} style={{left:v.x,top:v.y}} onClick={()=>onSelect(v.key)} aria-label={`جزئیات ${v.key}`}>
          <strong><i/>{v.title}</strong><b>{v.value}</b><small>{v.line1}</small><small>{statusText} • {v.line2}</small><Sparkline color={status === "stopped" ? "#ff5966" : status === "maintenance" ? "#ffc34d" : "#10d5ff"}/>
        </button>;
      })}
      <aside className="factory2d-status">
        <b>وضعیت کارخانه</b><strong className={stopped ? "has-stop" : ""}><i/>{overall}</strong>
        <small>وضعیت لحظه‌ای واحدهای تولیدی</small>
        <div><span className="running-dot"/> در حال کار <b>{running}</b></div>
        <div><span className="standby-dot"/> آماده‌به‌کار / تعمیرات <b>{maintenance}</b></div>
        <div><span className="stopped-dot"/> متوقف <b>{stopped}</b></div>
      </aside>
    </div>
    <div className="factory2d-bottom">
      <section><b>روند تولید امروز</b><small>عملکرد واقعی ━ برنامه ┄</small><svg viewBox="0 0 300 92" preserveAspectRatio="none"><path d="M0 72 L25 57 L50 61 L75 40 L100 43 L125 29 L150 38 L175 24 L200 31 L225 18 L250 26 L275 12 L300 20" fill="none" stroke="#12d9f4" strokeWidth="2.5"/><path d="M0 66 L25 60 L50 54 L75 48 L100 42 L125 36 L150 32 L175 29 L200 27 L225 24 L250 22 L275 20 L300 18" fill="none" stroke="#22e3a1" strokeWidth="1.5" strokeDasharray="5 4"/></svg><footer>00:00　 04:00　 08:00　 12:00　 16:00　 20:00</footer></section>
      <section><b>مصرف انرژی</b><small>واقعی ━ هدف ┄</small><svg viewBox="0 0 300 92" preserveAspectRatio="none"><path d="M0 35 L25 29 L50 39 L75 31 L100 42 L125 35 L150 44 L175 29 L200 35 L225 20 L250 28 L275 17 L300 32" fill="none" stroke="#42e77b" strokeWidth="2.5"/><path d="M0 33 L300 33" stroke="#b6d84b" strokeDasharray="5 4"/></svg><footer>00:00　 04:00　 08:00　 12:00　 16:00　 20:00</footer></section>
      <section className="factory2d-gauge"><b>آمادگی تجهیزات</b><div><strong>۹۳٫۲٪</strong></div><small>هدف ۹۲٪　 <em>▲ +1.2%</em></small></section>
      <section className="factory2d-events"><b>رویدادهای اخیر</b><p><i className="stopped-dot"/> ۱۵:۳۷　 هشدار دمای کوره</p><p><i className="running-dot"/> ۱۵:۲۰　 بهبود عملکرد آسیاب مواد</p><p><i className="standby-dot"/> ۱۴:۵۰　 پایان تعمیرات آسیاب سیمان</p><p><i className="running-dot"/> ۱۴:۳۰　 عادی‌سازی بارگیری</p></section>
    </div>
    <div className="factory2d-note">نمای تصویری دوبعدی • مقادیر و رویدادها نمایشی هستند و هنوز به داده‌های واقعی کارخانه متصل نشده‌اند.</div>
  </div>;
}
