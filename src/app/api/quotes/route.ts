import { createQuote, rateLimit, validateQuoteInput } from "@/lib/quotes";

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > 20_000) {
    return Response.json({ error: "That request is too large." }, { status: 413 });
  }

  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "local";
  if (!rateLimit(`quote:${ip}`)) {
    return Response.json(
      { error: "Too many quote requests from this connection. Try again later." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send the quote request as JSON." }, { status: 400 });
  }

  const parsed = validateQuoteInput(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const record = await createQuote(parsed.value);
    return Response.json({
      reference: record.reference,
      estimate: record.estimate_cents / 100,
      status: record.status,
    });
  } catch {
    return Response.json(
      { error: "The quote request could not be saved. Please try again." },
      { status: 500 },
    );
  }
}
