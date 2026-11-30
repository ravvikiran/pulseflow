import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import {
  LayoutDashboard, RotateCcw, ScanSearch, LineChart,
  Star, Bell, History, Menu, X,
  Activity, TrendingUp, ChevronRight, Zap, ChevronDown,
  Bitcoin, Flag, Globe, BarChart3, Settings2, BookOpen,
  Command, Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/NotificationCenter";
import { MarketPulsePanel } from "@/components/MarketPulse";
import { MarketStatus } from "@/components/MarketStatus";

// ─── Navigation Structure ─────────────────────────────────────────────────────
const NAV_STRUCTURE = [
  {
    group: "Overview",
    items: [
      { label: "Home Dashboard", href: "/", icon: LayoutDashboard, exact: true },
    ],
  },
  {
    group: "Indian Stock Market",
    accent: "text-emerald-400",
    borderColor: "border-emerald-500/30",
    icon: TrendingUp,
    items: [
      { label: "NSE Dashboard", href: "/india", icon: LayoutDashboard },
      { label: "Sector Rotation Engine", href: "/india/sectors", icon: RotateCcw },
      { label: "NSE Scanner", href: "/india/scanner", icon: ScanSearch },
    ],
  },
  {
    group: "Crypto Market",
    accent: "text-amber-400",
    borderColor: "border-amber-500/30",
    icon: Bitcoin,
    items: [
      { label: "Crypto Dashboard", href: "/crypto", icon: LayoutDashboard },
      { label: "Crypto Scanner", href: "/crypto/scanner", icon: ScanSearch },
    ],
  },
  {
    group: "US Market",
    accent: "text-blue-400",
    borderColor: "border-blue-500/30",
    icon: Flag,
    items: [
      { label: "US Dashboard", href: "/us", icon: LayoutDashboard },
    ],
  },
  {
    group: "Commodities",
    accent: "text-amber-300",
    borderColor: "border-amber-400/30",
    icon: Globe,
    items: [
      { label: "Commodities", href: "/commodities", icon: BarChart3 },
    ],
  },
  {
    group: "Portfolio",
    items: [
      { label: "Asset Tracker", href: "/assets", icon: LineChart },
      { label: "Watchlists", href: "/watchlists", icon: Star },
    ],
  },
  {
    group: "Intelligence",
    items: [
      { label: "Pattern Scanner", href: "/patterns", icon: ScanSearch },
      { label: "Trade Journal", href: "/journal", icon: BookOpen },
      { label: "Notifications", href: "/notifications", icon: Bell },
      { label: "Alerts", href: "/alerts", icon: Bell, alertBadge: true },
      { label: "Historical Analysis", href: "/historical", icon: History },
    ],
  },
];

// ─── NavItem ──────────────────────────────────────────────────────────────────
function NavItem({
  href, icon: Icon, label, alertBadge, alertCount, collapsed, onClick, accent,
}: {
  href: string; icon: React.ElementType; label: string;
  alertBadge?: boolean; alertCount?: number; collapsed: boolean;
  onClick?: () => void; accent?: string;
}) {
  const [location] = useLocation();
  const isActive = href === "/" ? location === "/" : location === href || location.startsWith(href + "/");

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      aria-label={collapsed ? label : undefined}
      className="block rounded-md focus-ring"
    >
      <div className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer transition-all duration-150 group relative min-h-[40px]",
        isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-accent",
        collapsed && "justify-center px-2"
      )}>
        {isActive && (
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-primary rounded-r-full" />
        )}
        <Icon className={cn("shrink-0 w-4 h-4", isActive && accent ? accent : "")} />
        {!collapsed && (
          <>
            <span className="text-xs font-medium truncate flex-1">{label}</span>
            {alertBadge && alertCount && alertCount > 0 ? (
              <Badge className="bg-primary/20 text-primary border-primary/30 text-2xs px-1.5 py-0 h-4">
                {alertCount > 99 ? "99+" : alertCount}
              </Badge>
            ) : null}
          </>
        )}
      </div>
    </Link>
  );
}

