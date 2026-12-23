import {
  emptyAddons,
  isPackageId,
  isVehicleSize,
  parseAddonSelection,
  type AddonSelection,
  type PackageId,
  type VehicleSizeId,
} from "@/lib/catalog";

export const QUOTE_PREFILL_KEY = "tr-quote-prefill";
export const QUOTE_PREFILL_EVENT = "tr-quote-prefill";
export const CHAT_TOGGLE_EVENT = "tr-chat-toggle";
export const CHAT_STATE_EVENT = "tr-chat-state";

export type QuotePrefill = {
  size: VehicleSizeId;
  packageId: PackageId;
  addons: AddonSelection;
};

export function saveQuotePrefill(prefill: QuotePrefill) {
  sessionStorage.setItem(QUOTE_PREFILL_KEY, JSON.stringify(prefill));
  window.dispatchEvent(new Event(QUOTE_PREFILL_EVENT));
}

export function readQuotePrefill(): QuotePrefill | null {
  const raw = sessionStorage.getItem(QUOTE_PREFILL_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<QuotePrefill>;
    if (!parsed.size || !isVehicleSize(parsed.size)) return null;
    if (!parsed.packageId || !isPackageId(parsed.packageId)) return null;
    const addons = parseAddonSelection(parsed.addons) ?? emptyAddons;
    return { size: parsed.size, packageId: parsed.packageId, addons };
  } catch {
    return null;
  }
}

export function clearQuotePrefill() {
  sessionStorage.removeItem(QUOTE_PREFILL_KEY);
}
