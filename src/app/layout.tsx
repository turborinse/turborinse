import type { Metadata } from "next";
import { Outfit, Source_Sans_3 } from "next/font/google";
import { ChatAssistant } from "@/components/ChatAssistant";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { business } from "@/config/business";
import "./globals.css";

const display = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
});

const body = Source_Sans_3({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${business.name} | Mobile Detailing in Tallahassee, FL`,
  description:
    "Mobile car detailing and restoration based in Tallahassee, Florida. We come to your driveway or workplace, with quote requests welcome from surrounding areas.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <head>
        <meta property="og:title" content="Turbo Rinse Detail & Restoration" />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
        <ChatAssistant />
      </body>
    </html>
  );
}
