import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "FLEXED",
    template: "%s | FLEXED",
  },
  description: "University meal plan sharing and budgeting platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-slate-50 text-slate-950 antialiased">
        {children}
      </body>
    </html>
  );
}
