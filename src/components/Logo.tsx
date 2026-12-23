type LogoProps = {
  className?: string;
  size?: "nav" | "hero" | "footer";
};

const sizes = {
  nav: "h-16 w-auto sm:h-20",
  hero: "h-36 w-auto sm:h-44",
  footer: "h-24 w-auto sm:h-28",
};

export function Logo({ className = "", size = "nav" }: LogoProps) {
  return (
    // Official artwork includes its own navy field, matched to the page background.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo.png"
      alt="Turbo Rinse Detail & Restoration"
      className={`${sizes[size]} ${className}`}
    />
  );
}
