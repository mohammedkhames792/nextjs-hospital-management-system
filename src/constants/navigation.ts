import {
  BarChart3,
  BedDouble,
  Building2,
  CalendarCheck,
  FileText,
  LayoutDashboard,
  Receipt,
  Stethoscope,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Clinical",
    items: [
      { label: "Patients", href: "/patients", icon: Users },
      { label: "Doctors", href: "/doctors", icon: Stethoscope },
      { label: "Appointments", href: "/appointments", icon: CalendarCheck },
      { label: "Medical Records", href: "/records", icon: FileText },
      { label: "Beds & Rooms", href: "/beds", icon: BedDouble },
    ],
  },
  {
    title: "Administration",
    items: [
      { label: "Departments", href: "/departments", icon: Building2 },
      { label: "Staff", href: "/staff", icon: UserCog },
      { label: "Billing", href: "/billing", icon: Receipt },
      { label: "Reports", href: "/reports", icon: BarChart3 },
    ],
  },
];

export const BREADCRUMB_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  patients: "Patients",
  doctors: "Doctors",
  appointments: "Appointments",
  records: "Medical Records",
  beds: "Beds & Rooms",
  departments: "Departments",
  staff: "Staff",
  billing: "Billing",
  reports: "Reports",
  profile: "Profile & Settings",
};
