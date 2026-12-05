"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CalendarRange,
  GraduationCap,
  Users,
  RotateCcw,
  TrendingUp,
  Receipt,
  PiggyBank,
} from "lucide-react";
import {
  calculateMonthlyFinancialSummary,
  formatCurrency,
  formatMonthKey,
} from "@/lib/finance";
import AccountBadge from "@/components/AccountBadge";
import MadrasaFooter from "@/components/MadrasaFooter";
import PeopleManager from "@/components/PeopleManager";
import AccountsSection from "@/components/AccountsSection";
import FinancialSummaryPanel from "@/components/FinancialSummaryPanel";
import MadrasaWorkspaceProvider, {
  MadrasaGenderType,
  useMadrasaWorkspace,
} from "@/components/MadrasaWorkspaceProvider";

function MadrasaDashboardContent() {
  const {
    madrasaName,
    madrasaAddress,
    madrasaHelpline,
    madrasaType,
    terminology,
    updateMadrasaInfo,
    workspaceData,
    isSyncing,
  } = useMadrasaWorkspace();

  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    formatMonthKey(new Date())
  );
  const [isSwitchingType, setIsSwitchingType] = useState(false);

  const {
    students,
    teachers,
    feePayments,
    teacherRecords,
    teacherAttendance,
    expenses,
  } = workspaceData;

  const handleResetCurrentMonth = () => {
    setSelectedMonth(formatMonthKey(new Date()));
  };

  const handleMadrasaTypeChange = async (nextType: MadrasaGenderType) => {
    if (nextType === madrasaType || isSwitchingType) return;
    setIsSwitchingType(true);
    try {
      await updateMadrasaInfo({
        name: madrasaName,
        address: madrasaAddress,
        helpline: madrasaHelpline,
        madrasaType: nextType,
      });
    } finally {
      setIsSwitchingType(false);
    }
  };

  const financialSummary = useMemo(
    () =>
      calculateMonthlyFinancialSummary({
        selectedMonth,
        students,
        teachers,
        feePayments,
        teacherRecords,
        expenses,
      }),
    [selectedMonth, students, teachers, feePayments, teacherRecords, expenses]
  );

  const isSurplus = financialSummary.netSavingsOrSurplus >= 0;
  const activeStudentCount = useMemo(
    () => students.filter((s) => s.status === "active").length,
    [students]
  );
  const activeTeacherCount = useMemo(
    () => teachers.filter((t) => t.status === "active").length,
    [teachers]
  );

  return (
    <div className="min-h-screen bg-slate-50/95 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-2xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col 2xl:flex-row 2xl:items-center 2xl:justify-between gap-3.5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-white shadow-xs ring-1 ring-emerald-700/30">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">
                  {madrasaName}
                </h1>
                <div
                  role="group"
                  aria-label="মাদ্রাসার ধরন"
                  className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold"
                >
                  <button
                    type="button"
                    disabled={isSwitchingType}
                    onClick={() => handleMadrasaTypeChange("female")}
                    className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                      madrasaType === "female"
                        ? "bg-emerald-800 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    মহিলা
                  </button>
                  <button
                    type="button"
                    disabled={isSwitchingType}
                    onClick={() => handleMadrasaTypeChange("male")}
                    className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                      madrasaType === "male"
                        ? "bg-emerald-800 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    পুরুষ
                  </button>
                </div>
              </div>
              <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">
                {terminology.studentPlural}, {terminology.teacherPlural}, হাজিরা,
                বেতন-বকেয়া, অগ্রিম-বোনাস, বাহ্যিক খরচ ও আয়-ব্যয়ের সমন্বিত
                প্যানেল
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <nav className="flex items-center gap-2">
              <Link
                href="/students"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/90 bg-emerald-50/75 hover:bg-emerald-100/80 px-3 py-2 text-xs font-bold text-emerald-950 transition"
              >
                <GraduationCap className="w-3.5 h-3.5 text-emerald-700" />
                {terminology.studentSingular} পোর্টাল
              </Link>
              <Link
                href="/teachers"
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200/90 bg-amber-50/75 hover:bg-amber-100/80 px-3 py-2 text-xs font-bold text-amber-950 transition"
              >
                <Users className="w-3.5 h-3.5 text-amber-700" />
                {terminology.teacherSingular} পোর্টাল
              </Link>
            </nav>

            <div className="flex items-center gap-2 bg-slate-50/90 border border-slate-200/90 rounded-xl px-3 py-1.5">
              <CalendarRange className="w-4 h-4 text-slate-600 shrink-0" />
              <label
                htmlFor="month-selector"
                className="text-xs font-semibold text-slate-600 whitespace-nowrap"
              >
                হিসাবের মাস:
              </label>
              <input
                id="month-selector"
                type="month"
                value={selectedMonth}
                onChange={(e) => {
                  if (e.target.value) setSelectedMonth(e.target.value);
                }}
                className="bg-transparent text-xs sm:text-sm font-bold text-slate-900 focus:outline-none tabular-nums"
              />
              {selectedMonth !== formatMonthKey(new Date()) && (
                <button
                  type="button"
                  onClick={handleResetCurrentMonth}
                  title="বর্তমান মাসে ফিরুন"
                  className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <AccountBadge />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-7 sm:py-8 space-y-8 flex-1">
        <PeopleManager
          students={students}
          teachers={teachers}
          attendanceRecords={teacherAttendance}
        />

        <section
          aria-label="মাসিক আর্থিক সারসংক্ষেপ"
          className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6"
        >
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs hover:border-emerald-300 hover:shadow-sm transition flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 tabular-nums">
                মোট আয় ({selectedMonth})
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                <TrendingUp className="w-3 h-3" />
                আদায়
              </span>
            </div>
            <div className="mt-4 text-2xl sm:text-3xl font-extrabold text-emerald-800 tabular-nums">
              {formatCurrency(financialSummary.totalIncome)}
            </div>
            <p className="mt-2.5 pt-2.5 border-t border-slate-100 text-xs text-slate-500">
              {terminology.studentGenitive} বেতন আদায় থেকে প্রাপ্ত
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs hover:border-amber-300 hover:shadow-sm transition flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 tabular-nums">
                মোট ব্যয় ({selectedMonth})
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                <Receipt className="w-3 h-3" />
                খরচ ও বেতন
              </span>
            </div>
            <div className="mt-4 text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(financialSummary.totalExpense)}
            </div>
            <p className="mt-2.5 pt-2.5 border-t border-slate-100 text-xs text-slate-500">
              {terminology.teacherSingular} বেতন, বোনাস ও বাহ্যিক খরচ
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs hover:border-emerald-300 hover:shadow-sm transition flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500">
                {isSurplus ? "উদ্বৃত্ত / সঞ্চয়" : "মাসিক ঘাটতি"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[11px] font-bold border ${
                  isSurplus
                    ? "bg-emerald-50 border-emerald-200/80 text-emerald-800"
                    : "bg-red-50 border-red-200/80 text-red-700"
                }`}
              >
                <PiggyBank className="w-3 h-3" />
                নেট হিসাব
              </span>
            </div>
            <div
              className={`mt-4 text-2xl sm:text-3xl font-extrabold tabular-nums ${
                isSurplus ? "text-slate-900" : "text-red-700"
              }`}
            >
              {isSurplus
                ? formatCurrency(financialSummary.netSavingsOrSurplus)
                : `-${formatCurrency(
                    Math.abs(financialSummary.netSavingsOrSurplus)
                  )}`}
            </div>
            <p className="mt-2.5 pt-2.5 border-t border-slate-100 text-xs text-slate-500">
              মোট আয় বিয়োগ মোট ব্যয়
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-8">
            <AccountsSection
              selectedMonth={selectedMonth}
              students={students}
              teachers={teachers}
              feePayments={feePayments}
              teacherRecords={teacherRecords}
              expenses={expenses}
            />
          </div>

          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <FinancialSummaryPanel
              selectedMonth={selectedMonth}
              summary={financialSummary}
            />
          </div>
        </div>
      </main>

      <MadrasaFooter
        variant="dashboard"
        brandName={madrasaName}
        helpline={madrasaHelpline || "01321901053"}
        selectedMonth={selectedMonth}
        isSyncing={isSyncing}
        activeStudentCount={activeStudentCount}
        activeTeacherCount={activeTeacherCount}
      />
    </div>
  );
}

export default function HomePage() {
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("auth_error") === "1") {
        setAuthError(true);
      }
    }
  }, []);

  return (
    <MadrasaWorkspaceProvider authError={authError}>
      <MadrasaDashboardContent />
    </MadrasaWorkspaceProvider>
  );
}