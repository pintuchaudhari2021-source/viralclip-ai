"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Video,
  Cpu,
  KeyRound,
  CreditCard,
  Gift,
  Tag,
  Zap,
  BarChart3,
  Globe,
  Megaphone,
  Bell,
  HelpCircle,
  ListChecks,
  HardDrive,
  ShieldAlert,
  Activity,
  Settings,
  Wrench,
  LogOut,
  Menu,
  X,
  Crown,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { api, clearTokens, getToken, Job, Offer, Plan, SiteSettings, User } from "@/lib/api";
import { useSite } from "@/components/SiteProvider";

type Tab =
  | "dashboard"
  | "users"
  | "videos"
  | "ai"
  | "plans"
  | "offers"
  | "coupons"
  | "credits"
  | "revenue"
  | "website"
  | "notifications"
  | "tickets"
  | "security"
  | "logs"
  | "settings";

const SIDEBAR: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "users", label: "User Management", icon: Users },
  { id: "videos", label: "Videos & Queue", icon: Video },
  { id: "ai", label: "AI & API Config", icon: Cpu },
  { id: "plans", label: "Subscription Plans", icon: CreditCard },
  { id: "offers", label: "Exclusive Offers", icon: Gift },
  { id: "coupons", label: "Coupon Management", icon: Tag },
  { id: "credits", label: "Credit Management", icon: Zap },
  { id: "revenue", label: "Revenue Analytics", icon: BarChart3 },
  { id: "website", label: "Website & Maintenance", icon: Globe },
  { id: "notifications", label: "Notifications & Ads", icon: Bell },
  { id: "tickets", label: "Support Tickets", icon: HelpCircle },
  { id: "security", label: "Security & Storage", icon: ShieldAlert },
  { id: "logs", label: "Activity Logs", icon: Activity },
  { id: "settings", label: "Admin Credentials", icon: Settings },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const { refreshConfig } = useSite();
  const [authorized, setAuthorized] = useState(false);
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [tab, setTab] = useState<Tab>("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Real data states
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [apis, setApis] = useState<any[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [failedLogins, setFailedLogins] = useState<any[]>([]);
  const [creditTx, setCreditTx] = useState<any[]>([]);

  // Form states
  const [newCoupon, setNewCoupon] = useState({ code: "", type: "percentage", value: 20, max_uses: 100, description: "" });
  const [newOffer, setNewOffer] = useState({ title: "", description: "", badge: "LIMITED", code: "", type: "percentage", value: 25, banner: true });
  const [notifForm, setNotifForm] = useState({ title: "", message: "" });
  const [credForm, setCredForm] = useState({ new_username: "", new_password: "" });
  const [apiKeysDraft, setApiKeysDraft] = useState<Record<string, string>>({});

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  async function loadAll() {
    const [ov, u, j, p, o, c, a, s, t, pay, l, cr] = await Promise.all([
      api.admin.overview(),
      api.admin.users(),
      api.admin.jobs(),
      api.admin.plans(),
      api.admin.offers(),
      api.admin.coupons(),
      api.admin.apis(),
      api.admin.settings(),
      api.admin.tickets(),
      api.admin.payments(),
      api.admin.logs(),
      api.admin.credits(),
    ]);
    setOverview(ov);
    setUsers(u.users || []);
    setJobs(j.jobs || []);
    setPlans(p.plans || []);
    setOffers(o.offers || []);
    setCoupons(c.coupons || []);
    setApis(a.apis || []);
    setSettings(s.settings);
    setTickets(t.tickets || []);
    setPayments(pay.payments || []);
    setLogs(l.logs || []);
    setFailedLogins(l.failed_logins || []);
    setCreditTx(cr.transactions || []);
  }

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    api
      .me()
      .then(async (u) => {
        if (u.role !== "super_admin") {
          router.replace("/dashboard");
          return;
        }
        setAdminUser(u);
        setAuthorized(true);
        setCredForm({ new_username: u.username || "ADMIN", new_password: "" });
        await loadAll();
      })
      .catch(() => {
        clearTokens();
        router.replace("/login");
      });
  }, [router]);

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white/60 text-sm">
        Verifying administrator access…
      </div>
    );
  }

  const filteredUsers = users.filter(
    (u) =>
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.username || "").toLowerCase().includes(userSearch.toLowerCase()) ||
      u.name.toLowerCase().includes(userSearch.toLowerCase())
  );

  const sidebarUi = (
    <div className="flex flex-col h-full">
      <div className="px-4 h-16 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 rounded-lg bg-gradient-brand flex items-center justify-center shadow-glow">
            <Crown className="w-4 h-4 text-white" />
          </span>
          <div>
            <p className="text-sm font-bold leading-none">Super Admin</p>
            <p className="text-[10px] text-brand-300 mt-0.5">ViralClip AI Control</p>
          </div>
        </div>
        <button onClick={() => setMobileOpen(false)} className="lg:hidden">
          <X className="w-4 h-4" />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {SIDEBAR.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => {
              setTab(id);
              setMobileOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
              tab === id
                ? "bg-brand-500/25 text-brand-100 border border-brand-400/40"
                : "text-white/65 hover:bg-white/5 hover:text-white border border-transparent"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </nav>
      <div className="p-3 border-t border-white/10 space-y-2">
        <div className="glass p-2.5 text-[11px]">
          <p className="font-semibold text-amber-300 flex items-center gap-1">
            <Crown className="w-3 h-3" /> Super Admin Unlimited
          </p>
          <p className="text-white/55 truncate mt-0.5">{adminUser?.username || adminUser?.email}</p>
        </div>
        <button
          onClick={() => {
            api.logout();
            router.push("/login");
          }}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-red-300 hover:bg-red-500/10"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#07060d] text-white">
      <aside className="hidden lg:block w-64 border-r border-white/10 bg-[#0b0916] sticky top-0 h-screen shrink-0">
        {sidebarUi}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#0b0916] border-r border-white/10 h-full">{sidebarUi}</div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-white/10 px-4 sm:px-6 flex items-center justify-between bg-[#07060d]/85 backdrop-blur-xl sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden h-9 w-9 rounded-lg border border-white/10 flex items-center justify-center">
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-bold text-sm sm:text-base capitalize">{SIDEBAR.find((s) => s.id === tab)?.label}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => loadAll().then(() => notify("Data refreshed"))} className="btn-ghost py-1.5 px-3 text-xs flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <a href="/" target="_blank" className="btn-gradient py-1.5 px-3 text-xs">
              View Live Site
            </a>
          </div>
        </header>

        {toast && (
          <div className="fixed bottom-6 right-6 z-50 bg-brand-600 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-glow">
            {toast}
          </div>
        )}

        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* ── DASHBOARD ── */}
          {tab === "dashboard" && overview && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  ["Total Users", overview.stats.total_users],
                  ["Active Users", overview.stats.active_users],
                  ["Free Users", overview.stats.free_users],
                  ["Premium / Admin", overview.stats.premium_users],
                  ["Generated Clips", overview.stats.total_generated_clips],
                  ["Processed Videos", overview.stats.total_processed_videos],
                  ["Total Downloads", overview.stats.total_downloads],
                  ["Total Revenue", `$${overview.stats.total_revenue_usd}`],
                  ["Daily Revenue", `$${overview.stats.daily_revenue_usd}`],
                  ["Credits Used", overview.stats.credit_consumption],
                  ["API Cost (Est.)", `$${overview.stats.api_cost_usd}`],
                  ["Failed Jobs", overview.stats.failed_jobs],
                ].map(([label, val]) => (
                  <div key={String(label)} className="glass p-4">
                    <p className="text-[11px] text-white/55">{label}</p>
                    <p className="text-2xl font-extrabold mt-1">{val}</p>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="glass p-5">
                  <h2 className="font-semibold text-sm mb-4">Users by Subscription Plan</h2>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.charts.plans}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                        <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} />
                        <YAxis stroke="#9ca3af" fontSize={11} allowDecimals={false} />
                        <Tooltip contentStyle={{ background: "#0f0d1a", border: "1px solid rgba(255,255,255,0.12)" }} />
                        <Bar dataKey="count" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="glass p-5">
                  <h2 className="font-semibold text-sm mb-4">Jobs by Status</h2>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.charts.job_statuses}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                        <XAxis dataKey="status" stroke="#9ca3af" fontSize={11} />
                        <YAxis stroke="#9ca3af" fontSize={11} allowDecimals={false} />
                        <Tooltip contentStyle={{ background: "#0f0d1a", border: "1px solid rgba(255,255,255,0.12)" }} />
                        <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ── USER MANAGEMENT ── */}
          {tab === "users" && (
            <div className="space-y-4">
              <input
                className="input-dark max-w-sm py-2 text-xs"
                placeholder="Search users by email, username, or name…"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
              <div className="glass overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="border-b border-white/10 text-white/55">
                    <tr>
                      <th className="text-left p-3.5">User</th>
                      <th className="text-left p-3.5">Role / Plan</th>
                      <th className="text-left p-3.5">Credits</th>
                      <th className="text-left p-3.5">Status</th>
                      <th className="text-right p-3.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="p-3.5">
                          <p className="font-semibold">{u.name}</p>
                          <p className="text-white/50">{u.email} {u.username ? `(@${u.username})` : ""}</p>
                        </td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded bg-brand-500/20 text-brand-200">{u.plan}</span>
                        </td>
                        <td className="p-3.5 font-mono">{u.unlimited_credits ? "∞" : u.credits}</td>
                        <td className="p-3.5 capitalize">{u.status}</td>
                        <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                          {u.role !== "super_admin" && (
                            <>
                              <button
                                onClick={async () => {
                                  await api.admin.updateUser(u.id, { add_credits: 100 });
                                  await loadAll();
                                  notify(`Added 100 credits to ${u.email}`);
                                }}
                                className="btn-ghost py-1 px-2 text-[11px]"
                              >
                                +100 Cr
                              </button>
                              <button
                                onClick={async () => {
                                  await api.admin.updateUser(u.id, { plan: "Pro" });
                                  await loadAll();
                                  notify(`Granted Pro to ${u.email}`);
                                }}
                                className="btn-ghost py-1 px-2 text-[11px]"
                              >
                                Grant Pro
                              </button>
                              <button
                                onClick={async () => {
                                  await api.admin.updateUser(u.id, {
                                    status: u.status === "suspended" ? "active" : "suspended",
                                  });
                                  await loadAll();
                                  notify("User status updated");
                                }}
                                className="btn-ghost py-1 px-2 text-[11px]"
                              >
                                {u.status === "suspended" ? "Restore" : "Suspend"}
                              </button>
                              <button
                                onClick={async () => {
                                  if (!confirm(`Delete ${u.email}?`)) return;
                                  await api.admin.deleteUser(u.id);
                                  await loadAll();
                                  notify("User deleted");
                                }}
                                className="btn-ghost py-1 px-2 text-[11px] text-red-300 border-red-500/30"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── VIDEOS & QUEUE ── */}
          {tab === "videos" && (
            <div className="glass overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-white/10 text-white/55">
                  <tr>
                    <th className="text-left p-3.5">Video / Job</th>
                    <th className="text-left p-3.5">Source</th>
                    <th className="text-left p-3.5">Clips</th>
                    <th className="text-left p-3.5">Status</th>
                    <th className="text-right p-3.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {jobs.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center text-white/50">No jobs yet.</td></tr>
                  ) : (
                    jobs.map((j) => (
                      <tr key={j.id}>
                        <td className="p-3.5 font-medium">{j.title}</td>
                        <td className="p-3.5 uppercase text-white/60">{j.source_type}</td>
                        <td className="p-3.5">{j.clips?.length || 0}</td>
                        <td className="p-3.5 capitalize">{j.status} ({j.progress}%)</td>
                        <td className="p-3.5 text-right">
                          <button
                            onClick={async () => {
                              await api.admin.retryJob(j.id);
                              await loadAll();
                              notify("Job re-queued");
                            }}
                            className="btn-ghost py-1 px-2.5 text-[11px]"
                          >
                            Retry
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ── AI & API MANAGEMENT ── */}
          {tab === "ai" && (
            <div className="grid md:grid-cols-2 gap-4">
              {apis.map((a) => (
                <div key={a.id} className="glass p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm">{a.provider}</h3>
                      <p className="text-white/50 text-[11px]">{a.purpose}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${a.enabled ? "bg-emerald-500/20 text-emerald-300" : "bg-white/10 text-white/50"}`}>
                      {a.enabled ? "ACTIVE" : "OFF"}
                    </span>
                  </div>
                  <p className="text-white/60">Model: <span className="font-mono text-white">{a.model}</span> · Stored Key: <span className="font-mono">{a.has_key ? a.api_key_masked : "Not set"}</span></p>
                  <p className="text-white/55">Usage Tokens: {a.usage_tokens} · Est. Cost: ${a.estimated_cost_usd}</p>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      className="input-dark py-1.5 text-xs flex-1"
                      placeholder="Paste new API key to save securely…"
                      value={apiKeysDraft[a.id] || ""}
                      onChange={(e) => setApiKeysDraft((d) => ({ ...d, [a.id]: e.target.value }))}
                    />
                    <button
                      onClick={async () => {
                        await api.admin.updateApi(a.id, { api_key: apiKeysDraft[a.id] });
                        setApiKeysDraft((d) => ({ ...d, [a.id]: "" }));
                        await loadAll();
                        notify(`${a.provider} key updated (masked)`);
                      }}
                      className="btn-gradient py-1.5 px-3 text-xs"
                    >
                      Save Key
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── PLANS ── */}
          {tab === "plans" && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {plans.map((p) => (
                <div key={p.id} className="glass p-5 space-y-3 text-xs">
                  <h3 className="font-bold text-base">{p.name}</h3>
                  <div>
                    <label className="text-white/50">Monthly Price ($)</label>
                    <input
                      type="number"
                      className="input-dark mt-1 py-1.5 text-xs"
                      defaultValue={p.price_monthly}
                      onBlur={(e) =>
                        api.admin.updatePlan(p.id, { price_monthly: Number(e.target.value) }).then(() => {
                          refreshConfig();
                          notify(`${p.name} price updated`);
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-white/50">Credits</label>
                    <input
                      type="number"
                      className="input-dark mt-1 py-1.5 text-xs"
                      defaultValue={p.credits}
                      onBlur={(e) =>
                        api.admin.updatePlan(p.id, { credits: Number(e.target.value) }).then(() => {
                          refreshConfig();
                          notify(`${p.name} credits updated`);
                        })
                      }
                    />
                  </div>
                  <p className="text-white/50">Resolution: {p.max_resolution} · Watermark: {p.watermark ? "Yes" : "No"}</p>
                </div>
              ))}
            </div>
          )}

          {/* ── EXCLUSIVE OFFERS ── */}
          {tab === "offers" && (
            <div className="space-y-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await api.admin.createOffer(newOffer);
                  setNewOffer({ title: "", description: "", badge: "LIMITED", code: "", type: "percentage", value: 25, banner: true });
                  await loadAll();
                  refreshConfig();
                  notify("Offer published live!");
                }}
                className="glass p-5 grid sm:grid-cols-3 gap-3 text-xs"
              >
                <input className="input-dark py-2" required placeholder="Offer title" value={newOffer.title} onChange={(e) => setNewOffer({ ...newOffer, title: e.target.value })} />
                <input className="input-dark py-2" placeholder="Badge (e.g. DIWALI 40% OFF)" value={newOffer.badge} onChange={(e) => setNewOffer({ ...newOffer, badge: e.target.value })} />
                <input className="input-dark py-2 uppercase" placeholder="Coupon Code" value={newOffer.code} onChange={(e) => setNewOffer({ ...newOffer, code: e.target.value })} />
                <input className="input-dark py-2 sm:col-span-2" placeholder="Description" value={newOffer.description} onChange={(e) => setNewOffer({ ...newOffer, description: e.target.value })} />
                <button className="btn-gradient py-2 text-xs">Publish Offer</button>
              </form>

              <div className="grid md:grid-cols-2 gap-4">
                {offers.map((o) => (
                  <div key={o.id} className="glass p-4 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">{o.badge}</span>
                      <h3 className="font-semibold text-sm mt-1">{o.title}</h3>
                      <p className="text-white/60 mt-0.5">{o.description}</p>
                      {o.code && <p className="font-mono text-brand-300 mt-1">Code: {o.code}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <button
                        onClick={async () => {
                          await api.admin.toggleOffer(o.id, !o.active);
                          await loadAll();
                          refreshConfig();
                        }}
                        className="btn-ghost py-1 px-2.5 text-[11px]"
                      >
                        {o.active ? "Disable" : "Activate"}
                      </button>
                      <button
                        onClick={async () => {
                          await api.admin.deleteOffer(o.id);
                          await loadAll();
                          refreshConfig();
                        }}
                        className="btn-ghost py-1 px-2.5 text-[11px] text-red-300"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── COUPONS ── */}
          {tab === "coupons" && (
            <div className="space-y-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await api.admin.createCoupon(newCoupon);
                  setNewCoupon({ code: "", type: "percentage", value: 20, max_uses: 100, description: "" });
                  await loadAll();
                  notify("Coupon created!");
                }}
                className="glass p-5 grid sm:grid-cols-5 gap-3 text-xs"
              >
                <input className="input-dark py-2 uppercase" required placeholder="CODE" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })} />
                <select className="input-dark py-2" value={newCoupon.type} onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })}>
                  <option value="percentage" className="bg-[#0f0d1a]">Percentage %</option>
                  <option value="fixed" className="bg-[#0f0d1a]">Fixed $</option>
                  <option value="credits" className="bg-[#0f0d1a]">Free Credits</option>
                  <option value="premium" className="bg-[#0f0d1a]">Free Pro</option>
                </select>
                <input type="number" className="input-dark py-2" value={newCoupon.value} onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })} />
                <input type="number" className="input-dark py-2" placeholder="Max Uses" value={newCoupon.max_uses} onChange={(e) => setNewCoupon({ ...newCoupon, max_uses: Number(e.target.value) })} />
                <button className="btn-gradient py-2 text-xs">Create Coupon</button>
              </form>

              <div className="glass overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="border-b border-white/10 text-white/55">
                    <tr>
                      <th className="text-left p-3.5">Code</th>
                      <th className="text-left p-3.5">Type</th>
                      <th className="text-left p-3.5">Value</th>
                      <th className="text-left p-3.5">Uses</th>
                      <th className="text-left p-3.5">Active</th>
                      <th className="text-right p-3.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {coupons.map((c) => (
                      <tr key={c.id}>
                        <td className="p-3.5 font-mono font-bold text-brand-300">{c.code}</td>
                        <td className="p-3.5 capitalize">{c.type}</td>
                        <td className="p-3.5">{c.value}</td>
                        <td className="p-3.5">{c.uses} / {c.max_uses}</td>
                        <td className="p-3.5">{c.active ? "Yes" : "No"}</td>
                        <td className="p-3.5 text-right space-x-2">
                          <button onClick={() => api.admin.toggleCoupon(c.id, !c.active).then(loadAll)} className="btn-ghost py-1 px-2.5 text-[11px]">
                            {c.active ? "Pause" : "Enable"}
                          </button>
                          <button onClick={() => api.admin.deleteCoupon(c.id).then(loadAll)} className="btn-ghost py-1 px-2.5 text-[11px] text-red-300">
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── CREDITS & REVENUE ── */}
          {tab === "credits" && (
            <div className="glass overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-white/10 text-white/55">
                  <tr>
                    <th className="text-left p-3.5">User ID</th>
                    <th className="text-left p-3.5">Amount</th>
                    <th className="text-left p-3.5">Reason</th>
                    <th className="text-left p-3.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {creditTx.map((tx) => (
                    <tr key={tx.id}>
                      <td className="p-3.5 font-mono">{tx.user_id}</td>
                      <td className={`p-3.5 font-bold ${tx.amount >= 0 ? "text-emerald-300" : "text-amber-300"}`}>
                        {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                      </td>
                      <td className="p-3.5">{tx.reason}</td>
                      <td className="p-3.5 text-white/50">{new Date(tx.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "revenue" && (
            <div className="glass overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-white/10 text-white/55">
                  <tr>
                    <th className="text-left p-3.5">User</th>
                    <th className="text-left p-3.5">Plan</th>
                    <th className="text-left p-3.5">Amount</th>
                    <th className="text-left p-3.5">Coupon</th>
                    <th className="text-left p-3.5">Mode</th>
                    <th className="text-left p-3.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {payments.length === 0 ? (
                    <tr><td colSpan={6} className="p-6 text-center text-white/50">No payments recorded yet.</td></tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3.5">{p.user_email}</td>
                        <td className="p-3.5">{p.plan_name}</td>
                        <td className="p-3.5 font-bold text-emerald-300">${p.amount_usd}</td>
                        <td className="p-3.5 font-mono">{p.coupon_code || "—"}</td>
                        <td className="p-3.5 uppercase">{p.mode}</td>
                        <td className="p-3.5 text-white/50">{new Date(p.created_at).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ── WEBSITE CUSTOMIZATION & MAINTENANCE ── */}
          {tab === "website" && settings && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.admin.updateSettings(settings);
                await refreshConfig();
                notify("Website settings saved live!");
              }}
              className="glass p-6 space-y-4 max-w-3xl text-xs"
            >
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-white/60">Website Name</label>
                  <input className="input-dark mt-1" value={settings.site_name} onChange={(e) => setSettings({ ...settings, site_name: e.target.value })} />
                </div>
                <div>
                  <label className="text-white/60">Max Upload (MB)</label>
                  <input type="number" className="input-dark mt-1" value={settings.max_upload_mb} onChange={(e) => setSettings({ ...settings, max_upload_mb: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className="text-white/60">Homepage Headline</label>
                <input className="input-dark mt-1" value={settings.headline} onChange={(e) => setSettings({ ...settings, headline: e.target.value })} />
              </div>
              <div>
                <label className="text-white/60">Homepage Subheading</label>
                <textarea rows={2} className="input-dark mt-1" value={settings.subheading} onChange={(e) => setSettings({ ...settings, subheading: e.target.value })} />
              </div>
              <div>
                <label className="text-white/60">Announcement Banner Text</label>
                <input
                  className="input-dark mt-1"
                  value={settings.announcement_banner?.text || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      announcement_banner: { ...settings.announcement_banner, text: e.target.value },
                    })
                  }
                />
              </div>
              <div className="flex flex-wrap gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.registration_enabled)}
                    onChange={(e) => setSettings({ ...settings, registration_enabled: e.target.checked })}
                    className="accent-brand-500"
                  />
                  Enable Public Registration
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-amber-300 font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.maintenance_mode)}
                    onChange={(e) => setSettings({ ...settings, maintenance_mode: e.target.checked })}
                    className="accent-amber-400"
                  />
                  <Wrench className="w-3.5 h-3.5" /> Maintenance Mode
                </label>
              </div>
              <button className="btn-gradient py-2.5 px-6 text-xs">Save & Apply Live</button>
            </form>
          )}

          {/* ── NOTIFICATIONS ── */}
          {tab === "notifications" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.admin.sendNotification(notifForm.title, notifForm.message, "all");
                setNotifForm({ title: "", message: "" });
                notify("Broadcast notification sent to all users!");
              }}
              className="glass p-6 space-y-4 max-w-xl text-xs"
            >
              <h2 className="font-semibold text-sm flex items-center gap-2"><Megaphone className="w-4 h-4 text-brand-400" /> Broadcast Notification</h2>
              <input className="input-dark" required placeholder="Announcement title" value={notifForm.title} onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })} />
              <textarea rows={3} className="input-dark" required placeholder="Message for all users…" value={notifForm.message} onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })} />
              <button className="btn-gradient py-2 px-5 text-xs">Send to All Users</button>
            </form>
          )}

          {/* ── TICKETS ── */}
          {tab === "tickets" && (
            <div className="space-y-3">
              {tickets.length === 0 ? (
                <div className="glass p-8 text-center text-xs text-white/55">No support tickets submitted yet.</div>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="glass p-5 text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="font-semibold text-sm">{t.subject} — {t.user_email}</span>
                      <span className="uppercase px-2 py-0.5 rounded bg-brand-500/20 text-brand-200">{t.status}</span>
                    </div>
                    <p className="text-white/70">{t.message}</p>
                    <button
                      onClick={async () => {
                        const reply = prompt("Enter admin reply:", t.reply || "");
                        if (reply === null) return;
                        await api.admin.updateTicket(t.id, { status: "resolved", reply });
                        await loadAll();
                        notify("Ticket updated");
                      }}
                      className="btn-gradient py-1.5 px-3 text-[11px]"
                    >
                      Reply & Resolve
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ── SECURITY & STORAGE ── */}
          {tab === "security" && overview && (
            <div className="grid md:grid-cols-2 gap-6">
              <div className="glass p-5 space-y-2 text-xs">
                <h2 className="font-semibold text-sm flex items-center gap-2"><HardDrive className="w-4 h-4 text-brand-400" /> System & Storage</h2>
                <p>Uploaded Storage Used: <strong>{overview.stats.storage_used_mb} MB</strong></p>
                <p>Backend Uptime: <strong>{overview.stats.uptime_seconds}s</strong></p>
                <p>Failed Login Attempts Recorded: <strong>{failedLogins.length}</strong></p>
              </div>
              <div className="glass p-5 space-y-2 text-xs">
                <h2 className="font-semibold text-sm">Recent Failed Logins</h2>
                {failedLogins.length === 0 ? (
                  <p className="text-white/50">None recorded.</p>
                ) : (
                  failedLogins.slice(0, 8).map((f) => (
                    <div key={f.id} className="flex justify-between text-white/70 border-b border-white/5 pb-1">
                      <span>{f.identifier} ({f.ip})</span>
                      <span className="text-white/40">{new Date(f.created_at).toLocaleTimeString()}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ── ACTIVITY LOGS ── */}
          {tab === "logs" && (
            <div className="glass overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-white/10 text-white/55">
                  <tr>
                    <th className="text-left p-3.5">Actor</th>
                    <th className="text-left p-3.5">Action</th>
                    <th className="text-left p-3.5">Target</th>
                    <th className="text-left p-3.5">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="p-3.5 font-medium">{l.actor_name}</td>
                      <td className="p-3.5 font-mono text-brand-300">{l.action}</td>
                      <td className="p-3.5 text-white/70">{l.target}</td>
                      <td className="p-3.5 text-white/50">{new Date(l.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ── ADMIN CREDENTIALS ── */}
          {tab === "settings" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.admin.updateCredentials(credForm.new_username, credForm.new_password || undefined);
                setCredForm((f) => ({ ...f, new_password: "" }));
                notify("Administrator credentials updated securely.");
              }}
              className="glass p-6 space-y-4 max-w-md text-xs"
            >
              <h2 className="font-semibold text-sm flex items-center gap-2"><KeyRound className="w-4 h-4 text-brand-400" /> Update Admin Credentials</h2>
              <p className="text-amber-300/90 text-[11px]">
                Reminder: Replace the local development password before deploying publicly and enable 2FA in production.
              </p>
              <div>
                <label className="text-white/60">Admin Username</label>
                <input className="input-dark mt-1" value={credForm.new_username} onChange={(e) => setCredForm({ ...credForm, new_username: e.target.value })} />
              </div>
              <div>
                <label className="text-white/60">New Password (leave blank to keep current)</label>
                <input type="password" className="input-dark mt-1" value={credForm.new_password} onChange={(e) => setCredForm({ ...credForm, new_password: e.target.value })} />
              </div>
              <button className="btn-gradient py-2.5 px-6 text-xs">Update Credentials</button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