// ─── NavGroup ─────────────────────────────────────────────────────────────────
function NavGroup({
  group, items, accent, borderColor, icon: GroupIcon, badge: groupBadge, alertCount, collapsed,
  onItemClick,
}: {
  group: string; items: any[]; accent?: string; borderColor?: string; icon?: React.ElementType;
  badge?: string; alertCount: number; collapsed: boolean; onItemClick?: () => void;
}) {
  const [location] = useLocation();
  const isGroupActive = items.some(item =>
    item.href === "/" ? location === "/" : location === item.href || location.startsWith(item.href + "/")
  );
  const [open, setOpen] = useState(isGroupActive || group === "Overview" || group === "Portfolio" || group === "Intelligence");

  // Auto-expand active group
  useEffect(() => {
    if (isGroupActive) setOpen(true);
  }, [isGroupActive]);

  if (collapsed) {
    return (
      <div className="space-y-0.5">
        {items.map(item => (
          <NavItem key={item.href} {...item} alertCount={alertCount} collapsed={true} onClick={onItemClick} accent={accent} />
        ))}
      </div>
    );
  }

  return (
    <div>
      {/* Group Header */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={cn(
          "w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-md transition-colors focus-ring text-left",
          isGroupActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          {GroupIcon && <GroupIcon className={cn("w-3.5 h-3.5 shrink-0", accent ?? "text-muted-foreground")} />}
          <span className="text-2xs font-semibold uppercase tracking-wider whitespace-nowrap truncate text-muted-foreground">
            {group}
          </span>
          {groupBadge && (
            <span className="text-3xs font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/20 uppercase tracking-wide">
              {groupBadge}
            </span>
          )}
        </div>
        <ChevronDown className={cn("w-3 h-3 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {/* Group Items */}
      {open && (
        <div className={cn("space-y-0.5 mt-0.5 pl-2", borderColor && `border-l ${borderColor} ml-3`)}>
          {items.map(item => (
            <NavItem key={item.href} {...item} alertCount={alertCount} collapsed={false} onClick={onItemClick} accent={accent} />
          ))}
        </div>
      )}
    </div>
  );
}

const SHORTCUT_HINT = typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent) ? "⌘K" : "Ctrl K";

// ─── Layout ───────────────────────────────────────────────────────────────────
export default function PulseFlowLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pulseOpen, setPulseOpen] = useState(false);
  const [location] = useLocation();

  const { data: alertData } = trpc.alerts.unreadCount.useQuery(undefined, {
    refetchInterval: 30000,
  });
  const alertCount = alertData?.count ?? 0;

  useEffect(() => { setMobileOpen(false); }, [location]);

  // Escape closes the mobile navigation drawer.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMobileOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  // A render function, not a component: a component declared here would get a new identity on
  // every render, so React would remount the sidebar on each navigation and reset its scroll.
  const renderSidebar = (mobile = false) => {
    const isCollapsed = collapsed && !mobile;
    return (
      <div className="flex flex-col h-full">
        {/* Logo — links to home */}
        <Link href="/">
          <div className={cn(
            "flex items-center gap-2.5 px-4 py-4 border-b border-border cursor-pointer hover:bg-accent/50 transition-colors",
            isCollapsed && "justify-center px-2"
          )}>
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-primary shrink-0">
              <Activity className="w-4 h-4 text-white" />
            </div>
            {!isCollapsed && (
              <div>
                <div className="text-sm font-bold text-foreground tracking-tight">PulseFlow</div>
                <div className="text-2xs text-muted-foreground uppercase tracking-widest">Market Intelligence</div>
              </div>
            )}
          </div>
        </Link>

        {/* Real market status (open / pre / after hours / closed) per market */}
        {!isCollapsed && (
          <div className="px-4 py-2.5 border-b border-border">
            <MarketStatus variant="list" />
          </div>
        )}

        {/* Navigation */}
        <nav aria-label="Main" className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
          {NAV_STRUCTURE.map((group) => (
            <NavGroup
              key={group.group}
              group={group.group}
              items={group.items}
              accent={(group as any).accent}
              borderColor={(group as any).borderColor}
              icon={(group as any).icon}
              badge={(group as any).badge}
              alertCount={alertCount}
              collapsed={isCollapsed}
              onItemClick={() => mobile && setMobileOpen(false)}
            />
          ))}
        </nav>

        {/* Bottom section */}
        <div className="border-t border-border px-2 py-3 space-y-1">
          <NavItem href="/settings" icon={Settings2} label="Settings" collapsed={isCollapsed} />
          {/* Keyboard shortcut hint */}
          {!isCollapsed && (
            <div className="flex items-center gap-2 px-3 py-1.5 text-2xs text-muted-foreground">
              <Command className="w-3 h-3" />
              <span>Ctrl+K to search</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-dvh bg-background overflow-hidden">
      {/* Lets keyboard and screen-reader users skip the navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside className={cn(
        "hidden lg:flex flex-col border-r border-border bg-sidebar transition-all duration-200 shrink-0 relative",
        collapsed ? "w-14" : "w-56"
      )}>
        {renderSidebar()}
        {/* Collapse toggle */}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-card border border-border rounded-full flex items-center justify-center hover:bg-primary/10 transition-colors z-10 hidden lg:flex"
        >
          <ChevronRight className={cn("w-3 h-3 text-muted-foreground transition-transform", collapsed && "rotate-180")} />
        </button>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} aria-hidden />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-sidebar border-r border-border flex flex-col">
            <div className="absolute top-3 right-3">
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation menu" className="p-2 rounded-md hover:bg-accent text-muted-foreground focus-ring">
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between px-4 py-3 border-b border-border frosted-header shrink-0 relative z-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="lg:hidden p-2 rounded-md hover:bg-accent text-muted-foreground focus-ring"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link href="/" aria-label="PulseFlow home" className="rounded-md focus-ring lg:hidden p-2 -m-2">
              <div className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity">
                <Zap className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground hidden sm:block">PulseFlow</span>
              </div>
            </Link>
            {/* Market breadcrumb */}
            <div className="hidden md:flex items-center gap-1 text-xs text-muted-foreground lg:text-sm lg:font-medium lg:text-foreground">
              <span className="lg:hidden">/</span>
              <span className="capitalize">
                {location === "/" ? "Home Dashboard"
                  : location.startsWith("/india") ? "Indian Stock Market"
                  : location.startsWith("/crypto") ? "Crypto Market"
                  : location.startsWith("/us") ? "US Market"
                  : location.startsWith("/settings") ? "Settings"
                  : location.replace("/", "").replace("-", " ")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Command palette trigger */}
            <button
              onClick={() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))}
              className="hidden sm:flex items-center gap-2 h-8 px-3 rounded-md bg-surface-2 border border-border text-xs text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search...</span>
              <kbd className="ml-2 text-2xs px-1.5 py-0.5 rounded bg-background border border-border font-mono">{SHORTCUT_HINT}</kbd>
            </button>

            {/* Market Pulse toggle */}
            <button
              type="button"
              onClick={() => setPulseOpen(!pulseOpen)}
              aria-label="Toggle Market Pulse panel"
              aria-pressed={pulseOpen}
              className={cn(
                "flex items-center gap-1.5 h-8 px-2.5 rounded-md border text-xs transition-all cursor-pointer focus-ring",
                pulseOpen
                  ? "bg-primary/10 border-primary/30 text-primary"
                  : "bg-surface-2 border-border text-muted-foreground hover:text-foreground hover:border-primary/30"
              )}
              title="Toggle Market Pulse"
            >
              <Activity className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Pulse</span>
            </button>

            {/* Notification Center Bell */}
            <NotificationBell />
          </div>
        </header>

        {/* Page content */}
        <main id="main-content" tabIndex={-1} className="flex-1 overflow-y-auto focus:outline-none">
          {children}
        </main>
      </div>

      {/* Market Pulse Right Panel */}
      <MarketPulsePanel isOpen={pulseOpen} onToggle={() => setPulseOpen(!pulseOpen)} />
    </div>
  );
}
