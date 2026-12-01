"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  ChevronRight,
  CloudCheck,
  Loader2,
  PhoneCall,
  ShieldCheck,
} from "lucide-react";

const PORTFOLIO_URL = "https://portfolio-jse5.vercel.app/";

interface MadrasaFooterProps {
  variant?: "landing" | "dashboard";
  brandName?: string;
  helpline?: string;
  selectedMonth?: string;
  isSyncing?: boolean;
  activeStudentCount?: number;
  activeTeacherCount?: number;
  accountEmail?: string;
}

export default function MadrasaFooter({
  variant = "landing",
  brandName = "মাদ্রাসা হিসাব প্যানেল",
  helpline = "+880 1872-454846",
  selectedMonth,
  isSyncing = false,
  activeStudentCount = 0,
  activeTeacherCount = 0,
  accountEmail,
}: MadrasaFooterProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <footer className="relative mt-12 overflow-hidden border-t border-slate-800/90 bg-[#05080f] text-slate-300">
      {/* সূক্ষ্ম টপ গ্লো ও গ্রেডিয়েন্ট অ্যাকসেন্ট */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-500/60 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 pb-10 md:grid-cols-2 lg:grid-cols-12">
          {/* কলাম ১: ব্র্যান্ড, পরিচিতি ও হেল্পলাইন */}
          <div className="space-y-4 lg:col-span-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-sm ring-1 ring-amber-300/40">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <span className="block text-lg font-extrabold tracking-tight text-white">
                  {brandName}
                </span>
                <span className="block text-[11px] font-semibold text-amber-400/90">
                  {variant === "landing"
                    ? "Cloud Madrasa & Accounts SaaS"
                    : "মাল্টি-টেন্যান্ট ক্লাউড ওয়ার্কস্পেস"}
                </span>
              </div>
            </div>

            <p className="max-w-sm text-xs leading-relaxed text-slate-400">
              ছাত্রী, শিক্ষিকা, হাজিরা, বেতন-বকেয়া, অগ্রিম-বোনাস ও বাহ্যিক খরচের নির্ভুল, স্বচ্ছ এবং সুরক্ষিত হিসাব সংরক্ষণের আধুনিক ক্লাউড ব্যবস্থাপনা পোর্টাল।
            </p>

            <div className="space-y-2 pt-1">
              <div className="text-[11px] font-semibold text-slate-400">
                অফিস সহায়তা ও হেল্পলাইন <br />
                আপনার কোনো প্রশ্ন থাকলে, কোনো সমস্যার সম্মুখীন হলে অথবা এই ওয়েবসাইটে কোনো পরিবর্তন বা নতুন ফিচারের প্রয়োজন অনুভব করলে আমার সঙ্গে যোগাযোগ করতে পারেন।

আপনার প্রয়োজন, প্রত্যাশা, সুবিধা-অসুবিধা কিংবা পরামর্শগুলো আমাকে বিস্তারিতভাবে জানান। আপনার মতামত আমাকে আপনার চাহিদা বুঝতে এবং আরও ভালো সেবা দিতে সাহায্য করবে।

সরাসরি ফোন করতে পারেন অথবা পাশের Portfolio-এর Contact অপশনের মাধ্যমে আমাকে মেসেজ পাঠাতে পারেন।

আপনার সঙ্গে যোগাযোগ করতে আমি সবসময় আগ্রহী।
              </div>
              <a
                href={`tel:${helpline}`}
                className="inline-flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-2.5 text-sm font-extrabold text-amber-400 tabular-nums transition hover:border-amber-500/50 hover:bg-slate-900"
              >
                <PhoneCall className="h-4 w-4 text-rose-400" />
                {helpline}
              </a>
            </div>
          </div>

          {/* কলাম ২: গুরুত্বপূর্ণ লিংক */}
          <div className="space-y-3.5 lg:col-span-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <span className="h-4 w-1 rounded-full bg-amber-500" />
              {variant === "landing" ? "সেকশনসমূহ" : "গুরুত্বপূর্ণ লিংক"}
            </h2>

            {variant === "landing" ? (
              <ul className="space-y-2.5 text-xs text-slate-400">
                <li>
                  <a
                    href="#top"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    <ChevronRight className="h-3.5 w-3.5 text-amber-500" />
                    হোম ও Google লগইন
                  </a>
                </li>
                <li>
                  <a
                    href="#about"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    <ChevronRight className="h-3.5 w-3.5 text-amber-500" />
                    আমাদের সম্পর্কে
                  </a>
                </li>
                <li>
                  <a
                    href="#features"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    <ChevronRight className="h-3.5 w-3.5 text-amber-500" />
                    সুবিধাসমূহ ও মডিউল
                  </a>
                </li>
              </ul>
            ) : (
              <ul className="space-y-2.5 text-xs text-slate-400">
                <li>
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    <ChevronRight className="h-3.5 w-3.5 text-amber-500" />
                    ড্যাশবোর্ড ওভারভিউ
                  </Link>
                </li>
                <li>
                  <Link
                    href="/students"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    <ChevronRight className="h-3.5 w-3.5 text-amber-500" />
                    ছাত্রী ব্যবস্থাপনা
                  </Link>
                </li>
                <li>
                  <Link
                    href="/teachers"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    <ChevronRight className="h-3.5 w-3.5 text-amber-500" />
                    শিক্ষিকা ব্যবস্থাপনা
                  </Link>
                </li>
                <li>
                  <Link
                    href="/teachers/attendance"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    <ChevronRight className="h-3.5 w-3.5 text-amber-500" />
                    শিক্ষিকা হাজিরা
                  </Link>
                </li>
              </ul>
            )}
          </div>

          {/* কলাম ৩: হিসাব-নিকাশ খাত */}
          <div className="space-y-3.5 lg:col-span-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <span className="h-4 w-1 rounded-full bg-amber-500" />
              হিসাব-নিকাশ খাত
            </h2>

            {variant === "landing" ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs text-slate-400">
                <a href="#features" className="transition hover:text-white">
                  ছাত্রীর বেতন
                </a>
                <a href="#features" className="transition hover:text-white">
                  শিক্ষিকার বেতন
                </a>
                <a href="#features" className="transition hover:text-white">
                  বাহ্যিক খরচ
                </a>
                <a href="#features" className="transition hover:text-white">
                  পাওনা ও বকেয়া
                </a>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs text-slate-400">
                <Link
                  href="/accounts/students"
                  className="transition hover:text-white"
                >
                  ছাত্রীর বেতন
                </Link>
                <Link
                  href="/accounts/teachers"
                  className="transition hover:text-white"
                >
                  শিক্ষিকার বেতন
                </Link>
                <Link
                  href="/accounts/expenses"
                  className="transition hover:text-white"
                >
                  বাহ্যিক খরচ
                </Link>
                <Link
                  href="/accounts/dues"
                  className="transition hover:text-white"
                >
                  পাওনা ও বকেয়া
                </Link>
              </div>
            )}
          </div>

          {/* কলাম ৪: ক্লাউড ও নিরাপত্তা স্ট্যাটাস */}
          <div className="space-y-3.5 lg:col-span-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <span className="h-4 w-1 rounded-full bg-amber-500" />
              ক্লাউড স্ট্যাটাস
            </h2>
            <p className="text-xs leading-relaxed text-slate-400">
              আপনার মাদ্রাসার ডেটা Supabase ক্লাউডে সুরক্ষিত ও স্বয়ংক্রিয়ভাবে সিঙ্ক হচ্ছে।
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-emerald-400">
                {isSyncing ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Syncing...
                  </>
                ) : (
                  <>
                    <CloudCheck className="h-3 w-3" />
                    Cloud Synced
                  </>
                )}
              </span>
              {selectedMonth && (
                <span className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 tabular-nums">
                  {selectedMonth}
                </span>
              )}
              {variant === "landing" && (
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                  <ShieldCheck className="h-3 w-3" />
                  RLS Protected
                </span>
              )}
            </div>
          </div>
        </div>

        {/* নিচের বটম বার ও ডেভেলপার কার্ড */}
        <div className="flex flex-col items-center justify-between gap-6 border-t border-slate-800/90 pt-6 lg:flex-row">
          <div className="space-y-1 text-center lg:text-left">
            <p className="text-xs text-slate-400 tabular-nums">
              © {new Date().getFullYear()}{" "}
              <strong className="font-semibold text-slate-200">
                {brandName}
              </strong>
              . সর্বস্বত্ব সংরক্ষিত।
            </p>
            {variant === "dashboard" ? (
              <p className="text-[11px] text-slate-500 tabular-nums">
                সক্রিয় ছাত্রী: {activeStudentCount} জন · সক্রিয় শিক্ষিকা:{" "}
                {activeTeacherCount} জন
                {accountEmail ? ` · ${accountEmail}` : ""}
              </p>
            ) : (
              <p className="text-[11px] text-slate-500">
                প্রতিটি Gmail অ্যাকাউন্টের জন্য সম্পূর্ণ আলাদা ও সুরক্ষিত মাদ্রাসা ডাটাবেস
              </p>
            )}
          </div>

          <a
            href={PORTFOLIO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-4 rounded-2xl border border-amber-500/35 bg-gradient-to-r from-[#111827] via-[#131722] to-[#1c140e] px-5 py-3 text-white shadow-sm transition-all hover:border-amber-400 hover:shadow-md"
          >
            <div className="relative shrink-0">
              <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border-2 border-amber-500/80 bg-slate-800">
                {!imgError ? (
                  <img
                    src="/jsm.png"
                    alt="MD. JUBAYER"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-base font-extrabold tracking-wider text-amber-400">
                    MJ
                  </span>
                )}
              </div>
              <span
                title="Online"
                className="absolute -right-1 -bottom-1 h-3.5 w-3.5 rounded-full border-2 border-[#111827] bg-emerald-500"
              />
            </div>

            <div className="min-w-0">
              <div className="text-[10px] font-bold tracking-widest text-amber-400 uppercase">
                DEVELOPED BY
              </div>
              <div className="text-sm font-extrabold tracking-wide text-white uppercase sm:text-base">
                MD. JUBAYER
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-amber-700/50 bg-amber-950/90 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                  Full-Stack Developer
                </span>
                <span className="inline-flex items-center gap-0.5 text-xs font-bold text-slate-200 transition group-hover:text-amber-300">
                  Portfolio
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </div>
          </a>
        </div>
      </div>
    </footer>
  );
}