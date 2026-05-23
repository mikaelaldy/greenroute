import type { Metadata } from "next";
import { Playfair_Display, Outfit } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GreenRoute — Premium Eco-Travel Companion | World Cup 2026",
  description: "Plan greener travel routes, calculate emissions, and generate match-day timelines between host cities for the 2026 World Cup.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${outfit.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 z-50 bg-white text-emerald-800 font-bold px-4 py-2 rounded-xl border border-stone-200 shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}

