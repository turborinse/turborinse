"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/Logo";
import { business } from "@/config/business";
import {
  addonLines,
  addonTiers,
  emptyAddons,
  estimateTotal,
  fixedAddons,
  formatUsd,
  packageById,
  packagePrice,
  packages,
  restorationIncludes,
  sizeById,
  timeWindows,
  vehicleSizes,
  type AddonSelection,
  type PackageId,
  type PetHairTier,
  type StainTier,
  type VehicleSizeId,
} from "@/lib/catalog";
import {
  CHAT_STATE_EVENT,
  CHAT_TOGGLE_EVENT,
  QUOTE_PREFILL_EVENT,
  clearQuotePrefill,
  readQuotePrefill,
} from "@/lib/quote-prefill";

const faqs = [
  {
    q: "Do you need water and power at the visit?",
    a: "A nearby outdoor spigot and a standard outlet help, especially for extraction and steam. Tell us what is available in the quote notes. We confirm the setup before we arrive and plan the visit around the vehicle and the space.",
  },
  {
    q: "How long does each detail take?",
    a: "A dedicated 2-person crew works on every vehicle at the same time. Refresh Detail takes 1 to 1.5 hours. Signature Full Detail takes 2 to 3 hours. Deep Restoration Detail takes 3.5 to 4.5 hours. Headlight Restoration takes 30 to 45 minutes. Larger vehicles, heavy soil, and extra restoration work can extend the visit.",
  },
  {
    q: "What happens if it rains?",
    a: "We watch the forecast. If weather would make exterior work unsafe or leave the finish compromised, we reschedule. Interior work may still go ahead when the vehicle can stay covered or in a garage. We confirm that with you before the appointment.",
  },
  {
    q: "Do you travel outside Tallahassee?",
    a: "Yes. Tallahassee is the home base, and service is not limited to the city. Enter your city or ZIP on the quote form and we will confirm whether we can come to you.",
  },
  {
    q: "How long does headlight restoration last?",
    a: "The multi-stage process restores clarity. The UV ceramic seal helps slow the return of yellowing and haze. Longevity depends on sun exposure, parking, and care afterward. We explain what to expect for your lenses before the work starts.",
  },
  {
    q: "Do you offer multi-vehicle or fleet discounts?",
    a: "Yes. Households with more than one vehicle, and local businesses with service vans or dealership inventory, can request multi-vehicle or recurring pricing. Use the fleet inquiry option or note the vehicle count on the form.",
  },
];

const tallahasseeZips = new Set([
  "32301",
  "32303",
  "32304",
  "32305",
  "32306",
  "32307",
  "32308",
  "32309",
  "32310",
  "32311",
  "32312",
  "32313",
  "32317",
  "32399",
]);

