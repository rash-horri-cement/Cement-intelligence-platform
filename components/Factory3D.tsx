"use client";

type Equipment = { name: string; state: string; label: string };
type Props = { equipmentStates: Equipment[]; selected: string; onSelect: (name: string) => void };

export default function Factory3D(_props: Props) {
  return (
    <div style={{ width: "100%", maxWidth: "100%", overflow: "hidden" }}>
      <img
        src="./Futuristic%20Persian%20Cement%20Intelligence%20Dashboard%20(1).png"
        alt="داشبورد تصویری کارخانه سیمان"
        style={{ display: "block", width: "100%", height: "auto", objectFit: "contain" }}
      />
    </div>
  );
}
