import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { AuthProvider } from "@/lib/auth/AuthContext";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "aBRIGADA — ПТО РК, SANA, АСР/АВР и контроль переплат (PWA)",
  description:
    "Mobile-First PWA платформа для автоматизации строительного ПТО РК: сметы SANA, альбомы РП, АСР в 1 клик, сводный АВР (Форма 2 / Приложение 3-1), контроль переплат и снабжение.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon-pto.svg",
    apple: "/icon-pto.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={inter.variable}>
      <body className="font-sans">
        <LanguageProvider>
          <AuthProvider>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
