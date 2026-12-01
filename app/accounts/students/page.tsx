"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  GraduationCap,
  PlusCircle,
  Search,
  UserCheck,
  Calendar,
  Phone,
  Home,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  ListOrdered,
} from "lucide-react";
import { Student, StudentFeePayment } from "@/types/madrasa";
import {
  formatCurrency,
  formatMonthKey,
  getBanglaDayName,
  getStudentFeeForMonth,
  getStudentPreviousDues,
} from "@/lib/finance";

const STORAGE_KEY = "madrasa_management_system_v1";

export default function StudentAccountsPage() {
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    formatMonthKey(new Date())
  );
  const [students, setStudents] = useState<Student[]>([]);
  const [feePayments, setFeePayments] = useState<StudentFeePayment[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // বেতন জমা ফর্ম স্টেট
  const [paymentMonth, setPaymentMonth] = useState<string>(() =>
    formatMonthKey(new Date())
  );
  const [paymentAmount, setPaymentAmount] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [isDueSettlement, setIsDueSettlement] = useState<boolean>(false);
  const [paymentNote, setPaymentNote] = useState<string>("");
  const [savedNotice, setSavedNotice] = useState<string>("");

  const writeStorageAndNotify = (
    nextStudents: Student[],
    nextPayments: StudentFeePayment[]
  ) => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const existing = raw ? JSON.parse(raw) : {};
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          ...existing,
          students: nextStudents,
          feePayments: nextPayments,
        })
      );
      window.dispatchEvent(new Event("madrasa-data-updated"));
    } catch {
      // স্টোরেজ ত্রুটি হলে নিরাপদে উপেক্ষা করা হবে
    }
  };

  useEffect(() => {
    const loadFromStorage = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);

        if (Array.isArray(parsed.students)) {
          setStudents(parsed.students);
          setSelectedStudentId((prev) => {
            if (prev && parsed.students.some((s: Student) => s.id === prev)) {
              return prev;
            }
            return parsed.students[0]?.id || "";
          });
        }

        if (Array.isArray(parsed.feePayments)) {
          setFeePayments(parsed.feePayments);
        }
      } catch {
        // স্টোরেজ ত্রুটি হলে ডিফল্ট স্টেট ব্যবহৃত হবে
      }
    };

    loadFromStorage();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        loadFromStorage();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadFromStorage();
      }
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", loadFromStorage);
    window.addEventListener("madrasa-data-updated", loadFromStorage);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", loadFromStorage);
      window.removeEventListener("madrasa-data-updated", loadFromStorage);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) =>
      `${s.name} ${s.guardianName} ${s.department} ${s.phone}`
        .toLowerCase()
        .includes(q)
    );
  }, [students, searchQuery]);

  const activeStudent = useMemo(() => {
    return (
      students.find((s) => s.id === selectedStudentId) ||
      filteredStudents[0] ||
      students[0] ||
      null
    );
  }, [students, selectedStudentId, filteredStudents]);

  const studentSerialPayments = useMemo(() => {
    if (!activeStudent) return [];
    return feePayments
      .filter((p) => p.studentId === activeStudent.id)
      .sort((a, b) => {
        const dateCmp = (a.paidDate || "").localeCompare(b.paidDate || "");
        if (dateCmp !== 0) return dateCmp;
        return a.id.localeCompare(b.id);
      });
  }, [activeStudent, feePayments]);

  const studentFinancialStats = useMemo(() => {
    if (!activeStudent) {
      return {
        monthFee: 0,
        paidInSelectedMonth: 0,
        dueInSelectedMonth: 0,
        previousDue: 0,
        totalDue: 0,
        totalAllTimePaid: 0,
      };
    }

    const monthFee = getStudentFeeForMonth(activeStudent, selectedMonth);
    const paidInSelectedMonth = feePayments
      .filter(
        (p) => p.studentId === activeStudent.id && p.month === selectedMonth
      )
      .reduce((s, p) => s + (Number(p.amountPaid) || 0), 0);
    const dueInSelectedMonth = Math.max(0, monthFee - paidInSelectedMonth);
    const previousDue = getStudentPreviousDues(
      activeStudent,
      selectedMonth,
      feePayments
    ).totalPreviousDue;
    const totalDue = dueInSelectedMonth + previousDue;
    const totalAllTimePaid = studentSerialPayments.reduce(
      (s, p) => s + (Number(p.amountPaid) || 0),
      0
    );

    return {
      monthFee,
      paidInSelectedMonth,
      dueInSelectedMonth,
      previousDue,
      totalDue,
      totalAllTimePaid,
    };
  }, [activeStudent, selectedMonth, feePayments, studentSerialPayments]);

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    const amt = Number(paymentAmount);
    if (!amt || amt <= 0) return;

    const targetMonth = paymentMonth || selectedMonth;
    const targetDate = paymentDate || new Date().toISOString().slice(0, 10);

    const newRecord: StudentFeePayment = {
      id: `pay-${Date.now()}`,
      studentId: activeStudent.id,
      month: targetMonth,
      amountPaid: amt,
      isDueSettlement,
      paidDate: targetDate,
      dayName: getBanglaDayName(targetDate),
      note: paymentNote.trim() || undefined,
    };

    const nextPayments = [newRecord, ...feePayments];
    setFeePayments(nextPayments);
    writeStorageAndNotify(students, nextPayments);

    setPaymentAmount("");
    setIsDueSettlement(false);
    setPaymentNote("");
    setSavedNotice(
      `${activeStudent.name}-এর (${targetMonth}) মাসের ${formatCurrency(amt)} বেতন জমা সংরক্ষিত হয়েছে এবং হিসাব সিঙ্ক হয়েছে।`
    );
    setTimeout(() => setSavedNotice(""), 3500);
  };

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
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-900 text-white">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
                  ছাত্রীর বেতন ও সিরিয়াল হিসাব বিবরণ
                </h1>
                <p className="text-xs text-slate-500">
                  যেকোনো ছাত্রী নির্বাচন করে তার পরিচয়, ভর্তির তারিখ ও মাস-তারিখ-বার অনুযায়ী বেতন দেখুন
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-1.5">
            <span className="text-xs font-semibold text-slate-600">
              হিসাবের মাস:
            </span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => {
                if (!e.target.value) return;
                setSelectedMonth(e.target.value);
                setPaymentMonth(e.target.value);
              }}
              className="bg-transparent text-sm font-bold text-slate-900 focus:outline-none tabular-nums"
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-emerald-800" />
              ছাত্রী তালিকা ({filteredStudents.length} জন)
            </h2>
            <Link
              href="/students"
              className="text-xs font-bold text-emerald-800 hover:underline"
            >
              ছাত্রী পোর্টাল →
            </Link>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম বা বিভাগ দিয়ে খুঁজুন..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {filteredStudents.map((stu) => {
              const isSelected = activeStudent?.id === stu.id;
              const isCancelled = stu.status === "cancelled";

              return (
                <button
                  key={stu.id}
                  type="button"
                  onClick={() => setSelectedStudentId(stu.id)}
                  className={`w-full text-left rounded-xl border p-3.5 transition cursor-pointer ${
                    isSelected
                      ? "border-emerald-700 bg-emerald-50/70 shadow-2xs"
                      : "border-slate-200/80 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                        <span>{stu.name}</span>
                        {isCancelled && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                            বাতিল
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {stu.department} · ভর্তি: {stu.joinedDate}
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-emerald-900 tabular-nums">
                      {formatCurrency(
                        getStudentFeeForMonth(stu, selectedMonth)
                      )}
                    </span>
                  </div>
                </button>
              );
            })}

            {filteredStudents.length === 0 && (
              <div className="py-8 text-center text-xs text-slate-500">
                কোনো ছাত্রীর তথ্য খুঁজে পাওয়া যায়নি।
              </div>
            )}
          </div>
        </aside>

        <section className="lg:col-span-8 space-y-6">
          {activeStudent ? (
            <>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-extrabold text-slate-900">
                        {activeStudent.name}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          activeStudent.status === "active"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {activeStudent.status === "active"
                          ? "সক্রিয় ছাত্রী"
                          : "বাতিলকৃত"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-600 pt-1">
                      <div className="flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                        <span>
                          বিভাগ:{" "}
                          <strong className="text-slate-800">
                            {activeStudent.department}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                        <span>
                          ভর্তির তারিখ:{" "}
                          <strong className="text-slate-900">
                            {activeStudent.joinedDate}
                          </strong>{" "}
                          ({getBanglaDayName(activeStudent.joinedDate) || "বার"})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Home className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                        <span>
                          পরিচিতি:{" "}
                          <strong className="text-slate-800">
                            {activeStudent.isResidential
                              ? "আবাসিক ছাত্রী"
                              : "অনাবাসিক ছাত্রী"}
                          </strong>{" "}
                          · অভিভাবক: {activeStudent.guardianName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                        <span>
                          মোবাইল:{" "}
                          <strong className="text-slate-800">
                            {activeStudent.phone || "উল্লেখ নেই"}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 px-4 py-3 text-left md:text-right shrink-0 tabular-nums">
                    <div className="text-[11px] font-bold text-emerald-800">
                      নির্বাচিত মাসের বেতন ({selectedMonth})
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-950 mt-0.5">
                      {formatCurrency(studentFinancialStats.monthFee)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 tabular-nums">
                  <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-3.5">
                    <div className="text-xs font-semibold text-emerald-800">
                      এই মাসে জমাকৃত
                    </div>
                    <div className="text-xl font-extrabold text-emerald-950 mt-1">
                      {formatCurrency(studentFinancialStats.paidInSelectedMonth)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-red-200/80 bg-red-50/40 p-3.5">
                    <div className="text-xs font-semibold text-red-700">
                      মোট বকেয়া / পাওনা
                    </div>
                    <div className="text-xl font-extrabold text-red-700 mt-1">
                      {formatCurrency(studentFinancialStats.totalDue)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                    <div className="text-xs font-semibold text-slate-600">
                      সর্বমোট বেতন জমা
                    </div>
                    <div className="text-xl font-extrabold text-slate-900 mt-1">
                      {formatCurrency(studentFinancialStats.totalAllTimePaid)}
                    </div>
                  </div>
                </div>

                {savedNotice && (
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    {savedNotice}
                  </div>
                )}

                {studentFinancialStats.totalDue === 0 ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-2.5 text-xs font-medium text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    {activeStudent.name}-এর নির্বাচিত মাসের বেতন হিসাব
                    অনুযায়ী পরিশোধিত।
                  </div>
                ) : (
                  <div className="rounded-xl border border-red-200 bg-red-50/70 px-4 py-2.5 text-xs font-semibold text-red-800 flex items-center gap-2 tabular-nums">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    {activeStudent.name}-এর কাছে{" "}
                    {formatCurrency(studentFinancialStats.totalDue)} বকেয়া
                    রয়েছে।
                  </div>
                )}

                <form
                  onSubmit={handlePaymentSubmit}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 rounded-xl border border-slate-200 bg-slate-50/80 p-4"
                >
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      কোন মাসের বেতন
                    </label>
                    <input
                      type="month"
                      value={paymentMonth}
                      onChange={(e) => setPaymentMonth(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      জমার পরিমাণ (৳) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder="টাকার পরিমাণ"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      জমার তারিখ ({getBanglaDayName(paymentDate) || "বার"})
                    </label>
                    <input
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white tabular-nums"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      নোট / মন্তব্য (ঐচ্ছিক)
                    </label>
                    <input
                      type="text"
                      value={paymentNote}
                      onChange={(e) => setPaymentNote(e.target.value)}
                      placeholder="যেমন: মাসিক বেতন বা বকেয়া পরিশোধ"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
                    />
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-bold px-4 py-2 transition cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4" />
                      বেতন জমা নিন
                    </button>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isDueSettlement}
                        onChange={(e) => setIsDueSettlement(e.target.checked)}
                        className="rounded border-slate-300 text-emerald-800 focus:ring-emerald-700"
                      />
                      এটি পূর্বের বকেয়া পরিশোধ হিসেবে চিহ্নিত করুন
                    </label>
                  </div>
                </form>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <ListOrdered className="w-4 h-4 text-emerald-800" />
                    {activeStudent.name} — সিরিয়াল বেতন বিবরণ (
                    {studentSerialPayments.length}টি লেনদেন)
                  </h3>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                        <th className="py-2.5 px-3">সিরিয়াল</th>
                        <th className="py-2.5 px-3">কোন মাস</th>
                        <th className="py-2.5 px-3">তারিখ</th>
                        <th className="py-2.5 px-3">বার</th>
                        <th className="py-2.5 px-3">নোট</th>
                        <th className="py-2.5 px-3 text-right">জমাকৃত টাকা</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {studentSerialPayments.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-bold text-slate-500 tabular-nums">
                            #{idx + 1}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-800 tabular-nums">
                            {item.month}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-700 tabular-nums">
                            {item.paidDate}
                          </td>
                          <td className="py-2.5 px-3 text-xs font-semibold text-emerald-800">
                            {item.dayName ||
                              getBanglaDayName(item.paidDate) ||
                              "—"}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-500">
                            {item.note ||
                              (item.isDueSettlement
                                ? "বকেয়া পরিশোধ"
                                : "মাসিক বেতন")}
                          </td>
                          <td className="py-2.5 px-3 text-right font-extrabold text-emerald-900 tabular-nums">
                            {formatCurrency(item.amountPaid)}
                          </td>
                        </tr>
                      ))}

                      {studentSerialPayments.length === 0 && (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-8 text-center text-xs text-slate-500"
                          >
                            {activeStudent.name}-এর এখনো কোনো বেতন জমার
                            সিরিয়াল রেকর্ড নেই।
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              কোনো ছাত্রীর তথ্য পাওয়া যায়নি। প্রথমে ছাত্রী পোর্টাল থেকে
              ছাত্রী যুক্ত করুন।
            </div>
          )}
        </section>
      </main>
    </div>
  );
}