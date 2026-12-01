import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "মাদ্রাসা পরিচালনা ও হিসাব ব্যবস্থাপনা সিস্টেম",
  description:
    "মাদ্রাসার ছাত্রী, শিক্ষিকা, বেতন, বকেয়া, অগ্রিম, বোনাস, বাহ্যিক খরচ ও আয়-ব্যয়ের পূর্ণাঙ্গ হিসাব সিস্টেম",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#f8fafc] text-slate-900">
        {children}
      </body>
    </html>
  );
}