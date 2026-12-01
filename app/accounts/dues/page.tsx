"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  AlertTriangle,
  Search,
  ListOrdered,
  CheckCircle2,
  ArrowUpRight,
  Users,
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
  formatMonthKey,
  getReceivablesList,
  ReceivableItem,
} from "@/lib/finance";

const STORAGE_KEY = "madrasa_management_system_v1";

export default function DuesListPage() {
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    formatMonthKey(new Date())
  );
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [feePayments, setFeePayments] = useState<StudentFeePayment[]>([]);
  const [teacherRecords, setTeacherRecords] = useState<TeacherSalaryRecord[]>([]);
  const [expenses, setExpenses] = useState<ExternalExpense[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");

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
        // স্টোরেজ ত্রুটি হলে ডিফল্ট স্টেট ব্যবহৃত হবে
      }
    };

    syncFromStorage();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        syncFromStorage();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncFromStorage();
      }
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", syncFromStorage);
    window.addEventListener("madrasa-data-updated", syncFromStorage);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", syncFromStorage);
      window.removeEventListener("madrasa-data-updated", syncFromStorage);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // শুধুমাত্র ছাত্রীদের বকেয়া তালিকা
  const studentOnlyReceivables = useMemo(() => {
    return getReceivablesList({
      selectedMonth,
      students,
      teachers,
      feePayments,
      teacherRecords,
      expenses,
    }).map((item: ReceivableItem) => ({
      ...item,
      category: "ছাত্রীর বকেয়া" as const,
    }));
  }, [selectedMonth, students, teachers, feePayments, teacherRecords, expenses]);

  const filteredReceivables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return studentOnlyReceivables;
    return studentOnlyReceivables.filter((item: ReceivableItem) =>
      `${item.personOrTitle} ${item.subtitle} ${item.category}`
        .toLowerCase()
        .includes(q)
    );
  }, [studentOnlyReceivables, searchQuery]);

  const totalStudentDue = useMemo(() => {
    return studentOnlyReceivables.reduce(
      (sum, item) => sum + (Number(item.dueAmount) || 0),
      0
    );
  }, [studentOnlyReceivables]);

  return (
    <div className="min-h-screen bg-slate-50/95 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              হিসাব ড্যাশবোর্ড
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-700 text-white">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
                  ছাত্রীর বকেয়া তালিকা
                </h1>
                <p className="text-xs text-slate-500">
                  শুধুমাত্র ছাত্রীদের পাওনা ও বকেয়া বেতনের সিরিয়াল তালিকা
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/accounts/teachers"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/80 hover:bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-950 transition"
            >
              <Users className="w-3.5 h-3.5 text-amber-700" />
              শিক্ষিকার বেতন ও বাকি মাস
            </Link>

            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-1.5">
              <span className="text-xs font-semibold text-slate-600">
                হিসাবের মাস:
              </span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => {
                  if (e.target.value) setSelectedMonth(e.target.value);
                }}
                className="bg-transparent text-sm font-bold text-slate-900 focus:outline-none tabular-nums"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-7 space-y-7">
        {/* সারসংক্ষেপ কার্ডসমূহ (শুধুমাত্র ছাত্রীদের বকেয়া কেন্দ্রিক) */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 tabular-nums">
          <div className="rounded-2xl border border-red-200/90 bg-red-50/40 p-5 shadow-xs">
            <div className="text-xs font-bold text-red-800">
              মোট ছাত্রীর বকেয়া
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-red-700 mt-1.5">
              {formatCurrency(totalStudentDue)}
            </div>
            <p className="text-xs text-red-700/80 mt-2">
              বকেয়া কার্ডে শুধুমাত্র ছাত্রীদের পাওনা হিসাব যুক্ত
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="text-xs font-bold text-emerald-800">
              বকেয়াধারী ছাত্রী সংখ্যা
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5">
              {filteredReceivables.length} জন
            </div>
            <p className="text-xs text-slate-500 mt-2">
              নির্বাচিত মাস ({selectedMonth}) অনুযায়ী
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/30 p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold text-amber-900">
                শিক্ষিকার অপরিশোধিত বেতন
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                শিক্ষিকাদের কোন মাসে কত টাকা দেওয়া হয়নি তা শিক্ষিকার বেতন পেজ ও প্রোফাইলে দেখা যাবে।
              </p>
            </div>
            <Link
              href="/accounts/teachers"
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-900 hover:underline mt-3"
            >
              শিক্ষিকার হিসাব দেখুন
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* সার্চ ও সিরিয়াল বকেয়া তালিকা */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 tabular-nums">
              <ListOrdered className="w-4 h-4 text-red-700" />
              ছাত্রীর বকেয়া তালিকা ({filteredReceivables.length}টি এন্ট্রি)
            </h2>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ছাত্রীর নাম বা বিভাগ খুঁজুন..."
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-slate-400"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                  <th className="py-2.5 px-3">সিরিয়াল</th>
                  <th className="py-2.5 px-3">ছাত্রীর নাম / বিবরণ</th>
                  <th className="py-2.5 px-3">ধরন</th>
                  <th className="py-2.5 px-3 text-right">বকেয়া টাকা</th>
                  <th className="py-2.5 px-3 text-right">আদায়</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReceivables.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-red-50/25">
                    <td className="py-3 px-3 font-bold text-slate-500 tabular-nums">
                      #{idx + 1}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">
                        {item.personOrTitle}
                      </div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {item.subtitle}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-block rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-red-700 tabular-nums">
                      {formatCurrency(item.dueAmount)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <Link
                        href="/accounts/students"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 transition"
                      >
                        বেতন আদায়
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}

                {filteredReceivables.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        নির্বাচিত মাসে ছাত্রীদের কোনো বকেয়া নেই।
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}