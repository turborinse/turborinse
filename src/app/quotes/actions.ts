"use server";

import { revalidatePath } from "next/cache";
import { closeInboxSession, hasInboxAccess, openInboxSession } from "@/lib/quote-access";
import { rateLimit, updateQuoteStatus } from "@/lib/quotes";

export async function unlockInbox(formData: FormData) {
  if (!rateLimit("inbox-unlock", 12, 15 * 60 * 1000)) {
    return { error: "Too many attempts. Wait a few minutes and try again." };
  }
  const key = String(formData.get("key") ?? "");
  const opened = await openInboxSession(key);
  if (!opened) return { error: "That inbox key was not accepted." };
  revalidatePath("/quotes");
  return { error: "" };
}

export async function lockInbox() {
  await closeInboxSession();
  revalidatePath("/quotes");
}

export async function changeQuoteStatus(formData: FormData) {
  if (!(await hasInboxAccess())) return;
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  await updateQuoteStatus(id, status);
  revalidatePath("/quotes");
}
