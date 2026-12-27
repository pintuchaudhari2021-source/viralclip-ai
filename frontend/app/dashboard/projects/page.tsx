"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2, Scissors, Search, Sparkles } from "lucide-react";
import { api, Job } from "@/lib/api";

export default function ProjectsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [query, setQuery] = useState("");

  async function load() {
    const res = await api.listJobs();
    setJobs(res.jobs);
  }
  useEffect(() => {
    load().catch(() => {});
  }, []);

  const filtered = jobs.filter((j) => j.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">My Projects</h1>
          <p className="text-xs text-white/60 mt-1">Manage all your imported videos and generated short clips.</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="input-dark pl-9 py-2 text-xs"
            placeholder="Search projects…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass p-10 text-center text-sm text-white/55">
          No projects found. <Link href="/dashboard/create" className="text-brand-400 underline">Create one now</Link>.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((job) => (
            <div key={job.id} className="glass overflow-hidden flex flex-col">
              {job.thumbnail_url ? (
                <img src={job.thumbnail_url} alt="" className="h-40 w-full object-cover" />
              ) : (
                <div className="h-40 bg-gradient-to-br from-brand-900/50 to-blue-950/50 flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-brand-300" />
                </div>
              )}
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-center justify-between text-[11px] text-white/50 mb-1">
                  <span className="uppercase">{job.source_type}</span>
                  <span className="capitalize text-brand-300">{job.status.replace("_", " ")}</span>
                </div>
                <h3 className="font-semibold text-sm line-clamp-2 flex-1">{job.title}</h3>
                <p className="text-xs text-white/55 mt-2">
                  {job.clips?.length || 0} clips · {job.aspect_ratio} · {job.editing_style || "Cinematic"}
                </p>
                <div className="flex gap-2 mt-4">
                  <Link href={`/dashboard/editor?job=${job.id}`} className="btn-gradient py-1.5 px-3 text-xs flex-1 flex items-center justify-center gap-1">
                    <Scissors className="w-3.5 h-3.5" /> Edit
                  </Link>
                  <button
                    onClick={async () => {
                      if (!confirm("Delete this project?")) return;
                      await api.deleteJob(job.id);
                      load();
                    }}
                    className="btn-ghost py-1.5 px-3 text-xs text-red-300 border-red-500/30 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
