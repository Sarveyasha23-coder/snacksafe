import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SnackSafe — Know what’s inside your snack",
  description: "Explore packaged-food labels, compare nutrition per 100 g, and make more informed everyday snack choices with transparent product data.",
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
