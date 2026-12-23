import { io } from "next/cache";
import { addonLines, formatUsd, packageById, quoteStatuses, sizeById } from "@/lib/catalog";
import { hasInboxAccess, inboxMode } from "@/lib/quote-access";
import { listQuotes, type QuoteRecord } from "@/lib/quotes";
import { changeQuoteStatus, lockInbox, unlockInbox } from "@/app/quotes/actions";
import { UnlockForm } from "@/components/UnlockForm";

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/New_York",
  }).format(date);
}

function QuoteCard({ quote }: { quote: QuoteRecord }) {
  const pkg = packageById(quote.package_id);
  const size = sizeById(quote.vehicle_size);
  const lines = addonLines(quote.package_id, quote.addons);

  return (
    <article className="metal-card rounded-[1.4rem] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-2xl text-white">{quote.reference}</p>
          <p className="mt-1 text-sm text-muted">{formatWhen(quote.created_at)}</p>
        </div>
        <form action={changeQuoteStatus} className="flex items-center gap-2">
          <input type="hidden" name="id" value={quote.id} />
          <label className="text-sm text-slate-300">
            Status
            <select className="field mt-1 min-w-40" name="status" defaultValue={quote.status}>
              {quoteStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn-secondary mt-6">
            Save
          </button>
        </form>
      </div>
      <dl className="mt-4 grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
        <div>
          <dt className="text-muted">Customer</dt>
          <dd className="text-white">{quote.name}</dd>
          <dd>{quote.phone}</dd>
          <dd>{quote.email}</dd>
        </div>
        <div>
          <dt className="text-muted">Visit</dt>
          <dd className="text-white">{quote.vehicle}</dd>
          <dd>{size.label}</dd>
          <dd>{quote.location}</dd>
          <dd>
            {quote.preferred_date || "Date flexible"}
            {quote.time_window ? ` · ${quote.time_window}` : ""}
          </dd>
        </div>
      </dl>
      <p className="mt-4 text-sm text-slate-200">
        {pkg.name} · {pkg.duration} · Estimate {formatUsd(quote.estimate_cents / 100)}
      </p>
      {lines.length > 0 ? (
        <ul className="mt-2 text-sm text-muted">
          {lines.map((line) => (
            <li key={line.id}>
              {line.name}
              {line.included ? " (included)" : line.id === "fleet" ? " (custom pricing)" : ` · ${formatUsd(line.price)}`}
            </li>
          ))}
        </ul>
      ) : null}
      {quote.notes ? <p className="mt-3 text-sm leading-6 text-slate-300">{quote.notes}</p> : null}
    </article>
  );
}

export async function QuotesInbox() {
  await io();
  const mode = inboxMode();
  const allowed = await hasInboxAccess();

  if (!allowed) {
    return (
      <main className="shell py-16">
        <div className="metal-card mx-auto max-w-lg rounded-[1.5rem] p-6">
          <p className="section-kicker">Shop inbox</p>
          <h1 className="font-display mt-3 text-3xl text-white">Quote requests</h1>
          {mode === "unconfigured" ? (
            <p className="mt-4 text-sm leading-6 text-slate-300">
              The quotes inbox is locked until the shop access key is available on the published app.
            </p>
          ) : (
            <>
              <p className="mt-4 text-sm leading-6 text-slate-300">
                This page lists customer quote requests. Enter the shop inbox key to open it.
              </p>
              <UnlockForm action={unlockInbox} />
            </>
          )}
        </div>
      </main>
    );
  }

  const quotes = await listQuotes();

  return (
    <main className="shell py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-kicker">Shop inbox</p>
          <h1 className="font-display mt-2 text-4xl text-white">Quote requests</h1>
          <p className="mt-2 text-sm text-muted">
            {quotes.length} saved {quotes.length === 1 ? "request" : "requests"}
          </p>
        </div>
        {mode === "locked" ? (
          <form action={lockInbox}>
            <button type="submit" className="btn-secondary">
              Lock inbox
            </button>
          </form>
        ) : (
          <p className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-xs text-amber-100">
            Local preview: the inbox is open because no access key is set on this machine.
          </p>
        )}
      </div>
      <div className="mt-8 grid gap-4">
        {quotes.length === 0 ? (
          <p className="metal-card rounded-2xl p-6 text-slate-300">No quote requests yet.</p>
        ) : (
          quotes.map((quote) => <QuoteCard key={quote.id} quote={quote} />)
        )}
      </div>
    </main>
  );
}
