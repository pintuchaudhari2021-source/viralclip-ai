"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Zap,
  FolderKanban,
  Download,
  Loader2,
  Gift,
  ArrowRight,
  Clock,
} from "lucide-react";
import { api, Job, Offer, User } from "@/lib/api";

type Summary = {
  user: User;
  stats: {
    total_projects: number;
    total_clips: number;
    processing_jobs: number;
    completed_exports: number;
  };
  recent_jobs: Job[];
  offers: Offer[];
};

export default function DashboardOverviewPage() {
  const [data, setData] = useState<Summary | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api
      .dashboardSummary()
      .then(setData)
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load dashboard"));
  }, []);

  if (err) return <div className="glass p-6 text-red-300 text-sm">{err}</div>;
  if (!data) {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass h-28" />
        ))}
      </div>
    );
  }

  const cards = [
    { label: "Total Generated Clips", value: data.stats.total_clips, icon: Sparkles, color: "text-brand-400" },
    {
      label: "Remaining AI Credits",
      value: data.user.unlimited_credits ? "∞" : data.user.credits,
      icon: Zap,
      color: "text-amber-300",
    },
    { label: "Processing Videos", value: data.stats.processing_jobs, icon: Loader2, color: "text-blue-400" },
    { label: "Completed Exports", value: data.stats.completed_exports, icon: Download, color: "text-emerald-400" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Welcome back, {data.user.name}</h1>
          <p className="text-white/60 text-sm mt-1">
            Current Plan: <span className="text-brand-300 font-semibold">{data.user.plan}</span> · Manage your clips, captions, and exports.
          </p>
        </div>
        <Link href="/dashboard/create" className="btn-gradient text-sm text-center">
          + Generate Viral Clips
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="glass p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-white/55">{label}</p>
              <p className="text-3xl font-extrabold mt-1">{value}</p>
            </div>
            <div className={`h-11 w-11 rounded-xl bg-white/5 flex items-center justify-center ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions + Active Offers */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-base flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-brand-400" /> Recent Projects
            </h2>
            <Link href="/dashboard/projects" className="text-xs text-brand-400 hover:underline">
              View all →
            </Link>
          </div>
          {data.recent_jobs.length === 0 ? (
            <div className="text-center py-10 text-white/50 text-sm">
              No projects yet.{" "}
              <Link href="/dashboard/create" className="text-brand-400 underline">
                Create your first viral clip project
              </Link>
              .
            </div>
          ) : (
            <div className="space-y-3">
              {data.recent_jobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between gap-4 p-3 rounded-xl bg-white/[0.03] border border-white/10"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {job.thumbnail_url ? (
                      <img src={job.thumbnail_url} alt="" className="h-12 w-20 rounded-lg object-cover shrink-0" />
                    ) : (
                      <div className="h-12 w-20 rounded-lg bg-brand-500/20 flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4 text-brand-300" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{job.title}</p>
                      <p className="text-xs text-white/50 flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3 h-3" /> {job.clips?.length || 0} clips · {job.aspect_ratio} ·{" "}
                        <span className="capitalize text-brand-300">{job.status.replace("_", " ")}</span>
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/dashboard/editor?job=${job.id}`}
                    className="btn-ghost py-1.5 px-3 text-xs shrink-0"
                  >
                    Open Editor
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-base flex items-center gap-2">
              <Gift className="w-4 h-4 text-emerald-400" /> Active Offers
            </h2>
            <Link href="/dashboard/offers" className="text-xs text-brand-400 hover:underline">
              All offers
            </Link>
          </div>
          <div className="space-y-3 flex-1">
            {data.offers.slice(0, 3).map((offer) => (
              <div
                key={offer.id}
                className="p-3.5 rounded-xl bg-gradient-to-br from-brand-500/15 to-blue-500/10 border border-brand-400/25"
              >
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 mb-1.5">
                  {offer.badge}
                </span>
                <p className="text-sm font-semibold">{offer.title}</p>
                <p className="text-xs text-white/60 mt-1">{offer.description}</p>
                {offer.code && (
                  <p className="mt-2 text-xs font-mono text-brand-200">
                    Code: <span className="bg-black/40 px-2 py-0.5 rounded">{offer.code}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
          <Link
            href="/dashboard/subscription"
            className="mt-4 btn-ghost text-xs py-2 flex items-center justify-center gap-1.5"
          >
            Upgrade Plan <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
