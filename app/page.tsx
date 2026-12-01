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
  ExternalExpense,
  Student,
  StudentFeePayment,
  Teacher,
  TeacherSalaryRecord,
} from "@/types/madrasa";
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
  useMadrasaWorkspace,
} from "@/components/MadrasaWorkspaceProvider";

const STORAGE_KEY = "madrasa_management_system_v1";

function MadrasaDashboardContent() {
  const {
    madrasaId,
    madrasaName,
    madrasaHelpline,
    workspaceData,
    isSyncing,
  } = useMadrasaWorkspace();

  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    formatMonthKey(new Date())
  );
  const [students, setStudents] = useState<Student[]>(workspaceData.students);
  const [teachers, setTeachers] = useState<Teacher[]>(workspaceData.teachers);
  const [feePayments, setFeePayments] = useState<StudentFeePayment[]>(
    workspaceData.feePayments
  );
  const [teacherRecords, setTeacherRecords] = useState<TeacherSalaryRecord[]>(
    workspaceData.teacherRecords
  );
  const [expenses, setExpenses] = useState<ExternalExpense[]>(
    workspaceData.expenses
  );

  useEffect(() => {
    setStudents(workspaceData.students);
    setTeachers(workspaceData.teachers);
    setFeePayments(workspaceData.feePayments);
    setTeacherRecords(workspaceData.teacherRecords);
    setExpenses(workspaceData.expenses);
  }, [madrasaId, workspaceData]);

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.students)) setStudents(parsed.students);
        if (Array.isArray(parsed.teachers)) setTeachers(parsed.teachers);
        if (Array.isArray(parsed.feePayments))
          setFeePayments(parsed.feePayments);
        if (Array.isArray(parsed.teacherRecords))
          setTeacherRecords(parsed.teacherRecords);
        if (Array.isArray(parsed.expenses)) setExpenses(parsed.expenses);
      } catch {
        // স্টোরেজ ত্রুটি হলে নিরাপদে উপেক্ষা করা হবে
      }
    };

    window.addEventListener("madrasa-data-updated", syncFromStorage);
    return () => {
      window.removeEventListener("madrasa-data-updated", syncFromStorage);
    };
  }, []);

  const handleResetCurrentMonth = () => {
    setSelectedMonth(formatMonthKey(new Date()));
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
  const activeStudentCount = students.filter(
    (s) => s.status === "active"
  ).length;
  const activeTeacherCount = teachers.filter(
    (t) => t.status === "active"
  ).length;

  return (
    <div className="min-h-screen bg-slate-50/95 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-2xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col 2xl:flex-row 2xl:items-center 2xl:justify-between gap-3.5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-white shadow-xs ring-1 ring-emerald-700/30">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">
                {madrasaName}
              </h1>
              <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">
                ছাত্রী, শিক্ষিকা, হাজিরা, বেতন-বকেয়া, অগ্রিম-বোনাস, বাহ্যিক খরচ ও আয়-ব্যয়ের সমন্বিত প্যানেল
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
                ছাত্রী পোর্টাল
              </Link>
              <Link
                href="/teachers"
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200/90 bg-amber-50/75 hover:bg-amber-100/80 px-3 py-2 text-xs font-bold text-amber-950 transition"
              >
                <Users className="w-3.5 h-3.5 text-amber-700" />
                শিক্ষিকা পোর্টাল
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
        <PeopleManager students={students} teachers={teachers} />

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
              ছাত্রীদের বেতন আদায় থেকে প্রাপ্ত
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
              শিক্ষিকা বেতন, বোনাস ও বাহ্যিক খরচ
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
        helpline={madrasaHelpline}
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