import Link from "next/link";
import { Logo } from "@/components/Logo";
import { business } from "@/config/business";

const links = [
  { href: "/#services", label: "Services & Pricing" },
  { href: "/#restoration", label: "Restoration" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#service-area", label: "Service Area" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#quote", label: "Instant Quote" },
];

export function SiteFooter() {
  const socials = [
    { label: "Instagram", href: business.social.instagram },
    { label: "Facebook", href: business.social.facebook },
    { label: "Google", href: business.social.google },
  ].filter((item) => item.href);

  return (
    <footer className="mt-8 border-t border-white/10 bg-navy">
      <div className="shell grid gap-8 py-12 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Logo size="footer" />
          <p className="mt-4 max-w-sm text-sm leading-6 text-muted">
            Mobile detailing and restoration. Home base: {business.homeBase}. {business.branchNote}
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold tracking-wide text-white">Explore</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold tracking-wide text-white">Contact</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>
              <a href={business.phoneHref} className="hover:text-white">
                {business.phoneDisplay}
              </a>
            </li>
            <li>
              <a href={`mailto:${business.email}`} className="hover:text-white">
                {business.email}
              </a>
            </li>
            <li>{business.hours}</li>
            {socials.map((item) => (
              <li key={item.label}>
                <a href={item.href} className="hover:text-white">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">
            Shop inbox: <Link href="/quotes" className="underline decoration-white/20 hover:text-white">Quote requests</Link>
          </p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="shell flex flex-col gap-2 py-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {business.name}</p>
          <p>Tallahassee home base · Mobile service · Surrounding areas by request</p>
        </div>
      </div>
    </footer>
  );
}
