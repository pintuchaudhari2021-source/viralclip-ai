"use client";
import { useEffect, useState } from "react";
import { Film } from "lucide-react";
import { api } from "@/lib/api";

type MediaItem = {
  id: string;
  file_name: string;
  file_size_mb: number;
  mime_type: string;
  created_at: string;
};

export default function MediaLibraryPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  useEffect(() => {
    api.listMedia().then((r) => setItems(r.media || [])).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Film className="w-5 h-5 text-brand-400" /> Media Library
        </h1>
        <p className="text-xs text-white/60 mt-1">All uploaded source video files linked to your workspace.</p>
      </div>
      {items.length === 0 ? (
        <div className="glass p-10 text-center text-sm text-white/55">
          No uploaded video files yet. Upload a video in Create Project to see it here.
        </div>
      ) : (
        <div className="glass overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-white/10 text-xs text-white/55">
              <tr>
                <th className="text-left p-4">File Name</th>
                <th className="text-left p-4">Type</th>
                <th className="text-left p-4">Size</th>
                <th className="text-left p-4">Uploaded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {items.map((m) => (
                <tr key={m.id}>
                  <td className="p-4 font-medium">{m.file_name}</td>
                  <td className="p-4 text-white/60">{m.mime_type}</td>
                  <td className="p-4 text-white/60">{m.file_size_mb} MB</td>
                  <td className="p-4 text-white/50">{new Date(m.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
