import "@fontsource/plus-jakarta-sans/latin-400.css";
import "@fontsource/plus-jakarta-sans/latin-500.css";
import "@fontsource/plus-jakarta-sans/latin-600.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { OffdueProvider } from "@/components/auth-provider";
import { ServiceWorker } from "@/components/service-worker";

export const metadata: Metadata = {
  title: "Offdue — Private family finance",
  description: "Calm, trustworthy family finance with deterministic integer-paise accounting, loan tracking, Gold Vault, and encrypted backups.",
  manifest: "/manifest.webmanifest",
  applicationName: "Offdue",
  appleWebApp: {
    capable: true,
    title: "Offdue",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1d7347" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0e0b" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeInitScript = `try{var t=localStorage.getItem("offdue-theme");if(t==="dark"||t==="light"){document.documentElement.dataset.theme=t;}}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ServiceWorker />
        <OffdueProvider>{children}</OffdueProvider>
      </body>
    </html>
  );
}
