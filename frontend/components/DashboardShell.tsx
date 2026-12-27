"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  PlusCircle,
  Sparkles,
  Scissors,
  Image as ImageIcon,
  Share2,
  FolderKanban,
  Film,
  Download,
  CreditCard,
  Gift,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  X,
  Zap,
  Moon,
  Sun,
} from "lucide-react";
import { api, clearTokens, getCachedUser, getToken, User } from "@/lib/api";
import { useSite } from "./SiteProvider";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/create", label: "Create Project", icon: PlusCircle },
  { href: "/dashboard/create?mode=clips", label: "AI Clip Generator", icon: Sparkles },
  { href: "/dashboard/editor", label: "Video Editor", icon: Scissors },
  { href: "/dashboard/thumbnails", label: "AI Thumbnail Generator", icon: ImageIcon },
  { href: "/dashboard/social", label: "AI Social Assistant", icon: Share2 },
  { href: "/dashboard/projects", label: "My Projects", icon: FolderKanban },
  { href: "/dashboard/media", label: "Media Library", icon: Film },
  { href: "/dashboard/exports", label: "Export History", icon: Download },
  { href: "/dashboard/subscription", label: "Subscription", icon: CreditCard },
  { href: "/dashboard/offers", label: "Exclusive Offers", icon: Gift },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
  { href: "/dashboard/support", label: "Help & Support", icon: HelpCircle },
];

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { settings, theme, toggleTheme } = useSite();
  const [user, setUser] = useState<User | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    const cached = getCachedUser();
    if (cached) setUser(cached);
    api
      .me()
      .then((u) => {
        setUser(u);
        localStorage.setItem("vc_user", JSON.stringify(u));
      })
      .catch(() => {
        clearTokens();
        router.replace("/login");
      });
  }, [router]);

  function handleLogout() {
    api.logout();
    router.push("/login");
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 h-16 flex items-center justify-between border-b border-white/10">
        <Link href="/" className="flex items-center gap-2 font-bold text-base">
          <span className="h-8 w-8 rounded-lg bg-gradient-brand flex items-center justify-center shadow-glow">
            <Sparkles className="w-4 h-4 text-white" />
          </span>
          <span>
            {settings?.logo_text || "ViralClip"}{" "}
            <span className="text-brand-400">{settings?.logo_accent || "AI"}</span>
          </span>
        </Link>
        <button onClick={() => setMobileOpen(false)} className="lg:hidden text-white/60">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const baseHref = href.split("?")[0];
          const active = pathname === baseHref && (label !== "AI Clip Generator" || false);
          return (
            <Link
              key={label}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                active && label !== "AI Clip Generator"
                  ? "bg-brand-500/20 text-brand-200 border border-brand-500/30"
                  : "text-white/65 hover:bg-white/5 hover:text-white border border-transparent"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2">
        {user && (
          <div className="glass p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold truncate max-w-[130px]">{user.name}</span>
              <span className="px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-[10px] font-semibold">
                {user.plan}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-white/70">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span>{user.unlimited_credits ? "Unlimited Credits" : `${user.credits} AI Credits`}</span>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-300 hover:bg-red-500/10 transition"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/10 bg-[#0b0916]/90 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#0b0916] border-r border-white/10 h-full">{sidebarContent}</div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-white/10 px-4 sm:px-6 flex items-center justify-between bg-[#07060d]/70 backdrop-blur-xl sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden h-9 w-9 rounded-lg border border-white/10 flex items-center justify-center"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-white/85">Creator Workspace</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="h-9 w-9 rounded-lg border border-white/10 flex items-center justify-center hover:bg-white/5"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-brand-400" />}
            </button>
            <Link href="/dashboard/create" className="btn-gradient py-2 px-4 text-xs">
              + New Project
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
