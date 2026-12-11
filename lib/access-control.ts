export type AccessRole = "platform_admin" | "plant_manager" | "production_manager" | "maintenance_manager" | "quality_manager" | "viewer";
export type Permission = "manage_users" | "manage_plant" | "view_production" | "view_energy" | "manage_maintenance" | "view_quality" | "view_reports" | "manage_integrations";

export const roleDefinitions: { id: AccessRole; title: string; description: string; permissions: Permission[] }[] = [
  { id: "platform_admin", title: "مدیر سامانه", description: "مدیریت تنظیمات و دسترسی‌ها در محدوده مجاز سازمان", permissions: ["manage_users","manage_plant","view_production","view_energy","manage_maintenance","view_quality","view_reports","manage_integrations"] },
  { id: "plant_manager", title: "مدیر کارخانه", description: "مشاهده همه حوزه‌های کارخانه و مدیریت عملیات در محدوده کارخانه", permissions: ["manage_plant","view_production","view_energy","manage_maintenance","view_quality","view_reports"] },
  { id: "production_manager", title: "مدیر تولید", description: "پایش تولید، انرژی و گزارش‌های عملکرد", permissions: ["view_production","view_energy","view_reports"] },
  { id: "maintenance_manager", title: "مدیر تعمیرات", description: "پایش تجهیزات و پیگیری فعالیت‌های نگهداری", permissions: ["manage_maintenance","view_reports"] },
  { id: "quality_manager", title: "مدیر کنترل کیفیت", description: "مشاهده داده‌های کیفیت و گزارش‌های مرتبط", permissions: ["view_quality","view_reports"] },
  { id: "viewer", title: "ناظر / مشاهده‌گر", description: "دسترسی فقط‌خواندنی به گزارش‌های مجاز", permissions: ["view_reports"] },
];

export const demoUsers = [
  { id: "USR-001", name: "مدیر سامانه", email: "admin@example.invalid", role: "platform_admin" as AccessRole, plantIds: ["*"], status: "فعال" },
  { id: "USR-002", name: "مدیر کارخانه نمونه", email: "plant.manager@example.invalid", role: "plant_manager" as AccessRole, plantIds: ["plant-demo-central"], status: "فعال" },
  { id: "USR-003", name: "سرپرست تولید", email: "production@example.invalid", role: "production_manager" as AccessRole, plantIds: ["plant-demo-central","plant-demo-west"], status: "فعال" },
  { id: "USR-004", name: "مسئول تعمیرات", email: "maintenance@example.invalid", role: "maintenance_manager" as AccessRole, plantIds: ["plant-demo-south"], status: "دعوت آزمایشی" },
];

export function hasPermission(role: AccessRole, permission: Permission): boolean {
  return roleDefinitions.find((item) => item.id === role)?.permissions.includes(permission) ?? false;
}

export function canAccessPlant(plantIds: string[], plantId: string): boolean {
  return plantIds.includes("*") || plantIds.includes(plantId);
}

export function getRoleTitle(role: AccessRole): string {
  return roleDefinitions.find((item) => item.id === role)?.title ?? "نامشخص";
}
