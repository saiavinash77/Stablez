"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Mic, FileText, Users, Bot, Briefcase, UserCircle, Search } from "lucide-react";
import { useState, useEffect } from "react";
import { getUserRole } from "@/lib/api";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
}

const candidateBottomNav: NavItem[] = [
  { label: "Home", href: "/candidate/dashboard", icon: LayoutDashboard },
  { label: "Interview", href: "/interview/new", icon: Mic },
  { label: "Communities", href: "/candidate/feed", icon: Users },
  { label: "AI Coach", href: "/agent/chat", icon: Bot },
  { label: "Profile", href: "/candidate/profile", icon: UserCircle },
];

const recruiterBottomNav: NavItem[] = [
  { label: "Home", href: "/recruiter/dashboard", icon: LayoutDashboard },
  { label: "Search", href: "/recruiter/dashboard", icon: Search },
  { label: "Campaigns", href: "/recruiter/campaigns", icon: Briefcase },
  { label: "Communities", href: "/candidate/feed", icon: Users },
  { label: "Profile", href: "/candidate/profile", icon: UserCircle },
];

export default function BottomNav() {
  const pathname = usePathname();
  const [isCandidate, setIsCandidate] = useState(true);

  useEffect(() => {
    const role = getUserRole();
    const isCandidateRole = role === "candidate" || (!role && pathname?.startsWith("/candidate")) || pathname?.startsWith("/interview") || pathname?.startsWith("/agent") || pathname?.startsWith("/scorecard");
    setIsCandidate(isCandidateRole);
  }, [pathname]);

  const navItems = isCandidate ? candidateBottomNav : recruiterBottomNav;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-background border-t border-border-subtle z-50 md:hidden">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const isActive = pathname?.startsWith(item.href) || pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 p-2 rounded-lg transition-all duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                isActive ? "text-amber-600" : "text-foreground-secondary hover:text-foreground"
              )}
            >
              <item.icon
                className={cn("w-6 h-6", isActive ? "fill-amber-600/20" : "")}
                strokeWidth={isActive ? 2.5 : 2}
              />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
