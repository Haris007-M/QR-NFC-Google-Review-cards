import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Review Cards Admin",
  description: "Manage NFC + QR Google Review cards",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla) add attributes to <body> before React loads. */}
      <body className="min-h-screen font-sans" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
