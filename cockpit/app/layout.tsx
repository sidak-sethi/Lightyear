import "./globals.css";
import Providers from "../components/Providers";
import type { Metadata } from "next";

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
    <html lang="en">
      <body className="bg-gray-900 text-white min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}