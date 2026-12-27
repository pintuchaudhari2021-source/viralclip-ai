"use client";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import ProductDemo from "@/components/ProductDemo";
import Features from "@/components/Features";
import HowItWorks from "@/components/HowItWorks";
import Pricing from "@/components/Pricing";
import FAQ from "@/components/FAQ";
import Footer from "@/components/Footer";
import { useSite } from "@/components/SiteProvider";
import { Wrench } from "lucide-react";

export default function HomePage() {
  const { settings } = useSite();

  if (settings?.maintenance_mode) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="glass p-10 max-w-lg text-center">
          <Wrench className="w-10 h-10 text-brand-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold">{settings.site_name} is under maintenance</h1>
          <p className="text-white/65 text-sm mt-3">{settings.maintenance_message}</p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen flex flex-col">
      <Navbar />
      <Hero />
      <ProductDemo />
      <Features />
      <HowItWorks />
      <Pricing />
      <FAQ />
      <Footer />
    </main>
  );
}
