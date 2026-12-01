"use client";

import React from "react";
import {
  Scale,
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  AlertCircle,
} from "lucide-react";
import { formatCurrency } from "@/lib/finance";

interface FinancialSummaryData {
  totalStudentFeeCollected: number;
  totalStudentDueInMonth: number;
  totalTeacherExpected: number;
  totalTeacherSalaryPaid: number;
  totalTeacherBonusPaid: number;
  totalTeacherDue: number;
  totalTeacherAdvanceOrExcess: number;
  totalExternalExpensePaid: number;
  totalExternalExpenseDue: number;
  totalIncome: number;
  totalExpense: number;
  netSavingsOrSurplus: number;
}

interface FinancialSummaryPanelProps {
  selectedMonth: string;
  summary: FinancialSummaryData;
}

export default function FinancialSummaryPanel({
  selectedMonth,
  summary,
}: FinancialSummaryPanelProps) {
  const isSurplus = summary.netSavingsOrSurplus >= 0;

  return (
    <aside className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-5">
      {/* হেডার */}
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-900 to-teal-700 text-white shadow-2xs">
          <Scale className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            মোট আয়-ব্যয়, সঞ্চয় ও লাভ
          </h2>
          <p className="text-xs text-slate-500 tabular-nums">
            মাস: {selectedMonth} (স্বয়ংক্রিয় হিসাব)
          </p>
        </div>
      </div>

      {/* ১. সঞ্চয় ও লাভ / উদ্বৃত্ত হাইলাইট বক্স */}
      <div
        className={`rounded-2xl border p-4 transition ${
          isSurplus
            ? "border-emerald-300/90 bg-gradient-to-br from-emerald-50 via-teal-50/70 to-emerald-100/60"
            : "border-red-300 bg-gradient-to-br from-red-50 via-rose-50/70 to-red-100/60"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${
              isSurplus ? "text-emerald-950" : "text-red-900"
            }`}
          >
            <Wallet className="w-4 h-4" />
            {isSurplus ? "সঞ্চয় ও লাভ / উদ্বৃত্ত" : "মাসিক ঘাটতি"}
          </span>
          {isSurplus ? (
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          ) : (
            <TrendingDown className="w-4 h-4 text-red-700" />
          )}
        </div>
        <div
          className={`mt-2 text-2xl sm:text-3xl font-extrabold tabular-nums ${
            isSurplus ? "text-emerald-950" : "text-red-900"
          }`}
        >
          {isSurplus
            ? formatCurrency(summary.netSavingsOrSurplus)
            : `-${formatCurrency(Math.abs(summary.netSavingsOrSurplus))}`}
        </div>
        <p
          className={`mt-1 text-[11px] font-medium tabular-nums ${
            isSurplus ? "text-emerald-900/75" : "text-red-800/80"
          }`}
        >
          মোট আয় ({formatCurrency(summary.totalIncome)}) − মোট ব্যয় (
          {formatCurrency(summary.totalExpense)})
        </p>
      </div>

      {/* ২. মোট আয় বক্স */}
      <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/35 p-4 space-y-2.5">
        <div className="flex items-center justify-between border-b border-emerald-200/60 pb-2">
          <span className="text-xs font-extrabold text-emerald-950">
            মোট আয়
          </span>
          <span className="text-base font-extrabold text-emerald-800 tabular-nums">
            {formatCurrency(summary.totalIncome)}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-700 tabular-nums">
          <span>ছাত্রীদের বেতন আদায়</span>
          <span className="font-bold text-emerald-900">
            {formatCurrency(summary.totalStudentFeeCollected)}
          </span>
        </div>
      </div>

      {/* ৩. মোট ব্যয় বক্স */}
      <div className="rounded-xl border border-amber-200/90 bg-amber-50/35 p-4 space-y-2.5">
        <div className="flex items-center justify-between border-b border-amber-200/70 pb-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-950">
            <Receipt className="w-3.5 h-3.5 text-amber-800" />
            মোট ব্যয়
          </span>
          <span className="text-base font-extrabold text-slate-900 tabular-nums">
            {formatCurrency(summary.totalExpense)}
          </span>
        </div>
        <div className="space-y-1.5 text-xs text-slate-700 tabular-nums">
          <div className="flex items-center justify-between">
            <span>শিক্ষিকাদের প্রদত্ত বেতন</span>
            <span className="font-bold text-slate-900">
              {formatCurrency(summary.totalTeacherSalaryPaid)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>শিক্ষিকাদের বোনাস</span>
            <span className="font-bold text-emerald-800">
              {formatCurrency(summary.totalTeacherBonusPaid)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>বাহ্যিক ও অন্যান্য খরচ</span>
            <span className="font-bold text-indigo-900">
              {formatCurrency(summary.totalExternalExpensePaid)}
            </span>
          </div>
        </div>
      </div>

      {/* ৪. বকেয়া ও অগ্রিম অবস্থান বক্স */}
      <div className="rounded-xl border border-red-200/90 bg-red-50/30 p-4 space-y-2.5">
        <div className="flex items-center gap-1.5 border-b border-red-200/70 pb-2 text-xs font-extrabold text-red-900">
          <AlertCircle className="w-3.5 h-3.5 text-red-700" />
          বকেয়া ও অগ্রিম অবস্থান
        </div>
        <div className="space-y-1.5 text-xs tabular-nums">
          <div className="flex items-center justify-between">
            <span className="text-slate-700">ছাত্রীদের বকেয়া বেতন</span>
            <span className="font-bold text-red-700">
              {formatCurrency(summary.totalStudentDueInMonth)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-700">শিক্ষিকাদের বকেয়া বেতন</span>
            <span className="font-bold text-red-700">
              {formatCurrency(summary.totalTeacherDue)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-700">শিক্ষিকাদের বেশি/অগ্রিম নেওয়া</span>
            <span className="font-bold text-amber-800">
              {formatCurrency(summary.totalTeacherAdvanceOrExcess)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-700">বাহ্যিক খরচে বাকি টাকা</span>
            <span className="font-bold text-red-700">
              {formatCurrency(summary.totalExternalExpenseDue)}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}