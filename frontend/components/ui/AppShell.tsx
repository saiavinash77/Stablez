"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout, getUserRole } from "@/lib/api";
import { cn, getInitials } from "@/lib/utils";
import {
  LayoutDashboard,
  Mic,
  FileText,
  Users,
  Bot,
  Search,
  Briefcase,
  UserCircle,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { useState, useEffect } from "react";
import ThemeToggle from "./ThemeToggle";
import BottomNav from "./BottomNav";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
}

const candidateNav: NavItem[] = [
  { label: "Dashboard", href: "/candidate/dashboard", icon: LayoutDashboard },
  { label: "Voice Interview", href: "/interview/new", icon: Mic },
  { label: "My Scorecards", href: "/candidate/dashboard", icon: FileText },
  { label: "Communities", href: "/candidate/feed", icon: Users },
  { label: "AI Coach", href: "/agent/chat", icon: Bot },
  { label: "Profile", href: "/candidate/profile", icon: UserCircle },
];

const recruiterNav: NavItem[] = [
  { label: "Dashboard", href: "/recruiter/dashboard", icon: LayoutDashboard },
  { label: "Search Talent", href: "/recruiter/dashboard", icon: Search },
  { label: "Campaigns", href: "/recruiter/campaigns", icon: Briefcase },
  { label: "Communities", href: "/candidate/feed", icon: Users },
  { label: "Profile", href: "/candidate/profile", icon: UserCircle },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    const role = getUserRole();
    const stored = localStorage.getItem("user_name");
    if (stored) {
      setUser({ name: stored, role: role || "candidate" });
    }
  }, []);

  // Pages that should NOT have the sidebar layout
  const isAuthPage = pathname === "/login" || pathname === "/register" || pathname === "/onboard" || pathname === "/";
  const isImmersive = pathname?.startsWith("/interview/");

  const isCandidate = user?.role === "candidate" || (!user && pathname?.startsWith("/candidate")) || pathname?.startsWith("/interview") || pathname?.startsWith("/agent") || pathname?.startsWith("/scorecard");
  const navItems = isCandidate ? candidateNav : recruiterNav;

  if (isAuthPage || isImmersive) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar - hidden on mobile */}
      <aside
        className={cn(
          "hidden md:flex flex-col border-r border-border-subtle bg-[linear-gradient(180deg,_rgba(255,247,237,0.9)_0%,_rgba(255,255,255,0.95)_100%)] backdrop-blur transition-all duration-300 shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.02)]",
          isCollapsed ? "w-16" : "w-60"
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-border-subtle">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center shrink-0 shadow-md">
            <span className="text-black font-bold text-sm">S</span>
          </div>
          {!isCollapsed && (
            <div>
              <div className="font-bold text-sm text-foreground">Stablez</div>
              <div className="text-[10px] text-foreground-tertiary font-medium">
                {isCandidate ? "Candidate" : "Recruiter"}
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname?.startsWith(item.href) || pathname === item.href;
            return (
              <Link
                key={item.href + item.label}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                  isActive
                    ? "bg-amber-500/10 text-amber-600 border border-amber-500/20 shadow-sm"
                    : "text-foreground-secondary hover:bg-background-raised hover:text-foreground"
                )}
                title={isCollapsed ? item.label : undefined}
              >
                <item.icon className="w-[18px] h-[18px] shrink-0" strokeWidth={isActive ? 2.5 : 2} />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
                {!isCollapsed && item.badge && (
                  <span className="ml-auto text-[10px] bg-accent text-black px-1.5 py-0.5 rounded-full font-bold">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom section */}
        <div className="p-2 border-t border-border-subtle space-y-1">
          <div className={cn("flex items-center gap-2 px-1", isCollapsed && "justify-center")}>
            <ThemeToggle compact={isCollapsed} className={isCollapsed ? "" : "flex-1"} />
            {!isCollapsed && (
              <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-foreground-tertiary hover:bg-background-raised hover:text-foreground-secondary transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                title="Collapse sidebar"
              >
                <ChevronRight className="w-4 h-4 rotate-180" />
              </button>
            )}
          </div>

          {isCollapsed && (
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="w-full flex items-center justify-center px-2 py-2 rounded-xl text-foreground-tertiary hover:bg-background-raised hover:text-foreground-secondary transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              title="Expand sidebar"
            >
              <ChevronRight className="w-[18px] h-[18px]" />
            </button>
          )}

          {user && (
            <div
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl bg-background-raised border border-border-subtle",
                isCollapsed && "justify-center px-2"
              )}
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-accent to-orange-600 flex items-center justify-center text-[10px] font-bold text-black shrink-0">
                {getInitials(user.name)}
              </div>
              {!isCollapsed && (
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-foreground truncate">{user.name}</div>
                  <div className="text-[10px] text-foreground-tertiary capitalize">{user.role}</div>
                </div>
              )}
            </div>
          )}

          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-danger hover:bg-danger-bg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2"
            title={isCollapsed ? "Log out" : undefined}
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            {!isCollapsed && <span className="text-sm font-medium">Log out</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto bg-background pb-16 md:pb-0">
        {children}
      </main>

      {/* Bottom Navigation - only on mobile */}
      <BottomNav />
    </div>
  );
}
