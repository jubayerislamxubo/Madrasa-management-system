"use client";

import React, { useState } from "react";
import {
  Building2,
  ShieldCheck,
  GraduationCap,
  Users,
  CalendarCheck2,
  Receipt,
  PiggyBank,
  Lock,
  Sparkles,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import MadrasaFooter from "@/components/MadrasaFooter";

const OFFICE_HELPLINE = "+880 1872-454846";

const FEATURES = [
  {
    icon: GraduationCap,
    badge: "ছাত্রী পোর্টাল",
    title: "ছাত্রী ভর্তি, বিভাগ ও বেতন-বকেয়া",
    desc: "নূরানী, নাজেরা, হিফজ বা কিতাব বিভাগের আবাসিক/অনাবাসিক ছাত্রীদের মাসিক বেতন আদায়, বকেয়া নিষ্পত্তি ও ভর্তির পূর্ণাঙ্গ হিসাব।",
    accent: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  {
    icon: Users,
    badge: "শিক্ষিকা ও স্টাফ",
    title: "শিক্ষিকা ব্যবস্থাপনা, অগ্রিম ও বোনাস",
    desc: "শিক্ষিকাদের প্রোফাইল, মাসিক বেতন পরিবর্তন ইতিহাস, বেতন প্রদান, অগ্রিম সমন্বয় এবং বিশেষ বোনাসের স্বচ্ছ রেকর্ড।",
    accent: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    icon: CalendarCheck2,
    badge: "দৈনিক হাজিরা",
    title: "তারিখ ও বার অনুযায়ী শিক্ষিকা হাজিরা",
    desc: "উপস্থিত, অনুপস্থিত, ছুটি ও বিলম্বে—সব স্ট্যাটাসসহ দৈনিক হাজিরা সংরক্ষণ এবং মাসিক উপস্থিতি লগ ও সামারি।",
    accent: "bg-sky-50 text-sky-800 border-sky-200",
  },
  {
    icon: Receipt,
    badge: "বাহ্যিক খরচ",
    title: "বাজার, কিতাব ও অন্যান্য খরচের হিসাব",
    desc: "মোট খরচ, পরিশোধিত অর্থ, বাকি টাকা ও বকেয়া পরিশোধের তারিখসহ প্রতিটি বাহ্যিক খরচের বিস্তারিত হিসাব।",
    accent: "bg-rose-50 text-rose-800 border-rose-200",
  },
  {
    icon: PiggyBank,
    badge: "আয়-ব্যয় ও সঞ্চয়",
    title: "মাসিক আয়, ব্যয় ও নিট উদ্বৃত্ত বিশ্লেষণ",
    desc: "নির্বাচিত মাস অনুযায়ী মোট আদায়, মোট ব্যয়, বকেয়া আদায় এবং নিট সঞ্চয় বা ঘাটতির রিয়েল-টাইম সারসংক্ষেপ।",
    accent: "bg-teal-50 text-teal-800 border-teal-200",
  },
  {
    icon: Lock,
    badge: "Multi-Tenant Security",
    title: "প্রতিটি Gmail-এর জন্য সম্পূর্ণ আলাদা ডেটা",
    desc: "প্রতিটি মাদ্রাসা নিজস্ব Gmail অ্যাকাউন্টের সাথে সংযুক্ত থাকে। এক মাদ্রাসার হিসাব ও ডেটা অন্য মাদ্রাসার সাথে কখনো মিশে যায় না।",
    accent: "bg-slate-100 text-slate-800 border-slate-300",
  },
];

export default function LandingPage({
  authError = false,
}: {
  authError?: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>(
    authError
      ? "Google লগইন সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।"
      : ""
  );

  const handleGoogleLogin = async () => {
    setErrorMsg("");
    setLoading(true);
    try {
      const supabase = createClient();
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/auth/callback?next=/`,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "লগইন শুরু করতে সমস্যা হয়েছে। Supabase কনফিগারেশন যাচাই করুন।"
      );
      setLoading(false);
    }
  };

  return (
    <div id="top" className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      {/* প্রফেশনাল Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-900 text-white shadow-xs">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight block leading-none">
                মাদ্রাসা হিসাব প্যানেল
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Cloud Madrasa & Accounts SaaS
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#about" className="hover:text-emerald-800 transition">
              আমাদের সম্পর্কে
            </a>
            <a href="#features" className="hover:text-emerald-800 transition">
              সুবিধাসমূহ
            </a>
            <a href="#login-card" className="hover:text-emerald-800 transition">
              লগইন
            </a>
          </nav>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 disabled:opacity-60 text-white px-4 py-2 text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-amber-300" />
            )}
            Gmail দিয়ে লগইন
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero + Gmail Login Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-emerald-950 via-[#0b2720] to-[#f8fafc] pt-12 pb-16 sm:pt-16 sm:pb-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* বাম পাশ: Hero পরিচিতি */}
              <div className="lg:col-span-7 text-white space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-900/50 px-3.5 py-1 text-xs font-semibold text-emerald-200">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  প্রতিটি মাদ্রাসার জন্য সম্পূর্ণ আলাদা ও সুরক্ষিত ক্লাউড হিসাব
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight">
                  মাদ্রাসার পরিচালনা ও{" "}
                  <span className="text-amber-400">হিসাব-নিকাশ</span> এখন আরও
                  স্বচ্ছ, নির্ভুল ও নিরাপদ
                </h1>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                  ছাত্রী ভর্তি ও বেতন-বকেয়া, শিক্ষিকা প্রোফাইল ও দৈনিক হাজিরা,
                  বেতন-বোনাস, বাহ্যিক খরচ এবং মাসিক আয়-ব্যয়ের পূর্ণাঙ্গ হিসাব
                  রাখুন এক প্ল্যাটফর্মে। আপনার নিজস্ব Gmail দিয়ে লগইন করলে
                  শুধু আপনার মাদ্রাসার ডেটাই সুরক্ষিতভাবে সংরক্ষিত ও প্রদর্শিত
                  হবে।
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
                  <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xs p-3.5">
                    <div className="text-xs font-bold text-amber-300">
                      ১০০% ডেটা আইসোলেশন
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      এক Gmail-এর হিসাব অন্য অ্যাকাউন্ট থেকে সম্পূর্ণ আলাদা
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xs p-3.5">
                    <div className="text-xs font-bold text-emerald-300">
                      ক্লাউড অটো-সেভ
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      যেকোনো ডিভাইস থেকে লগইন করে নির্ভুল হিসাব দেখুন
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xs p-3.5">
                    <div className="text-xs font-bold text-sky-300">
                      মাসিক আর্থিক রিপোর্ট
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      মোট আয়, ব্যয়, বকেয়া ও উদ্বৃত্তের স্বয়ংক্রিয় হিসাব
                    </p>
                  </div>
                </div>
              </div>

              {/* ডান পাশ: প্রফেশনাল Gmail Login Card */}
              <div id="login-card" className="lg:col-span-5">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl">
                  <div className="flex items-center justify-between gap-2 pb-5 border-b border-slate-100">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                        অ্যাডমিন ও পরিচালক প্রবেশ
                      </span>
                      <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
                        আপনার মাদ্রাসায় লগইন করুন
                      </h2>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                      <Lock className="w-5 h-5" />
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 mt-4 leading-relaxed">
                    আপনার প্রতিষ্ঠানের জন্য নির্ধারিত Gmail অ্যাকাউন্ট দিয়ে সাইন
                    ইন করুন। প্রথমবার লগইন করলে আপনার মাদ্রাসার নাম ও তথ্য সেট
                    করার সুযোগ পাবেন।
                  </p>

                  {errorMsg && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loading}
                    className="mt-6 w-full inline-flex items-center justify-center gap-3 rounded-2xl border border-slate-300 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white px-5 py-3.5 text-sm font-bold shadow-sm transition cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
                    ) : (
                      <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                        <path
                          fill="#EA4335"
                          d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.3z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.6 7.4C.6 9.4 0 11.6 0 12.5s.6 3.1 1.6 5.1l3.7-2.8z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 24 12 24z"
                        />
                      </svg>
                    )}
                    <span>
                      {loading
                        ? "Google-এ নিয়ে যাওয়া হচ্ছে..."
                        : "Continue with Google (Gmail)"}
                    </span>
                  </button>

                  <div className="mt-6 pt-5 border-t border-slate-100 space-y-2.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        PostgreSQL Row Level Security দ্বারা সুরক্ষিত ডেটাবেজ
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        ভিন্ন Gmail দিয়ে লগইন করলে সম্পূর্ণ আলাদা মাদ্রাসা খুলে
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* About Section */}
        <section
          id="about"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16"
        >
          <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-10 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-block rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
                আমাদের সম্পর্কে
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                মাদ্রাসার হিসাব ও প্রশাসনে স্বচ্ছতা ও শৃঙ্খলা
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                একটি মাদ্রাসার দৈনন্দিন পরিচালনায় ছাত্রীদের মাসিক বেতন ও
                বকেয়া, শিক্ষিকাদের বেতন-বোনাস ও হাজিরা এবং দৈনন্দিন বাজার বা
                অন্যান্য খরচের সঠিক হিসাব রাখা অত্যন্ত গুরুত্বপূর্ণ। খাতা-কলম বা
                অগোছালো ফাইলের বদলে এই সিস্টেমটি প্রতিটি মাসের আয়, ব্যয় ও
                উদ্বৃত্তের স্পষ্ট চিত্র তুলে ধরে।
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">
                মাল্টি-টেন্যান্ট ক্লাউড কাঠামোর কারণে একাধিক মাদ্রাসা একই
                প্ল্যাটফর্ম ব্যবহার করলেও প্রত্যেকের তথ্য নিজস্ব অ্যাকাউন্টে
                সম্পূর্ণ বিচ্ছিন্ন ও সুরক্ষিত থাকে।
              </p>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-4 tabular-nums">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="text-lg font-extrabold text-emerald-800">
                  ছাত্রী ও বেতন
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  বিভাগভিত্তিক ছাত্রী তালিকা, আদায় ও বকেয়া হিসাব
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="text-lg font-extrabold text-amber-800">
                  শিক্ষিকা ও হাজিরা
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  দৈনিক হাজিরা লগ, বেতন, অগ্রিম ও বোনাস রেকর্ড
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="text-lg font-extrabold text-slate-900">
                  খরচ ও বকেয়া
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  বাহ্যিক খরচ, বাকি টাকা ও পরিশোধের ইতিহাস
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="text-lg font-extrabold text-teal-800">
                  আয়-ব্যয় রিপোর্ট
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  মাসিক নিট উদ্বৃত্ত বা ঘাটতির তাৎক্ষণিক হিসাব
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features UI Cards Section */}
        <section
          id="features"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20"
        >
          <div className="max-w-2xl mb-10 space-y-2">
            <span className="inline-block rounded-lg bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-900">
              আমাদের সুবিধাসমূহ
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              মাদ্রাসা পরিচালনার প্রয়োজনীয় সব সুবিধা একসাথে
            </h2>
            <p className="text-sm text-slate-600">
              লগইনের পর প্রতিটি মডিউল রিয়েল-টাইম হিসাব ও নিরাপদ ক্লাউড
              সংরক্ষণের সাথে যুক্ত থাকে।
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs hover:border-emerald-300 hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${item.accent}`}
                      >
                        {item.badge}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-800">
                    <span>লগইনের পর সক্রিয়</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <MadrasaFooter variant="landing" helpline={OFFICE_HELPLINE} />
    </div>
  );
}