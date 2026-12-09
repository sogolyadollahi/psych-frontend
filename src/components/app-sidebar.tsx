"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity, Dumbbell, Utensils, ScanLine, Pill, TrendingUp, BarChart3, Settings,
} from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";

const items = [
  { href: "/", label: "Overview", icon: Activity },
  { href: "/workouts", label: "Workouts", icon: Dumbbell },
  { href: "/nutrition", label: "Nutrition", icon: Utensils },
  { href: "/food-scanner", label: "Food Scanner", icon: ScanLine },
  { href: "/supplements", label: "Supplements", icon: Pill },
  { href: "/progress", label: "Progress", icon: TrendingUp },
  { href: "/statistics", label: "Statistics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <Link className="brand" href="/" aria-label="Psych overview">
        <span className="brand-mark"><Activity size={20} strokeWidth={2.6} /></span>
        <span>psych<span className="brand-dot">.</span></span>
      </Link>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="nav-list" aria-label="Main navigation">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              className={`nav-item ${active ? "active" : ""}`}
              href={href}
              key={href}
              aria-current={active ? "page" : undefined}
              title={label}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="sidebar-bottom">
        <SignOutButton />
        <p className="sidebar-caption">Your personal health workspace</p>
      </div>
    </aside>
  );
}
