/**
 * Editable business details for Turbo Rinse Detail & Restoration.
 * Update this file when the phone, email, hours, social links, or service-area copy change.
 */
export const business = {
  name: "Turbo Rinse Detail & Restoration",
  shortName: "Turbo Rinse",
  tagline: "Mobile car detailing and restoration",
  homeBase: "Tallahassee, Florida",
  homeBaseShort: "Tallahassee, FL",
  branchNote: "One home-base branch in Tallahassee. Service is not limited to the city.",
  phoneDisplay: "(448) 488-6832",
  phoneHref: "tel:+14484886832",
  email: "turborinsedetailingrestoration@gmail.com",
  hours: "By appointment. Request a date and time window on the quote form.",
  hoursShort: "By appointment",
  social: {
    instagram: "",
    facebook: "",
    google: "",
  },
  serviceArea: {
    headline: "Based in Tallahassee. Not limited to Tallahassee.",
    summary:
      "Turbo Rinse is based in Tallahassee, Florida, with one branch today. We are not limited to Tallahassee, and we welcome quote requests from surrounding communities.",
    checkerPrompt:
      "Enter a city or ZIP code. We will tell you whether it is our Tallahassee home base or a nearby request we will review, then carry that location into the quote form.",
    homeBaseMessage:
      "You are in our Tallahassee home base. We come to your driveway or workplace.",
    nearbyMessage:
      "Thanks. We review requests outside Tallahassee. Submit a quote with this location and we will confirm whether we can come to you.",
    unknownMessage:
      "Enter a city name or a 5-digit ZIP code so we can check the request.",
  },
} as const;

export type Business = typeof business;
