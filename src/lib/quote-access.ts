import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";

const COOKIE = "tr_quotes_session";
const SESSION_HOURS = 12;

function inboxKey() {
  return process.env.QUOTES_INBOX_KEY?.trim() ?? "";
}

function published() {
  return Boolean(process.env.CURSOR_APP_ID?.trim() || process.env.RAILWAY_ENVIRONMENT_ID?.trim());
}

export function inboxMode(): "locked" | "local-open" | "unconfigured" {
  if (inboxKey() !== "") return "locked";
  if (!published()) return "local-open";
  return "unconfigured";
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function safeEqual(left: string, right: string) {
  const a = createHash("sha256").update(left).digest();
  const b = createHash("sha256").update(right).digest();
  return timingSafeEqual(a, b);
}

export async function hasInboxAccess() {
  const mode = inboxMode();
  if (mode === "local-open") return true;
  if (mode === "unconfigured") return false;
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value ?? "";
  if (token.length < 20) return false;
  const rows = await sql<{ token_hash: string }>(
    `select token_hash from quote_sessions
     where token_hash = $1 and expires_at > now()`,
    [hashToken(token)],
  );
  return rows.length > 0;
}

export async function openInboxSession(candidate: string) {
  const key = inboxKey();
  if (key === "" || !safeEqual(candidate, key)) return false;
  const token = randomBytes(32).toString("hex");
  await sql(`delete from quote_sessions where expires_at <= now()`);
  await sql(
    `insert into quote_sessions (token_hash, expires_at)
     values ($1, now() + make_interval(hours => $2::int))`,
    [hashToken(token), SESSION_HOURS],
  );
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: published(),
    path: "/",
    maxAge: SESSION_HOURS * 60 * 60,
  });
  return true;
}

export async function closeInboxSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value ?? "";
  if (token) {
    await sql(`delete from quote_sessions where token_hash = $1`, [hashToken(token)]);
  }
  jar.delete(COOKIE);
}
