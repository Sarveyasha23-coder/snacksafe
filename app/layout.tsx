import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SnackSafe — India’s snack intelligence studio",
  description: "Discover Indian snacks, scan packaged-food labels, compare nutrition, save favourites and build a personal snack shortlist with transparent product data.",
  applicationName: "SnackSafe",
  robots: { index: true, follow: true },
  openGraph: {
    title: "SnackSafe — Know what’s inside your snack",
    description: "Understand packaged snack nutrition and compare food labels.",
    type: "website"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
