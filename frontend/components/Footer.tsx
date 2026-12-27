"use client";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { useSite } from "./SiteProvider";

export default function Footer() {
  const { settings } = useSite();
  return (
    <footer className="border-t border-white/10 mt-10">
      <div className="max-w-7xl mx-auto px-5 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
        <div>
          <div className="flex items-center gap-2 font-bold text-base">
            <span className="h-7 w-7 rounded-lg bg-gradient-brand flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </span>
            <span>{settings?.site_name || "ViralClip AI"}</span>
          </div>
          <p className="text-white/55 mt-3 text-xs leading-relaxed">
            {settings?.footer_text ||
              "AI-powered short-form video clipping for YouTube Shorts, Instagram Reels, TikTok & Facebook Reels."}
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-white/90">Product</h4>
          <ul className="space-y-2 text-white/55 text-xs">
            <li><a href="#features" className="hover:text-white">Features</a></li>
            <li><a href="#demo" className="hover:text-white">Interactive Demo</a></li>
            <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
            <li><Link href="/dashboard/create" className="hover:text-white">AI Clip Generator</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-white/90">Creator Tools</h4>
          <ul className="space-y-2 text-white/55 text-xs">
            <li><Link href="/dashboard/editor" className="hover:text-white">Video Editor</Link></li>
            <li><Link href="/dashboard/thumbnails" className="hover:text-white">Thumbnail Studio</Link></li>
            <li><Link href="/dashboard/social" className="hover:text-white">Social Media Assistant</Link></li>
            <li><Link href="/dashboard/offers" className="hover:text-white">Exclusive Offers</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-white/90">Account</h4>
          <ul className="space-y-2 text-white/55 text-xs">
            <li><Link href="/login" className="hover:text-white">Log in</Link></li>
            <li><Link href="/register" className="hover:text-white">Create account</Link></li>
            <li><Link href="/dashboard/support" className="hover:text-white">Help & Support</Link></li>
            <li><span className="text-white/40">{settings?.contact_email || "support@viralclip.ai"}</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/5 py-5 text-center text-xs text-white/40">
        © {new Date().getFullYear()} {settings?.site_name || "ViralClip AI"}. All rights reserved.
      </div>
    </footer>
  );
}
