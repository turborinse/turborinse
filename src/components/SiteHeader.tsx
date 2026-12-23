"use client";

import Link from "next/link";
import { useState } from "react";
import { Logo } from "@/components/Logo";

const links = [
  { href: "/#services", label: "Services & Pricing" },
  { href: "/#restoration", label: "Restoration" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#service-area", label: "Service Area" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy">
      <div className="shell flex items-center justify-between gap-4 py-3">
        <Link href="/" className="shrink-0" onClick={() => setOpen(false)}>
          <Logo />
        </Link>
        <nav className="hidden items-center gap-5 lg:flex" aria-label="Primary">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-300 transition hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/#quote" className="btn-primary hidden sm:inline-flex">
            Get Instant Quote
          </Link>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            <span className="sr-only">Menu</span>
            <span className="flex flex-col gap-1.5">
              <span className="block h-0.5 w-5 bg-white" />
              <span className="block h-0.5 w-5 bg-white" />
              <span className="block h-0.5 w-5 bg-white" />
            </span>
          </button>
        </div>
      </div>
      {open ? (
        <nav id="mobile-nav" className="border-t border-white/10 px-4 py-4 lg:hidden" aria-label="Mobile">
          <div className="shell flex flex-col gap-3">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-xl px-2 py-2 text-base text-slate-200"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <Link href="/#quote" className="btn-primary" onClick={() => setOpen(false)}>
              Get Instant Quote
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