type Confirmation = {
  reference: string;
  estimate: number;
  packageName: string;
  sizeLabel: string;
  duration: string;
  location: string;
  vehicle: string;
};

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function HomeExperience() {
  const [size, setSize] = useState<VehicleSizeId>("sedan");
  const [packageId, setPackageId] = useState<PackageId>("signature");
  const [addons, setAddons] = useState<AddonSelection>(emptyAddons);
  const [location, setLocation] = useState("");
  const [areaQuery, setAreaQuery] = useState("");
  const [areaResult, setAreaResult] = useState<"home" | "nearby" | "unknown" | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [chatOpen, setChatOpen] = useState(false);

  const selectedPackage = packageById(packageId);
  const selectedSize = sizeById(size);
  const lines = useMemo(() => addonLines(packageId, addons), [packageId, addons]);
  const total = useMemo(() => estimateTotal(packageId, size, addons), [packageId, size, addons]);
  const included = restorationIncludes(packageId);

  function choosePackage(nextPackage: PackageId, nextSize = size) {
    setPackageId(nextPackage);
    setSize(nextSize);
    setConfirmation(null);
    scrollToId("quote");
  }

  useEffect(() => {
    function applyPrefill() {
      const prefill = readQuotePrefill();
      if (!prefill) return;
      setSize(prefill.size);
      setPackageId(prefill.packageId);
      setAddons(prefill.addons);
      setConfirmation(null);
      clearQuotePrefill();
      window.setTimeout(() => scrollToId("quote"), 50);
    }
    applyPrefill();
    window.addEventListener(QUOTE_PREFILL_EVENT, applyPrefill);
    return () => window.removeEventListener(QUOTE_PREFILL_EVENT, applyPrefill);
  }, []);

  useEffect(() => {
    function syncChat(event: Event) {
      setChatOpen(Boolean((event as CustomEvent<boolean>).detail));
    }
    window.addEventListener(CHAT_STATE_EVENT, syncChat);
    return () => window.removeEventListener(CHAT_STATE_EVENT, syncChat);
  }, []);

  function checkArea(event: FormEvent) {
    event.preventDefault();
    const value = areaQuery.trim();
    const zip = value.match(/\b(\d{5})\b/)?.[1];
    if (!value || (!zip && value.length < 2)) {
      setAreaResult("unknown");
      return;
    }
    const home = /tallahassee/i.test(value) || (zip ? tallahasseeZips.has(zip) : false);
    setAreaResult(home ? "home" : "nearby");
    setLocation(value);
  }

  async function submitQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
      email: String(form.get("email") ?? ""),
      location: String(form.get("location") ?? ""),
      vehicle: String(form.get("vehicle") ?? ""),
      vehicleSize: size,
      packageId,
      addons,
      preferredDate: String(form.get("preferredDate") ?? ""),
      timeWindow: String(form.get("timeWindow") ?? ""),
      notes: String(form.get("notes") ?? ""),
      company: String(form.get("company") ?? ""),
    };

    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string; reference?: string; estimate?: number };
      if (!response.ok || !data.reference) {
        setError(data.error ?? "The quote request could not be saved.");
        return;
      }
      setConfirmation({
        reference: data.reference,
        estimate: data.estimate ?? total,
        packageName: selectedPackage.name,
        sizeLabel: selectedSize.label,
        duration: selectedPackage.duration,
        location: payload.location,
        vehicle: payload.vehicle,
      });
      scrollToId("quote");
    } catch {
      setError("The quote request could not be saved. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <section className="relative overflow-hidden pb-16 pt-8 sm:pt-16">
        <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.08)_1px,transparent_1px)] [background-size:48px_48px]" />
        <div className="shell relative grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <Logo size="hero" className="mb-4 sm:mb-6" />
            <p className="section-kicker">Mobile detailing · {business.homeBaseShort}</p>
            <h1 className="font-display mt-4 max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Mobile Car Detailing & Restoration, Based in Tallahassee, FL. We Come to You.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
              Interior and exterior detailing, plus restoration work, brought to your driveway or workplace.
              Tallahassee is home base. Surrounding areas are welcome.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row">
              <a href="#quote" className="btn-primary">
                Build Your Instant Quote
              </a>
              <a href="#services" className="btn-secondary">
                View Packages & Pricing
              </a>
            </div>
          </div>
          <div className="metal-card rounded-[1.6rem] p-6">
            <p className="text-sm font-semibold tracking-[0.14em] text-brand-soft">ON-SITE STANDARD</p>
            <ul className="mt-5 space-y-4 text-sm leading-6 text-slate-300">
              <li className="border-b border-white/10 pb-4">
                <span className="block font-semibold text-white">Paint-safe wash</span>
                Two-bucket wash with Grit Guards, pH-neutral snow foam, and plush microfiber.
              </li>
              <li className="border-b border-white/10 pb-4">
                <span className="block font-semibold text-white">Interior that gets the edges</span>
                Dedicated brushes for vents, seams, and consoles, not a rushed wipe.
              </li>
              <li>
                <span className="block font-semibold text-white">Walk-around before you pay</span>
                We inspect the work with you. Payment is due when the detail is complete.
              </li>
            </ul>
          </div>
        </div>
        <div className="shell relative mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            "Mobile Convenience",
            "Pro-Grade Chemicals & Gear",
            "Tallahassee & Beyond",
            "100% Satisfaction Focus",
          ].map((item) => (
            <div key={item} className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-medium text-slate-200">
              {item}
            </div>
          ))}
        </div>
      </section>

      <section id="services" className="scroll-mt-24 py-16">
        <div className="shell">
          <p className="section-kicker">Services & Pricing</p>
          <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="font-display text-3xl font-semibold text-white sm:text-4xl">Good, Better, Best packages</h2>
              <p className="mt-3 max-w-2xl text-slate-300">
                Prices update with vehicle size. A dedicated 2-person crew handles every vehicle, so the work stays thorough and finishes faster. Choose a package to carry that exact selection into the quote form.
              </p>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Vehicle size">
              {vehicleSizes.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSize(option.id)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold ${
                    size === option.id
                      ? "bg-brand text-white"
                      : "border border-white/15 bg-white/5 text-slate-200"
                  }`}
                  aria-pressed={size === option.id}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {packages.map((pkg) => (
              <article
                key={pkg.id}
                className={`metal-card relative flex flex-col rounded-[1.5rem] p-6 ${
                  pkg.popular ? "ring-1 ring-brand/70" : ""
                }`}
              >
                {pkg.popular ? (
                  <span className="absolute right-5 top-5 rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">
                    Most Popular
                  </span>
                ) : null}
                <p className="text-sm font-semibold tracking-[0.14em] text-brand-soft">{pkg.tier}</p>
                <h3 className="font-display mt-2 text-2xl text-white">{pkg.name}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{pkg.summary}</p>
                <p className="mt-5 font-display text-4xl text-white">{formatUsd(packagePrice(pkg.id, size))}</p>
                <p className="mt-1 text-sm text-muted">
                  {selectedSize.label} · {pkg.duration}
                </p>
                <ul className="mt-5 flex-1 space-y-2 text-sm leading-6 text-slate-300">
                  {pkg.includes.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <button type="button" className="btn-primary mt-6" onClick={() => choosePackage(pkg.id)}>
                  Select Package
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="restoration" className="scroll-mt-24 py-16">
        <div className="shell">
          <p className="section-kicker">Restoration & add-ons</p>
          <h2 className="font-display mt-3 text-3xl font-semibold text-white sm:text-4xl">
            Specialty work beyond the wash
          </h2>
          <div className="mt-8 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            <article className="metal-card rounded-[1.6rem] p-6 sm:p-8">
              <p className="text-sm font-semibold tracking-[0.14em] text-brand-soft">SPOTLIGHT</p>
              <h3 className="font-display mt-2 text-3xl text-white">Headlight Restoration</h3>
              <p className="mt-3 text-lg text-brand-soft">{fixedAddons[0].priceLabel}</p>
              <p className="mt-1 text-sm text-muted">{fixedAddons[0].duration}</p>
              <p className="mt-4 max-w-xl leading-7 text-slate-300">{fixedAddons[0].description}</p>
              <ol className="mt-5 grid gap-3 text-sm text-slate-300 sm:grid-cols-3">
                <li className="rounded-2xl border border-white/10 p-3">1. Multi-stage wet sanding</li>
                <li className="rounded-2xl border border-white/10 p-3">2. Compounding and polishing</li>
                <li className="rounded-2xl border border-white/10 p-3">3. UV ceramic seal</li>
              </ol>
              <button
                type="button"
                className="btn-secondary mt-6"
                onClick={() => {
                  setAddons((current) => ({ ...current, headlights: true }));
                  scrollToId("quote");
                }}
              >
                Add headlights to quote
              </button>
            </article>
            <div className="grid gap-4">
              {[
                {
                  name: "Pet Hair Removal",
                  price: "$35–$60",
                  copy: "Priced by coverage, from a light pass to a heavy interior.",
                },
                {
                  name: "Heavy Stain & Odor Extraction",
                  price: "$40–$75",
                  copy: "Targeted extraction for spots, spills, and lingering odor.",
                },
                {
                  name: "Engine Bay Detail",
                  price: "$50",
                  copy: "Dust and road film lifted with care around sensitive parts.",
                },
                {
                  name: "Exterior Trim Restoration",
                  price: "$45",
                  copy: "Faded plastic and rubber brought back toward an even, darker finish.",
                },
                {
                  name: "Fleet & Commercial Inquiries",
                  price: "Custom",
                  copy: "Recurring pricing for local businesses, service vans, and dealerships.",
                },
              ].map((item) => (
                <article key={item.name} className="metal-card rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold text-white">{item.name}</h3>
                    <p className="shrink-0 text-sm font-semibold text-brand-soft">{item.price}</p>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted">{item.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-24 py-16">
        <div className="shell">
          <p className="section-kicker">How it works</p>
          <h2 className="font-display mt-3 text-3xl font-semibold text-white sm:text-4xl">
            Three steps, at your place
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              ["1", "Request your package and time", "Choose vehicle size, package, and add-ons. Send the preferred date and time window."],
              ["2", "We arrive at your home or workplace", "A dedicated 2-person crew comes to the vehicle and works on it together. You do not need to drop it off."],
              ["3", "Walk-around inspection and pay", "We review the finished work with you. Payment is due on completion."],
            ].map(([step, title, copy]) => (
              <article key={step} className="metal-card rounded-[1.4rem] p-6">
                <p className="font-display text-3xl text-brand-soft">{step}</p>
                <h3 className="mt-3 text-xl font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{copy}</p>
              </article>
            ))}
          </div>

          <div className="metal-card mt-8 rounded-[1.6rem] p-6 sm:p-8">
            <p className="section-kicker">Pro standards</p>
            <h3 className="font-display mt-3 text-2xl text-white">Paint-safe methods, every visit</h3>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Two-bucket Grit Guard wash", "Wash media is separated from rinse water so grit stays off the paint."],
                ["pH-neutral snow foam", "Foam loosens road film before the contact wash, with chemistry that respects coatings and trim."],
                ["Plush Korean microfiber", "Soft towels for paint, glass, and interior surfaces, kept dedicated to the job."],
                ["Non-acid wheel cleaners", "Wheels and tires are cleaned without aggressive acid chemistry."],
                ["Dedicated interior brushes", "Ultra-soft brushes reach vents, seams, and tight console edges."],
                ["Inspection before payment", "The visit ends with a walk-around so you can see the result in person."],
              ].map(([title, copy]) => (
                <div key={title} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <p className="font-semibold text-white">{title}</p>
                  <p className="mt-2 text-sm leading-6 text-muted">{copy}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="service-area" className="scroll-mt-24 py-16">
        <div className="shell grid gap-6 lg:grid-cols-[1fr_0.9fr]">
          <div>
            <p className="section-kicker">Service area</p>
            <h2 className="font-display mt-3 text-3xl font-semibold text-white sm:text-4xl">
              {business.serviceArea.headline}
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-slate-300">{business.serviceArea.summary}</p>
            <div className="mt-6 rounded-2xl border border-brand/40 bg-brand/10 p-4 text-sm leading-6 text-white">
              Single branch today: {business.homeBase}. Quote requests from nearby cities and ZIP codes are welcome.
            </div>
          </div>
          <form onSubmit={checkArea} className="metal-card rounded-[1.5rem] p-6">
            <label htmlFor="area-query" className="text-sm font-semibold text-white">
              City or ZIP code
            </label>
            <p className="mt-2 text-sm leading-6 text-muted">{business.serviceArea.checkerPrompt}</p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                id="area-query"
                className="field"
                value={areaQuery}
                onChange={(event) => setAreaQuery(event.target.value)}
                placeholder="Tallahassee or 32301"
              />
              <button type="submit" className="btn-primary shrink-0">
                Check area
              </button>
            </div>
            {areaResult ? (
              <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-slate-200">
                <p>
                  {areaResult === "home"
                    ? business.serviceArea.homeBaseMessage
                    : areaResult === "nearby"
                      ? business.serviceArea.nearbyMessage
                      : business.serviceArea.unknownMessage}
                </p>
                {areaResult !== "unknown" ? (
                  <button
                    type="button"
                    className="btn-secondary mt-4"
                    onClick={() => scrollToId("quote")}
                  >
                    Continue to quote form
                  </button>
                ) : null}
              </div>
            ) : null}
          </form>
        </div>
      </section>

      <section id="quote" className="scroll-mt-24 py-16">
        <div className="shell grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="metal-card rounded-[1.6rem] p-6 sm:p-8">
            <p className="section-kicker">Instant quote</p>
            <h2 className="font-display mt-3 text-3xl font-semibold text-white">Build your request</h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              The total is an estimate. Final pricing is confirmed after we review vehicle condition and location.
              Service outside Tallahassee is reviewed request by request.
            </p>

            {confirmation ? (
              <div className="mt-6 rounded-[1.3rem] border border-brand/50 bg-brand/10 p-5">
                <p className="text-sm font-semibold tracking-[0.14em] text-brand-soft">REQUEST RECEIVED</p>
                <p className="font-display mt-2 text-3xl text-white">{confirmation.reference}</p>
                <ul className="mt-4 space-y-2 text-sm leading-6 text-slate-200">
                  <li>{confirmation.packageName}</li>
                  <li>{confirmation.sizeLabel}</li>
                  <li>{confirmation.duration}</li>
                  <li>{confirmation.vehicle}</li>
                  <li>{confirmation.location}</li>
                  <li>Estimated total: {formatUsd(confirmation.estimate)}</li>
                </ul>
                <p className="mt-4 text-sm leading-6 text-slate-300">
                  Keep this reference number. We will follow up by phone or email to confirm availability and timing.
                </p>
                <button
                  type="button"
                  className="btn-secondary mt-5"
                  onClick={() => setConfirmation(null)}
                >
                  Send another request
                </button>
              </div>
            ) : (
              <form className="mt-6 grid gap-4" onSubmit={submitQuote}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm text-slate-300">
                    Vehicle size
                    <select
                      className="field mt-2"
                      value={size}
                      onChange={(event) => setSize(event.target.value as VehicleSizeId)}
                    >
                      {vehicleSizes.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm text-slate-300">
                    Package
                    <select
                      className="field mt-2"
                      value={packageId}
                      onChange={(event) => setPackageId(event.target.value as PackageId)}
                    >
                      {packages.map((pkg) => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.tier}: {pkg.name}
                        </option>
                      ))}
                    </select>
                    <span className="mt-2 block text-muted">{selectedPackage.duration}</span>
                  </label>
                </div>

                <fieldset className="rounded-2xl border border-white/10 p-4">
                  <legend className="px-1 text-sm font-semibold text-white">Add-ons</legend>
                  <div className="mt-2 grid gap-3">
                    <label className="flex items-start gap-3 text-sm text-slate-300">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={addons.headlights}
                        onChange={(event) => setAddons((current) => ({ ...current, headlights: event.target.checked }))}
                      />
                      <span>Headlight Restoration · $79 / pair · 30 to 45 minutes</span>
                    </label>
                    <label className="flex items-start gap-3 text-sm text-slate-300">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={addons.engine}
                        onChange={(event) => setAddons((current) => ({ ...current, engine: event.target.checked }))}
                      />
                      <span>Engine Bay Detail · $50</span>
                    </label>
                    <label className="flex items-start gap-3 text-sm text-slate-300">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={addons.trim}
                        onChange={(event) => setAddons((current) => ({ ...current, trim: event.target.checked }))}
                      />
                      <span>
                        Exterior Trim Restoration · {included ? "Included in Deep Restoration" : "$45"}
                      </span>
                    </label>
                    <label className="text-sm text-slate-300">
                      Pet Hair Removal · $35–$60
                      {included ? " · included in Deep Restoration" : ""}
                      <select
                        className="field mt-2"
                        value={addons.petHair ?? ""}
                        onChange={(event) =>
                          setAddons((current) => ({
                            ...current,
                            petHair: (event.target.value || null) as PetHairTier | null,
                          }))
                        }
                      >
                        <option value="">Not needed</option>
                        {addonTiers.petHair.map((tier) => (
                          <option key={tier.id} value={tier.id}>
                            {tier.label} · {formatUsd(tier.price)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm text-slate-300">
                      Heavy Stain & Odor Extraction · $40–$75
                      {included ? " · included in Deep Restoration" : ""}
                      <select
                        className="field mt-2"
                        value={addons.stain ?? ""}
                        onChange={(event) =>
                          setAddons((current) => ({
                            ...current,
                            stain: (event.target.value || null) as StainTier | null,
                          }))
                        }
                      >
                        <option value="">Not needed</option>
                        {addonTiers.stain.map((tier) => (
                          <option key={tier.id} value={tier.id}>
                            {tier.label} · {formatUsd(tier.price)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-start gap-3 text-sm text-slate-300">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={addons.fleet}
                        onChange={(event) => setAddons((current) => ({ ...current, fleet: event.target.checked }))}
                      />
                      <span>Fleet & commercial inquiry · custom recurring pricing</span>
                    </label>
                  </div>
                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm text-slate-300">
                    Name
                    <input className="field mt-2" name="name" autoComplete="name" required />
                  </label>
                  <label className="text-sm text-slate-300">
                    Phone
                    <input className="field mt-2" name="phone" autoComplete="tel" required />
                  </label>
                  <label className="text-sm text-slate-300">
                    Email
                    <input className="field mt-2" name="email" type="email" autoComplete="email" required />
                  </label>
                  <label className="text-sm text-slate-300">
                    City / ZIP code
                    <input
                      className="field mt-2"
                      name="location"
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                      placeholder="Tallahassee or nearby ZIP"
                      required
                    />
                  </label>
                  <label className="text-sm text-slate-300 sm:col-span-2">
                    Vehicle year / make / model
                    <input className="field mt-2" name="vehicle" placeholder="2019 Honda CR-V" required />
                  </label>
                  <label className="text-sm text-slate-300">
                    Preferred date
                    <input className="field mt-2" name="preferredDate" type="date" />
                  </label>
                  <label className="text-sm text-slate-300">
                    Time window
                    <select className="field mt-2" name="timeWindow" defaultValue="Flexible">
                      {timeWindows.map((window) => (
                        <option key={window} value={window}>
                          {window}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="text-sm text-slate-300">
                  Notes
                  <textarea
                    className="field mt-2 min-h-28"
                    name="notes"
                    placeholder="Water and power access, parking, pet hair, stains, or extra vehicles."
                  />
                </label>
                <div className="hidden" aria-hidden="true">
                  <label>
                    Company
                    <input name="company" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>
                {error ? <p className="text-sm text-rose-300">{error}</p> : null}
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Sending request…" : "Submit quote request"}
                </button>
              </form>
            )}
          </div>

          <aside className="metal-card h-fit rounded-[1.6rem] p-6 lg:sticky lg:top-24">
            <p className="text-sm font-semibold tracking-[0.14em] text-brand-soft">LIVE ESTIMATE</p>
            <p className="font-display mt-3 text-5xl text-white">{formatUsd(total)}</p>
            <p className="mt-2 text-sm text-muted">
              {selectedPackage.name} · {selectedSize.label} · {selectedPackage.duration}
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-300">
              <li className="flex justify-between gap-3">
                <span>{selectedPackage.name}</span>
                <span>{formatUsd(packagePrice(packageId, size))}</span>
              </li>
              {lines.map((line) => (
                <li key={line.id} className="flex justify-between gap-3">
                  <span>{line.name}</span>
                  <span>{line.included ? "Included" : line.id === "fleet" ? "Custom" : formatUsd(line.price)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs leading-5 text-muted">
              Estimate only. We confirm the final price after reviewing the vehicle, access, and travel.
            </p>
          </aside>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 py-16">
        <div className="shell max-w-3xl">
          <p className="section-kicker">FAQ</p>
          <h2 className="font-display mt-3 text-3xl font-semibold text-white sm:text-4xl">Common questions</h2>
          <div className="mt-8 space-y-3">
            {faqs.map((item, index) => {
              const open = openFaq === index;
              return (
                <div key={item.q} className="metal-card rounded-2xl">
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    aria-expanded={open}
                    onClick={() => setOpenFaq(open ? null : index)}
                  >
                    <span className="font-semibold text-white">{item.q}</span>
                    <span className="text-brand-soft">{open ? "–" : "+"}</span>
                  </button>
                  {open ? <p className="px-5 pb-5 text-sm leading-6 text-slate-300">{item.a}</p> : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-white/10 bg-navy/95 p-3 backdrop-blur md:hidden">
        <a href="#quote" className="btn-primary min-w-0 flex-1">
          Get Instant Quote
        </a>
        <button
          type="button"
          className="btn-secondary shrink-0"
          aria-expanded={chatOpen}
          onClick={() => window.dispatchEvent(new Event(CHAT_TOGGLE_EVENT))}
        >
          {chatOpen ? "Close" : "Turbo"}
        </button>
      </div>
      <div className="h-24 md:hidden" />
    </main>
  );
}
