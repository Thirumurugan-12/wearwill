import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WearWell | Skin-aware style confidence",
  description: "Find an outfit you feel good wearing today."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

