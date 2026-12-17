import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CookForever — odkrywaj smak świata",
  description: "Twoje miejsce na przepisy, kulinarne inspiracje i smaki z całego świata.",
  applicationName: "CookForever",
  icons: { icon: "/api/site-assets/logo", apple: "/api/site-assets/app-icon" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pl"><body>{children}</body></html>;
}
