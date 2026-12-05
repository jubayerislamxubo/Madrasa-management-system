"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Wallet,
  GraduationCap,
  Users,
  BookOpen,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import {
  ExternalExpense,
  Student,
  StudentFeePayment,
  Teacher,
  TeacherSalaryRecord,
} from "@/types/madrasa";
import {
  formatCurrency,
  getReceivablesList,
  getStudentFeeForMonth,
} from "@/lib/finance";
import {
  getMadrasaTerminology,
  useMadrasaWorkspace,
} from "@/components/MadrasaWorkspaceProvider";

interface AccountsSectionProps {
  selectedMonth: string;
  students: Student[];
  teachers: Teacher[];
  feePayments: StudentFeePayment[];
  teacherRecords: TeacherSalaryRecord[];
  expenses: ExternalExpense[];
}

export default function AccountsSection({
  selectedMonth,
  students,
  teachers,
  feePayments,
  teacherRecords,
  expenses,
}: AccountsSectionProps) {
  let terminology = getMadrasaTerminology("female");
  try {
    const ctx = useMadrasaWorkspace();
    if (ctx?.terminology) {
      terminology = ctx.terminology;
    }
  } catch {
    // Fallback to default terminology if rendered outside provider
  }

  const studentCollected = useMemo(
    () =>
      feePayments
        .filter((p) => (p.paidDate || "").slice(0, 7) === selectedMonth)
        .reduce((s, p) => s + (Number(p.amountPaid) || 0), 0),
    [feePayments, selectedMonth]
  );

  const studentDueInMonth = useMemo(
    () =>
      students.reduce((sum, st) => {
        const expected = getStudentFeeForMonth(st, selectedMonth);
        const paid = feePayments
          .filter((p) => p.studentId === st.id && p.month === selectedMonth)
          .reduce((a, b) => a + (Number(b.amountPaid) || 0), 0);
        return sum + Math.max(0, expected - paid);
      }, 0),
    [students, feePayments, selectedMonth]
  );

  const teacherPaidAndBonus = useMemo(() => {
    const recs = teacherRecords.filter((r) => r.month === selectedMonth);
    const given = recs.reduce((s, r) => s + (Number(r.amountGiven) || 0), 0);
    const bonus = recs.reduce((s, r) => s + (Number(r.bonusAmount) || 0), 0);
    return { given, bonus, total: given + bonus };
  }, [teacherRecords, selectedMonth]);

  const externalExpenseStats = useMemo(() => {
    const monthExps = expenses.filter(
      (e) => (e.expenseDate || "").slice(0, 7) === selectedMonth
    );
    const total = monthExps.reduce(
      (s, e) => s + (Number(e.totalAmount) || 0),
      0
    );
    const due = monthExps.reduce((s, e) => s + (Number(e.dueAmount) || 0), 0);
    return { total, due };
  }, [expenses, selectedMonth]);

  const receivablesList = useMemo(
    () =>
      getReceivablesList({
        selectedMonth,
        students,
        teachers,
        feePayments,
        teacherRecords,
        expenses,
      }),
    [selectedMonth, students, teachers, feePayments, teacherRecords, expenses]
  );

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-6">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-900 to-teal-700 text-white shadow-2xs">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 tabular-nums">
              হিসাব-নিকাশ মডিউল ({selectedMonth})
            </h2>
            <p className="text-xs text-slate-600">
              যেকোনো কার্ডে ক্লিক করে সংশ্লিষ্ট পূর্ণাঙ্গ হিসাব ও সিরিয়াল বিবরণ
              পেজে যান
            </p>
          </div>
        </div>
      </div>

      {/* ৪টি প্রফেশনাল ও রঙিন হিসাব কার্ড */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* কার্ড ১: ছাত্রীর/ছাত্রের বেতন */}
        <Link
          href="/accounts/students"
          className="group relative overflow-hidden rounded-2xl border border-emerald-300/80 hover:border-emerald-600 bg-gradient-to-br from-white via-emerald-50/35 to-teal-100/40 p-5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-700 to-teal-500" />
          <div className="flex items-start justify-between gap-3 pt-0.5">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-300/70 px-2.5 py-0.5 text-[11px] font-bold text-emerald-950">
                <GraduationCap className="w-3.5 h-3.5 text-emerald-800" />
                {terminology.studentGenitive} বেতন ও হিস্ট্রি
              </span>
              <h3 className="text-base font-bold text-slate-900 pt-1">
                {terminology.studentGenitive} বেতন
              </h3>
              <div className="text-2xl font-extrabold text-emerald-950 tabular-nums pt-0.5">
                {formatCurrency(studentCollected)}
              </div>
              <p className="text-xs text-slate-600 tabular-nums">
                এই মাসে আদায়কৃত · বকেয়া:{" "}
                <strong className="text-red-700">
                  {formatCurrency(studentDueInMonth)}
                </strong>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-900 to-teal-700 text-white shadow-2xs">
              <GraduationCap className="w-5 h-5" />
            </div>
          </div>

          <div className="pt-3 border-t border-emerald-200/70 flex items-center justify-between text-xs font-bold text-emerald-900">
            <span>{terminology.studentSingular}ভিত্তিক সিরিয়াল হিসাব দেখুন</span>
            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
        </Link>

        {/* কার্ড ২: শিক্ষিকার/শিক্ষকের বেতন */}
        <Link
          href="/accounts/teachers"
          className="group relative overflow-hidden rounded-2xl border border-amber-300/85 hover:border-amber-600 bg-gradient-to-br from-white via-amber-50/40 to-orange-100/40 p-5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-600 to-orange-500" />
          <div className="flex items-start justify-between gap-3 pt-0.5">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
                <Users className="w-3.5 h-3.5 text-amber-800" />
                বেতন, বোনাস ও অগ্রিম
              </span>
              <h3 className="text-base font-bold text-slate-900 pt-1">
                {terminology.teacherGenitive} বেতন
              </h3>
              <div className="text-2xl font-extrabold text-amber-950 tabular-nums pt-0.5">
                {formatCurrency(teacherPaidAndBonus.total)}
              </div>
              <p className="text-xs text-slate-600 tabular-nums">
                বেতন: {formatCurrency(teacherPaidAndBonus.given)} · বোনাস:{" "}
                <strong className="text-emerald-800">
                  {formatCurrency(teacherPaidAndBonus.bonus)}
                </strong>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-700 to-orange-600 text-white shadow-2xs">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="pt-3 border-t border-amber-200/80 flex items-center justify-between text-xs font-bold text-amber-900">
            <span>{terminology.teacherSingular} ভিত্তিক সিরিয়াল হিসাব দেখুন</span>
            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
        </Link>

        {/* কার্ড ৩: বাহ্যিক খরচ */}
        <Link
          href="/accounts/expenses"
          className="group relative overflow-hidden rounded-2xl border border-indigo-200/90 hover:border-indigo-600 bg-gradient-to-br from-white via-slate-50/70 to-indigo-100/45 p-5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-slate-800 via-indigo-800 to-indigo-600" />
          <div className="flex items-start justify-between gap-3 pt-0.5">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100/80 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-bold text-indigo-950">
                <BookOpen className="w-3.5 h-3.5 text-indigo-800" />
                বাজার, কিতাব ও অন্যান্য
              </span>
              <h3 className="text-base font-bold text-slate-900 pt-1">
                বাহ্যিক খরচ
              </h3>
              <div className="text-2xl font-extrabold text-slate-900 tabular-nums pt-0.5">
                {formatCurrency(externalExpenseStats.total)}
              </div>
              <p className="text-xs text-slate-600 tabular-nums">
                এই মাসের মোট খরচ · বাকি:{" "}
                <strong className="text-red-700">
                  {formatCurrency(externalExpenseStats.due)}
                </strong>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-indigo-900 text-white shadow-2xs">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>

          <div className="pt-3 border-t border-indigo-200/70 flex items-center justify-between text-xs font-bold text-indigo-950">
            <span>খরচের বিবরণ ও বাকি শোধ পেজে যান</span>
            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
        </Link>

        {/* কার্ড ৪: পাওনা / বকেয়া তালিকা */}
        <Link
          href="/accounts/dues"
          className="group relative overflow-hidden rounded-2xl border border-rose-200/90 hover:border-rose-500 bg-gradient-to-br from-white via-rose-50/30 to-slate-50 p-5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-600 to-amber-500" />
          <div className="flex items-start justify-between gap-3 pt-0.5">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100/80 border border-rose-200 px-2.5 py-0.5 text-[11px] font-bold text-rose-900 tabular-nums">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-700" />
                {receivablesList.length}টি বকেয়া এন্ট্রি
              </span>
              <h3 className="text-base font-bold text-slate-900 pt-1">
                পাওনা / বকেয়া তালিকা
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                {terminology.studentPlural}র সিরিয়াল বকেয়া তালিকা যাচাই ও
                পরিশোধের বিস্তারিত পাতা খুলুন।
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-700 to-rose-600 text-white shadow-2xs">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>

          <div className="pt-3 border-t border-rose-200/70 flex items-center justify-between text-xs font-bold text-rose-800">
            <span>সম্পূর্ণ পাওনা তালিকা দেখুন</span>
            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
        </Link>
      </div>
    </section>
  );
}