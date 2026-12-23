import {
  addonLines,
  estimateTotal,
  formatUsd,
  packageById,
  packagePrice,
  packages,
  sizeById,
  type AddonSelection,
  type PackageId,
  type VehicleSizeId,
} from "@/lib/catalog";

export type ChatAction =
  | { type: "menu" }
  | { type: "find"; size?: VehicleSizeId }
  | { type: "faq"; id: FaqId }
  | { type: "contact" }
  | { type: "quote" };

export type FaqId = "time" | "travel" | "water" | "headlights" | "contact";

export type ChatReply = {
  text: string;
  actions: { label: string; action: ChatAction }[];
};

const followUps: ChatReply["actions"] = [
  { label: "Find My Package & Price", action: { type: "find" } },
  { label: "Quick Answers", action: { type: "menu" } },
  { label: "Call or Email Us", action: { type: "contact" } },
];

export const faqAnswers: Record<FaqId, string> = {
  time: "A dedicated 2-person crew works on every vehicle at the same time. Refresh Detail takes 1 to 1.5 hours. Signature Full Detail takes 2 to 3 hours. Deep Restoration Detail takes 3.5 to 4.5 hours. Headlight Restoration takes 30 to 45 minutes.",
  travel:
    "Turbo Rinse is based in Tallahassee and is not limited to the city. Nearby requests are welcome. Enter your city or ZIP on the quote form and we will confirm whether we can come to you.",
  water:
    "A nearby outdoor spigot and a standard outlet help, especially for extraction and steam. Tell us what is available in the quote notes. We confirm the setup before we arrive.",
  headlights:
    "Headlight Restoration is $79 per pair and takes 30 to 45 minutes. The process is multi-stage wet sanding, compounding and polishing, then a UV ceramic seal for clearer lenses and safer night driving.",
  contact:
    "Call (448) 488-6832 or email turborinsedetailingrestoration@gmail.com. You can also send a quote request and we will follow up.",
};

export function answerQuestion(raw: string): ChatReply {
  const text = raw.toLowerCase();

  if (/(headlight|lens|yellow)/.test(text)) {
    return { text: faqAnswers.headlights, actions: followUps };
  }
  if (/(pet hair|pet)/.test(text)) {
    return {
      text: "Pet Hair Removal is $35 to $60, depending on coverage. Deep Restoration Detail already includes intensive pet hair removal. I can add it while we build your package price.",
      actions: [
        { label: "Find My Package & Price", action: { type: "find" } },
        { label: "Start Over", action: { type: "menu" } },
      ],
    };
  }
  if (/(stain|odor|smell|extraction)/.test(text)) {
    return {
      text: "Heavy Stain and Odor Extraction is $40 to $75. Deep Restoration Detail already includes heavy stain and carpet extraction. I can add it while we build your package price.",
      actions: [
        { label: "Find My Package & Price", action: { type: "find" } },
        { label: "Start Over", action: { type: "menu" } },
      ],
    };
  }
  if (/(how long|hours|time|duration|take)/.test(text)) {
    return { text: faqAnswers.time, actions: followUps };
  }
  if (/(tallahassee|travel|area|zip|nearby|where)/.test(text)) {
    return { text: faqAnswers.travel, actions: followUps };
  }
  if (/(water|power|outlet|spigot|hose)/.test(text)) {
    return { text: faqAnswers.water, actions: followUps };
  }
  if (/(phone|email|call|contact)/.test(text)) {
    return { text: faqAnswers.contact, actions: [{ label: "Start Over", action: { type: "menu" } }] };
  }
  if (/(fleet|commercial|dealership|van)/.test(text) && !/(suv|truck)/.test(text)) {
    return {
      text: "Fleet and commercial work uses custom recurring pricing for local businesses, service vans, and dealerships. Send a quote request and note the vehicle count.",
      actions: [
        { label: "Open Quote Form", action: { type: "quote" } },
        { label: "Start Over", action: { type: "menu" } },
      ],
    };
  }
  if (/(rain|weather|storm)/.test(text)) {
    return {
      text: "We watch the forecast. If weather would make exterior work unsafe or leave the finish compromised, we reschedule. Interior work may still go ahead when the vehicle can stay covered or in a garage.",
      actions: followUps,
    };
  }
  if (/(book|booking|schedule|appointment|quote)/.test(text)) {
    return {
      text: "You can build a package price here, then send those choices to the quote form. Add your name, phone, email, vehicle, and preferred time, and we will follow up.",
      actions: [
        { label: "Find My Package & Price", action: { type: "find" } },
        { label: "Open Quote Form", action: { type: "quote" } },
      ],
    };
  }
  if (/(suv|truck)/.test(text)) {
    return {
      text: `For a Mid-Size SUV or Truck, Refresh Detail is ${formatUsd(packagePrice("refresh", "suv"))}, Signature Full Detail is ${formatUsd(packagePrice("signature", "suv"))}, and Deep Restoration Detail is ${formatUsd(packagePrice("restoration", "suv"))}. A Large SUV, van, or 3-row is priced higher. I can walk you through the exact size.`,
      actions: [
        { label: "Price a Mid-Size SUV / Truck", action: { type: "find", size: "suv" } },
        { label: "Price a Large SUV / Van / 3-Row", action: { type: "find", size: "large" } },
        { label: "Start Over", action: { type: "menu" } },
      ],
    };
  }
  if (/(sedan|coupe|car)/.test(text)) {
    return {
      text: `For a Sedan or Coupe, Refresh Detail is ${formatUsd(packagePrice("refresh", "sedan"))}, Signature Full Detail is ${formatUsd(packagePrice("signature", "sedan"))}, and Deep Restoration Detail is ${formatUsd(packagePrice("restoration", "sedan"))}.`,
      actions: [
        { label: "Price a Sedan / Coupe", action: { type: "find", size: "sedan" } },
        { label: "Start Over", action: { type: "menu" } },
      ],
    };
  }
  if (/(price|pricing|cost|how much|package)/.test(text)) {
    const sedan = packages
      .map((pkg) => `${pkg.name} ${formatUsd(pkg.prices.sedan)}`)
      .join(", ");
    return {
      text: `Sedan and Coupe prices are ${sedan}. SUV, truck, and larger vehicles are higher. I can match the price to your vehicle size and add-ons.`,
      actions: [
        { label: "Find My Package & Price", action: { type: "find" } },
        { label: "Start Over", action: { type: "menu" } },
      ],
    };
  }

  return {
    text: "I can help with package prices, timing, travel, water and power, headlights, fleet requests, weather, or booking. Choose a quick reply, or ask in your own words.",
    actions: followUps,
  };
}

export function estimateSummary(size: VehicleSizeId, packageId: PackageId, addons: AddonSelection) {
  const pkg = packageById(packageId);
  const sizeLabel = sizeById(size).label;
  const total = estimateTotal(packageId, size, addons);
  const extras = addonLines(packageId, addons)
    .map((line) => {
      if (line.included) return `${line.name}: included`;
      if (line.id === "fleet") return `${line.name}: custom pricing`;
      return `${line.name}: ${formatUsd(line.price)}`;
    })
    .join(". ");
  const extraText = extras ? ` Add-ons: ${extras}.` : "";
  return `${pkg.name} for a ${sizeLabel} is ${formatUsd(total)}, with a 2-person crew time of ${pkg.duration}.${extraText}`;
}
