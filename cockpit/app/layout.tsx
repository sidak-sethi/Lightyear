import "./globals.css";
import Providers from "../components/Providers";
import type { Metadata } from "next";
import { Inter, Outfit, JetBrains_Mono } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lightyear | DeFi Cockpit",
  description: "Frictionless, compliant DeFi aggregator for India.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-base text-text-main min-h-screen selection:bg-primary/30 selection:text-white antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}