"use client";
import { useEffect, useState } from "react";
import { getProfile } from "@/lib/localStore";

export interface BusinessData {
  name: string;
  industry: string;
  location: string;
}

export default function BusinessProfileForm({
  onNext,
  initialData,
}: {
  onNext: (profile: BusinessData) => void;
  initialData?: BusinessData | null;
}) {
  const [form, setForm] = useState<BusinessData>(
    initialData || { name: "", industry: "", location: "" }
  );

  useEffect(() => {
    if (initialData) {
      setForm(initialData);
      return;
    }
    const profile = getProfile();
    if (profile.name || profile.industry || profile.location) {
      setForm((current) => ({
        name: current.name || profile.name,
        industry: current.industry || profile.industry,
        location: current.location || profile.location,
      }));
    }
  }, [initialData]);

  function update(field: keyof BusinessData, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onNext({
          name: form.name.trim(),
          industry: form.industry.trim(),
          location: form.location.trim(),
        });
      }}
      className="card rounded-2xl p-5 sm:p-7 space-y-5"
    >
      <div>
        <p className="text-xs text-emerald-400 font-mono tracking-widest mb-2">BUSINESS PROFILE</p>
        <h2 className="text-xl font-bold">Tell us about your business</h2>
        <p className="text-sm text-gray-400 mt-2">This context helps make your assessment report relevant.</p>
      </div>
      <div>
        <label htmlFor="business-name" className="text-xs text-gray-400 font-mono block mb-2">BUSINESS NAME</label>
        <input
          id="business-name"
          name="businessName"
          autoComplete="organization"
          required
          maxLength={200}
          className="w-full p-3.5 rounded-xl bg-white/[0.03] border border-white/10 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-shadow"
          value={form.name}
          onChange={(event) => update("name", event.target.value)}
        />
      </div>
      <div>
        <label htmlFor="business-industry" className="text-xs text-gray-400 font-mono block mb-2">INDUSTRY</label>
        <input
          id="business-industry"
          name="industry"
          required
          maxLength={200}
          placeholder="e.g. Retail, construction, professional services"
          className="w-full p-3.5 rounded-xl bg-white/[0.03] border border-white/10 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-shadow"
          value={form.industry}
          onChange={(event) => update("industry", event.target.value)}
        />
      </div>
      <div>
        <label htmlFor="business-location" className="text-xs text-gray-400 font-mono block mb-2">LOCATION</label>
        <input
          id="business-location"
          name="location"
          autoComplete="address-level2"
          required
          maxLength={200}
          placeholder="Town, city or region"
          className="w-full p-3.5 rounded-xl bg-white/[0.03] border border-white/10 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-shadow"
          value={form.location}
          onChange={(event) => update("location", event.target.value)}
        />
      </div>
      <button type="submit" className="btn-primary w-full text-black font-semibold py-3.5 rounded-xl mt-2">
        Continue to assessment
      </button>
    </form>
  );
}
