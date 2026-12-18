import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CookForever API",
  description: "Backend API for the CookForever native application.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pl"><body>{children}</body></html>;
}
