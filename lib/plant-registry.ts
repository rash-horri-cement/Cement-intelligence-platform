export type PlantLine = {
  id: string;
  name: string;
  capacityTonsPerDay: number;
  status: "running" | "maintenance" | "stopped";
  equipmentCount: number;
};

export type PlantDefinition = {
  id: string;
  name: string;
  location: string;
  timezone: string;
  demo: boolean;
  lines: PlantLine[];
};

export const plantRegistry: PlantDefinition[] = [
  {
    id: "plant-demo-central",
    name: "کارخانه سیمان نمونه",
    location: "موقعیت آزمایشی",
    timezone: "Asia/Tehran",
    demo: true,
    lines: [
      { id: "line-1", name: "خط تولید ۱", capacityTonsPerDay: 3200, status: "running", equipmentCount: 18 },
      { id: "line-2", name: "خط تولید ۲", capacityTonsPerDay: 2800, status: "maintenance", equipmentCount: 16 },
    ],
  },
  {
    id: "plant-demo-west",
    name: "کارخانه نمونه غرب",
    location: "موقعیت آزمایشی",
    timezone: "Asia/Tehran",
    demo: true,
    lines: [
      { id: "line-1", name: "خط تولید ۱", capacityTonsPerDay: 3000, status: "running", equipmentCount: 17 },
      { id: "line-2", name: "خط تولید ۲", capacityTonsPerDay: 3000, status: "stopped", equipmentCount: 17 },
    ],
  },
  {
    id: "plant-demo-south",
    name: "کارخانه نمونه جنوب",
    location: "موقعیت آزمایشی",
    timezone: "Asia/Tehran",
    demo: true,
    lines: [
      { id: "line-1", name: "خط تولید ۱", capacityTonsPerDay: 3600, status: "running", equipmentCount: 20 },
    ],
  },
];

export function getPlantById(plantId: string): PlantDefinition {
  return plantRegistry.find((plant) => plant.id === plantId) ?? plantRegistry[0];
}
