import "@fontsource-variable/inter";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/providers/app-providers";
import "./globals.css";

const DESCRIPTION = "A premium frontend-only hospital management system portfolio simulation. All data is fictional and stored locally in your browser.";

export const metadata: Metadata = {
  title: { default: "MediCore HMS — Hospital Management System", template: "%s · MediCore HMS" },
  description: DESCRIPTION,
  applicationName: "MediCore HMS",
  openGraph: {
    type: "website",
    siteName: "MediCore HMS",
    title: "MediCore HMS — Hospital Management System",
    description: DESCRIPTION,
  },
  twitter: { card: "summary", title: "MediCore HMS — Hospital Management System", description: DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#080d1a" },
    { media: "(prefers-color-scheme: light)", color: "#f1f5f9" },
  ],
  width: "device-width",
  initialScale: 1,
};

// Applies the persisted theme before first paint so light-mode users never see a dark flash.
const themeScript = `(function(){try{var s=JSON.parse(localStorage.getItem('hms.ui')||'{}');if(s&&s.state&&s.state.theme==='light'){document.documentElement.classList.add('light')}}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
