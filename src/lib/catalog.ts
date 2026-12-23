export const vehicleSizes = [
  {
    id: "sedan",
    label: "Sedan / Coupe",
    shortLabel: "Sedan",
  },
  {
    id: "suv",
    label: "Mid-Size SUV / Truck",
    shortLabel: "SUV / Truck",
  },
  {
    id: "large",
    label: "Large SUV / Van / 3-Row",
    shortLabel: "Large / Van",
  },
] as const;

export type VehicleSizeId = (typeof vehicleSizes)[number]["id"];

export const packages = [
  {
    id: "refresh",
    tier: "Good",
    name: "Refresh Detail",
    duration: "1 to 1.5 hours",
    popular: false,
    summary: "A careful maintenance detail for a vehicle that is already in decent shape.",
    prices: { sedan: 139, suv: 169, large: 199 },
    includes: [
      "pH-neutral foam hand wash",
      "Wheel and tire deep clean",
      "Spray sealant",
      "Full interior vacuum",
      "Dash and console wipe-down",
      "Streak-free windows",
    ],
  },
  {
    id: "signature",
    tier: "Better",
    name: "Signature Full Detail",
    duration: "2 to 3 hours",
    popular: true,
    summary: "The full interior and exterior reset most drivers book.",
    prices: { sedan: 219, suv: 259, large: 299 },
    includes: [
      "Everything in Refresh Detail",
      "Iron decontamination",
      "Crevice and vent detailing with ultra-soft brushes",
      "Leather conditioning or upholstery refresh",
      "Door jambs",
      "Hydrophobic paint sealant",
      "Satin tire dressing",
    ],
  },
  {
    id: "restoration",
    tier: "Best",
    name: "Deep Restoration Detail",
    duration: "3.5 to 4.5 hours",
    popular: false,
    summary: "A longer visit for heavier soil, stains, pet hair, and tired trim.",
    prices: { sedan: 349, suv: 399, large: 449 },
    includes: [
      "Everything in Signature Full Detail",
      "Heavy stain and carpet extraction",
      "Steam sanitization",
      "Intensive pet hair removal",
      "Exterior trim restoration",
      "Extended paint protection",
    ],
  },
] as const;

export type PackageId = (typeof packages)[number]["id"];

export const addonTiers = {
  petHair: [
    { id: "light", label: "Light", price: 35 },
    { id: "moderate", label: "Moderate", price: 48 },
    { id: "heavy", label: "Heavy", price: 60 },
  ],
  stain: [
    { id: "light", label: "Light", price: 40 },
    { id: "moderate", label: "Moderate", price: 58 },
    { id: "heavy", label: "Heavy", price: 75 },
  ],
} as const;

export type PetHairTier = (typeof addonTiers.petHair)[number]["id"];
export type StainTier = (typeof addonTiers.stain)[number]["id"];

export const fixedAddons = [
  {
    id: "headlights",
    name: "Headlight Restoration",
    price: 79,
    priceLabel: "$79 / pair",
    duration: "30 to 45 minutes",
    description:
      "Multi-stage wet sanding, compounding and polishing, then a UV ceramic seal for clearer lenses and safer night driving.",
  },
  {
    id: "engine",
    name: "Engine Bay Detail",
    price: 50,
    priceLabel: "$50",
    description: "A careful engine-bay clean that lifts dust and road film without soaking sensitive components.",
  },
  {
    id: "trim",
    name: "Exterior Trim Restoration",
    price: 45,
    priceLabel: "$45",
    description: "Restore faded exterior plastic and rubber trim so it reads darker and more even.",
  },
] as const;

export type FixedAddonId = (typeof fixedAddons)[number]["id"];

export const timeWindows = [
  "Morning (8–11)",
  "Midday (11–2)",
  "Afternoon (2–5)",
  "Flexible",
] as const;

export type TimeWindow = (typeof timeWindows)[number];

export const quoteStatuses = ["New", "Contacted", "Scheduled", "Completed"] as const;
export type QuoteStatus = (typeof quoteStatuses)[number];

export type AddonSelection = {
  headlights: boolean;
  engine: boolean;
  trim: boolean;
  petHair: PetHairTier | null;
  stain: StainTier | null;
  fleet: boolean;
};

export const emptyAddons: AddonSelection = {
  headlights: false,
  engine: false,
  trim: false,
  petHair: null,
  stain: null,
  fleet: false,
};

export function isVehicleSize(value: string): value is VehicleSizeId {
  return vehicleSizes.some((size) => size.id === value);
}

export function isPackageId(value: string): value is PackageId {
  return packages.some((pkg) => pkg.id === value);
}

export function isQuoteStatus(value: string): value is QuoteStatus {
  return quoteStatuses.some((status) => status === value);
}

export function isTimeWindow(value: string): value is TimeWindow {
  return timeWindows.some((window) => window === value);
}

export function packageById(id: PackageId) {
  return packages.find((pkg) => pkg.id === id)!;
}

export function sizeById(id: VehicleSizeId) {
  return vehicleSizes.find((size) => size.id === id)!;
}

export function packagePrice(packageId: PackageId, size: VehicleSizeId): number {
  return packageById(packageId).prices[size];
}

export function restorationIncludes(packageId: PackageId) {
  return packageId === "restoration";
}

export function addonLines(packageId: PackageId, addons: AddonSelection) {
  const included = restorationIncludes(packageId);
  const lines: { id: string; name: string; price: number; included: boolean }[] = [];

  if (addons.headlights) {
    lines.push({ id: "headlights", name: "Headlight Restoration (pair)", price: 79, included: false });
  }
  if (addons.engine) {
    lines.push({ id: "engine", name: "Engine Bay Detail", price: 50, included: false });
  }
  if (addons.trim) {
    lines.push({
      id: "trim",
      name: "Exterior Trim Restoration",
      price: included ? 0 : 45,
      included,
    });
  }
  if (addons.petHair) {
    const tier = addonTiers.petHair.find((item) => item.id === addons.petHair)!;
    lines.push({
      id: "petHair",
      name: `Pet Hair Removal (${tier.label})`,
      price: included ? 0 : tier.price,
      included,
    });
  }
  if (addons.stain) {
    const tier = addonTiers.stain.find((item) => item.id === addons.stain)!;
    lines.push({
      id: "stain",
      name: `Heavy Stain & Odor Extraction (${tier.label})`,
      price: included ? 0 : tier.price,
      included,
    });
  }
  if (addons.fleet) {
    lines.push({
      id: "fleet",
      name: "Fleet & Commercial Inquiry",
      price: 0,
      included: false,
    });
  }

  return lines;
}

export function estimateTotal(packageId: PackageId, size: VehicleSizeId, addons: AddonSelection) {
  const base = packagePrice(packageId, size);
  const extras = addonLines(packageId, addons).reduce((sum, line) => sum + line.price, 0);
  return base + extras;
}

export function formatUsd(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function parseAddonSelection(value: unknown): AddonSelection | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const petHair = input.petHair;
  const stain = input.stain;
  const petOk =
    petHair === null ||
    petHair === undefined ||
    addonTiers.petHair.some((tier) => tier.id === petHair);
  const stainOk =
    stain === null || stain === undefined || addonTiers.stain.some((tier) => tier.id === stain);
  if (!petOk || !stainOk) return null;
  return {
    headlights: input.headlights === true,
    engine: input.engine === true,
    trim: input.trim === true,
    petHair: (petHair as PetHairTier | null | undefined) ?? null,
    stain: (stain as StainTier | null | undefined) ?? null,
    fleet: input.fleet === true,
  };
}
