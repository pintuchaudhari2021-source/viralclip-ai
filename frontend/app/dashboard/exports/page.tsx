"use client";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { api } from "@/lib/api";

type ExportItem = {
  id: string;
  clip_title: string;
  format: string;
  resolution: string;
  watermarked: boolean;
  created_at: string;
};

export default function ExportHistoryPage() {
  const [items, setItems] = useState<ExportItem[]>([]);
  useEffect(() => {
    api.listExports().then((r) => setItems(r.exports || [])).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Download className="w-5 h-5 text-brand-400" /> Export History
        </h1>
        <p className="text-xs text-white/60 mt-1">Track exported SRT/VTT captions, thumbnails, and clip packages.</p>
      </div>
      {items.length === 0 ? (
        <div className="glass p-10 text-center text-sm text-white/55">No exports yet.</div>
      ) : (
        <div className="glass overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-white/10 text-xs text-white/55">
              <tr>
                <th className="text-left p-4">Clip / Asset</th>
                <th className="text-left p-4">Format</th>
                <th className="text-left p-4">Resolution</th>
                <th className="text-left p-4">Watermark</th>
                <th className="text-left p-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {items.map((e) => (
                <tr key={e.id}>
                  <td className="p-4 font-medium">{e.clip_title}</td>
                  <td className="p-4"><span className="px-2 py-0.5 rounded bg-brand-500/20 text-brand-200">{e.format}</span></td>
                  <td className="p-4 text-white/60">{e.resolution}</td>
                  <td className="p-4 text-white/60">{e.watermarked ? "Yes (Free)" : "None"}</td>
                  <td className="p-4 text-white/50">{new Date(e.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
