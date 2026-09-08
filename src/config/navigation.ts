import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  FolderOpen,
  Package,
  Database,
  GlobeLock,
  Shield,
  Cpu,
  MemoryStick,
  HardDrive,
  Cable,
  Server,
  Boxes,
  Container,
} from "lucide-react";

export interface NavItem {
  label: string;
  path?: string;
  icon: LucideIcon;
  disabled?: boolean;
  children?: NavItem[];
}

export const navigation: NavItem[] = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "File Manager",
    path: "/file-manager",
    icon: FolderOpen,
  },
  {
    label: "Applications",
    icon: Package,
    children: [
      { label: "Database", path: "/apps/database", icon: Database },
      { label: "Nginx / Apache", path: "/apps/webservers", icon: Server },
      { label: "Runtime", path: "/apps/runtime", icon: Boxes },
      { label: "Docker", path: "/apps/docker", icon: Container },
    ],
  },
  {
    label: "Network & Security",
    icon: Shield,
    children: [
      { label: "Networks", path: "/networks", icon: Cable },
      { label: "Ports & Firewall", path: "/ports", icon: GlobeLock },
      { label: "SSL/TLS", path: "/ssl-tls", icon: Shield },
    ],
  },
  {
    label: "System Info",
    icon: Cpu,
    children: [
      { label: "Processor", path: "/cpu", icon: Cpu },
      { label: "Memory", path: "/memory", icon: MemoryStick },
      { label: "Disk Space", path: "/disk", icon: HardDrive },
    ],
  },
];
