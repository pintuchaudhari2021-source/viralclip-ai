import "./globals.css";
import type { Metadata } from "next";
import { SiteProvider } from "@/components/SiteProvider";

export const metadata: Metadata = {
  title: "ViralClip AI — Turn Long Videos Into Viral Shorts With AI",
  description:
    "Transform your videos into engaging, professionally edited short clips with the power of artificial intelligence.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased transition-colors duration-300">
        <SiteProvider>{children}</SiteProvider>
      </body>
    </html>
  );
}
