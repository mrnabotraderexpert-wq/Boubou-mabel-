import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BOUBOU MABEL — Votre intelligence, autrement",
  description: "BOUBOU MABEL, votre assistant d'intelligence artificielle.",
  applicationName: "BOUBOU MABEL",
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/manifest.webmanifest`,
  icons: { icon: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/icon-192.png` }
};

export const viewport: Viewport = {
  themeColor: "#050d20",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
