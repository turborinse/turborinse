"use client";

import { useState } from "react";

export function UnlockForm({
  action,
}: {
  action: (formData: FormData) => Promise<{ error: string }>;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <form
      className="mt-5 grid gap-3"
      action={async (formData) => {
        setPending(true);
        setError("");
        const result = await action(formData);
        setError(result.error);
        setPending(false);
      }}
    >
      <label className="text-sm text-slate-300">
        Inbox key
        <input className="field mt-2" name="key" type="password" autoComplete="current-password" required />
      </label>
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Checking…" : "Open inbox"}
      </button>
    </form>
  );
}
