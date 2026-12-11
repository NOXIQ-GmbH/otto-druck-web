import type { Metadata } from "next";
import "./globals.css";
import "./smartphone.css";
import BackToTop from "@/components/back-to-top";
import CookieConsent from "@/components/cookie-consent";
export const metadata: Metadata = {
  metadataBase: new URL("https://otto-druck.de"),
  title: {
    default: "OTTO-Druck | Druck & Medien aus Dresden",
    template: "%s | OTTO-Druck",
  },
  description: "Druckprodukte, Gestaltung und personalisierte Mailings – persönlich betreut von OTTO-Druck in Dresden.",
  robots: { index: true, follow: true },
  manifest: "/otto-druck.webmanifest",
  appleWebApp: { capable: true, title: "OTTO-Druck", statusBarStyle: "default" },
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg", apple: "/assets/otto-app-180.png" },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="de"><body>{children}<BackToTop/><CookieConsent/></body></html>; }
