import { Suspense } from "react";
import { QuotesInbox } from "@/components/QuotesInbox";

export const metadata = {
  title: "Quote requests | Turbo Rinse Detail & Restoration",
  robots: { index: false, follow: false },
};

export default function QuotesPage() {
  return (
    <Suspense
      fallback={
        <main className="shell py-16 text-slate-300">
          <p>Loading quote requests…</p>
        </main>
      }
    >
      <QuotesInbox />
    </Suspense>
  );
}
