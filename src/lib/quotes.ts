import { randomBytes, randomUUID } from "node:crypto";
import {
  estimateTotal,
  isPackageId,
  isQuoteStatus,
  isTimeWindow,
  isVehicleSize,
  packageById,
  parseAddonSelection,
  sizeById,
  type AddonSelection,
  type PackageId,
  type QuoteStatus,
  type VehicleSizeId,
} from "@/lib/catalog";
import { sql } from "@/lib/db";

export type QuoteRecord = {
  id: string;
  reference: string;
  status: QuoteStatus;
  name: string;
  phone: string;
  email: string;
  location: string;
  vehicle: string;
  vehicle_size: VehicleSizeId;
  package_id: PackageId;
  addons: AddonSelection;
  preferred_date: string | null;
  time_window: string | null;
  notes: string | null;
  estimate_cents: number;
  fleet_inquiry: boolean;
  created_at: string;
  updated_at: string;
};

export type QuoteInput = {
  name: string;
  phone: string;
  email: string;
  location: string;
  vehicle: string;
  vehicleSize: VehicleSizeId;
  packageId: PackageId;
  addons: AddonSelection;
  preferredDate: string;
  timeWindow: string;
  notes: string;
};

const recentByKey = new Map<string, number[]>();

function clean(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function digits(value: string) {
  return value.replace(/\D/g, "");
}

export function validateQuoteInput(body: unknown): { ok: true; value: QuoteInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Send the quote request as a form submission." };
  }
  const input = body as Record<string, unknown>;
  if (clean(input.company, 80) !== "") {
    return { ok: false, error: "The request could not be accepted." };
  }

  const name = clean(input.name, 80);
  const phone = clean(input.phone, 30);
  const email = clean(input.email, 120).toLowerCase();
  const location = clean(input.location, 80);
  const vehicle = clean(input.vehicle, 120);
  const vehicleSize = clean(input.vehicleSize, 20);
  const packageId = clean(input.packageId, 30);
  const preferredDate = clean(input.preferredDate, 20);
  const timeWindow = clean(input.timeWindow, 40);
  const notes = typeof input.notes === "string" ? input.notes.trim().slice(0, 1000) : "";
  const addons = parseAddonSelection(input.addons);

  if (name.length < 2) return { ok: false, error: "Enter your name." };
  if (digits(phone).length < 10) return { ok: false, error: "Enter a phone number with at least 10 digits." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email address." };
  if (location.length < 2) return { ok: false, error: "Enter a city or ZIP code." };
  if (vehicle.length < 2) return { ok: false, error: "Enter the vehicle year, make, and model." };
  if (!isVehicleSize(vehicleSize)) return { ok: false, error: "Choose a vehicle size." };
  if (!isPackageId(packageId)) return { ok: false, error: "Choose a package." };
  if (!addons) return { ok: false, error: "Check the add-on selections and try again." };
  if (preferredDate && !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
    return { ok: false, error: "Choose a valid preferred date." };
  }
  if (timeWindow && !isTimeWindow(timeWindow)) {
    return { ok: false, error: "Choose a time window." };
  }

  return {
    ok: true,
    value: {
      name,
      phone,
      email,
      location,
      vehicle,
      vehicleSize,
      packageId,
      addons,
      preferredDate,
      timeWindow,
      notes,
    },
  };
}

export function rateLimit(key: string, limit = 8, windowMs = 60 * 60 * 1000) {
  const now = Date.now();
  const recent = (recentByKey.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    recentByKey.set(key, recent);
    return false;
  }
  recent.push(now);
  recentByKey.set(key, recent);
  return true;
}

function makeReference() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let code = "";
  for (const byte of bytes) code += alphabet[byte % alphabet.length];
  return `TR-${code}`;
}

export async function createQuote(input: QuoteInput) {
  const estimate = estimateTotal(input.packageId, input.vehicleSize, input.addons);
  const id = randomUUID();
  let reference = makeReference();

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const rows = await sql<QuoteRecord>(
        `insert into quote_requests (
          id, reference, status, name, phone, email, location, vehicle,
          vehicle_size, package_id, addons, preferred_date, time_window, notes,
          estimate_cents, fleet_inquiry
        ) values (
          $1, $2, 'New', $3, $4, $5, $6, $7,
          $8, $9, $10::jsonb, $11, $12, $13,
          $14, $15
        )
        returning *`,
        [
          id,
          reference,
          input.name,
          input.phone,
          input.email,
          input.location,
          input.vehicle,
          input.vehicleSize,
          input.packageId,
          JSON.stringify(input.addons),
          input.preferredDate || null,
          input.timeWindow || null,
          input.notes || null,
          estimate * 100,
          input.addons.fleet,
        ],
      );
      return rows[0];
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (!message.toLowerCase().includes("unique") && !message.toLowerCase().includes("duplicate")) {
        throw error;
      }
      reference = makeReference();
    }
  }

  throw new Error("Could not create a unique request reference.");
}

function asIso(value: string | Date) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function normalizeQuote(row: QuoteRecord): QuoteRecord {
  const addons =
    typeof row.addons === "string"
      ? parseAddonSelection(JSON.parse(row.addons))
      : parseAddonSelection(row.addons);
  return {
    ...row,
    addons: addons ?? {
      headlights: false,
      engine: false,
      trim: false,
      petHair: null,
      stain: null,
      fleet: false,
    },
    created_at: asIso(row.created_at),
    updated_at: asIso(row.updated_at),
  };
}

export async function listQuotes() {
  const rows = await sql<QuoteRecord>(
    `select * from quote_requests order by created_at desc limit 200`,
  );
  return rows.map(normalizeQuote);
}

export async function updateQuoteStatus(id: string, status: string) {
  if (!isQuoteStatus(status)) return null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = await sql<QuoteRecord>(
    `update quote_requests
     set status = $2, updated_at = now()
     where id = $1
     returning *`,
    [id, status],
  );
  return rows[0] ?? null;
}

export function quoteSummary(record: QuoteRecord) {
  const pkg = packageById(record.package_id);
  const size = sizeById(record.vehicle_size);
  return {
    packageName: pkg.name,
    sizeLabel: size.label,
    estimate: record.estimate_cents / 100,
  };
}
