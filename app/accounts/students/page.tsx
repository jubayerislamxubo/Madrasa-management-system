"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  GraduationCap,
  Search,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  ListOrdered,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Student } from "@/types/madrasa";
import {
  formatCurrency,
  formatMonthKey,
  getBanglaDayName,
  getStudentFeeForMonth,
  getStudentPreviousDues,
} from "@/lib/finance";
import MadrasaWorkspaceProvider, {
  useMadrasaWorkspace,
} from "@/components/MadrasaWorkspaceProvider";

function StudentAccountsContent() {
  const supabase = useMemo(() => createClient(), []);
  const { user, madrasaId, workspaceData, refreshWorkspace } =
    useMadrasaWorkspace();

  const { students, feePayments } = workspaceData;

  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    formatMonthKey(new Date())
  );
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [amountInput, setAmountInput] = useState<string>("");
  const [payDate, setPayDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [noteInput, setNoteInput] = useState<string>("");
  const [isDueSettlement, setIsDueSettlement] = useState<boolean>(false);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<string>("");
  const [errorNotice, setErrorNotice] = useState<string>("");

  useEffect(() => {
    if (students.length === 0) {
      setSelectedStudentId("");
      return;
    }
    if (!selectedStudentId || !students.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, selectedStudentId]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s: Student) =>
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

  const studentStats = useMemo(() => {
    if (!activeStudent) {
      return {
        monthFee: 0,
        paidInMonth: 0,
        currentDue: 0,
        prevDue: 0,
        totalDue: 0,
        allTimePaid: 0,
      };
    }

    const monthFee = getStudentFeeForMonth(activeStudent, selectedMonth);
    const monthPayments = feePayments.filter(
      (p) => p.studentId === activeStudent.id && p.month === selectedMonth
    );
    const paidInMonth = monthPayments.reduce(
      (s, p) => s + (Number(p.amountPaid) || 0),
      0
    );
    const currentDue = Math.max(0, monthFee - paidInMonth);
    const prevDue = getStudentPreviousDues(
      activeStudent,
      selectedMonth,
      feePayments
    ).totalPreviousDue;
    const totalDue = prevDue + currentDue;

    const allTimePaid = feePayments
      .filter((p) => p.studentId === activeStudent.id)
      .reduce((s, p) => s + (Number(p.amountPaid) || 0), 0);

    return {
      monthFee,
      paidInMonth,
      currentDue,
      prevDue,
      totalDue,
      allTimePaid,
    };
  }, [activeStudent, selectedMonth, feePayments]);

  const studentHistory = useMemo(() => {
    if (!activeStudent) return [];
    return feePayments
      .filter((p) => p.studentId === activeStudent.id)
      .sort((a, b) => {
        const cmp = (a.paidDate || "").localeCompare(b.paidDate || "");
        if (cmp !== 0) return cmp;
        return (a.id || "").localeCompare(b.id || "");
      });
  }, [activeStudent, feePayments]);

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !madrasaId || !activeStudent) return;

    const amt = Math.max(0, Number(amountInput) || 0);
    if (amt <= 0) return;

    const cleanNote = noteInput.trim();
    const noteToSave =
      `${isDueSettlement ? "[DUE_SETTLEMENT]" : ""} ${cleanNote}`.trim() ||
      null;

    setIsSubmitting(true);
    setErrorNotice("");
    setActionNotice("");

    try {
      const { error } = await supabase.from("fee_payments").insert({
        madrasa_id: madrasaId,
        owner_id: user.id,
        student_id: activeStudent.id,
        month_key: selectedMonth,
        paid_amount: amt,
        paid_at: `${payDate}T12:00:00.000Z`,
        note: noteToSave,
      });

      if (error) throw error;

      await refreshWorkspace();
      setAmountInput("");
      setNoteInput("");
      setIsDueSettlement(false);
      setActionNotice(
        `${activeStudent.name}-এর ${formatCurrency(amt)} বেতন আদায় ডাটাবেজে সংরক্ষিত হয়েছে।`
      );
      setTimeout(() => setActionNotice(""), 3500);
    } catch (err) {
      setErrorNotice(
        err instanceof Error
          ? err.message
          : "বেতন আদায় সংরক্ষণ করতে সমস্যা হয়েছে।"
      );
    } finally {
      setIsSubmitting(false);
    }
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
                  ছাত্রীর বেতন আদায় ও হিসাব
                </h1>
                <p className="text-xs text-slate-500">
                  ছাত্রী নির্বাচন করে মাসিক বেতন, বকেয়া পরিশোধ ও সিরিয়াল আদায় হিস্ট্রি দেখুন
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
                if (e.target.value) setSelectedMonth(e.target.value);
              }}
              className="bg-transparent text-sm font-bold text-slate-900 focus:outline-none tabular-nums"
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-7 space-y-5">
        {actionNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            {actionNotice}
          </div>
        )}

        {errorNotice && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
            {errorNotice}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900">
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
                const mFee = getStudentFeeForMonth(stu, selectedMonth);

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
                        <div className="font-bold text-sm text-slate-900">
                          {stu.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {stu.department} ·{" "}
                          {stu.isResidential ? "আবাসিক" : "অনাবাসিক"}
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-emerald-900 tabular-nums">
                        {formatCurrency(mFee || stu.monthlyFee)}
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
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-900">
                        {activeStudent.name}
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        {activeStudent.department} · অভিভাবক:{" "}
                        <strong className="text-slate-700">
                          {activeStudent.guardianName}
                        </strong>{" "}
                        · যোগদান:{" "}
                        <strong className="text-slate-700 tabular-nums">
                          {activeStudent.joinedDate}
                        </strong>
                      </p>
                    </div>

                    <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 px-4 py-3 text-left md:text-right shrink-0 tabular-nums">
                      <div className="text-[11px] font-bold text-emerald-800">
                        মাসিক বেতন ({selectedMonth})
                      </div>
                      <div className="text-2xl font-extrabold text-emerald-950 mt-0.5">
                        {formatCurrency(studentStats.monthFee)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 tabular-nums">
                    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5">
                      <div className="text-xs font-semibold text-emerald-800">
                        এই মাসে আদায়কৃত
                      </div>
                      <div className="text-xl font-extrabold text-emerald-950 mt-1">
                        {formatCurrency(studentStats.paidInMonth)}
                      </div>
                    </div>

                    <div className="rounded-xl border border-red-200/80 bg-red-50/40 p-3.5">
                      <div className="text-xs font-semibold text-red-700">
                        মোট বকেয়া (পূর্বের + চলতি)
                      </div>
                      <div className="text-xl font-extrabold text-red-700 mt-1">
                        {formatCurrency(studentStats.totalDue)}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                      <div className="text-xs font-semibold text-slate-600">
                        সর্বমোট আদায়
                      </div>
                      <div className="text-xl font-extrabold text-slate-900 mt-1">
                        {formatCurrency(studentStats.allTimePaid)}
                      </div>
                    </div>
                  </div>

                  <form
                    onSubmit={handleAddPayment}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 rounded-xl border border-slate-200 bg-slate-50/80 p-4"
                  >
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        আদায়কৃত টাকা (৳) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={amountInput}
                        onChange={(e) => setAmountInput(e.target.value)}
                        placeholder="টাকার পরিমাণ"
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        তারিখ ({getBanglaDayName(payDate) || "বার"})
                      </label>
                      <input
                        type="date"
                        required
                        value={payDate}
                        onChange={(e) => setPayDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        নোট / মন্তব্য
                      </label>
                      <input
                        type="text"
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="ঐচ্ছিক মন্তব্য"
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
                      />
                    </div>

                    <div className="flex flex-col justify-end gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isDueSettlement}
                          onChange={(e) => setIsDueSettlement(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                        বকেয়া সমন্বয় হিসেবে চিহ্নিত করুন
                      </label>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-sm font-bold px-4 py-2 transition cursor-pointer"
                      >
                        {isSubmitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <PlusCircle className="w-4 h-4" />
                        )}
                        বেতন জমা দিন
                      </button>
                    </div>
                  </form>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <ListOrdered className="w-4 h-4 text-emerald-800" />
                    {activeStudent.name} — সিরিয়াল বেতন আদায় বিবরণ (
                    {studentHistory.length}টি এন্ট্রি)
                  </h3>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                          <th className="py-2.5 px-3">সিরিয়াল</th>
                          <th className="py-2.5 px-3">মাস</th>
                          <th className="py-2.5 px-3">তারিখ ও বার</th>
                          <th className="py-2.5 px-3">মন্তব্য</th>
                          <th className="py-2.5 px-3 text-right">
                            আদায়কৃত টাকা
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {studentHistory.map((rec, idx) => (
                          <tr key={rec.id} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-3 font-bold text-slate-500 tabular-nums">
                              #{idx + 1}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-800 tabular-nums">
                              {rec.month}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-slate-700 tabular-nums">
                              {rec.paidDate} (
                              {rec.dayName ||
                                getBanglaDayName(rec.paidDate) ||
                                "—"}
                              )
                            </td>
                            <td className="py-2.5 px-3 text-xs text-slate-600">
                              {rec.isDueSettlement && (
                                <span className="mr-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                                  বকেয়া সমন্বয়
                                </span>
                              )}
                              {rec.note || "—"}
                            </td>
                            <td className="py-2.5 px-3 text-right font-extrabold text-emerald-800 tabular-nums">
                              {formatCurrency(rec.amountPaid)}
                            </td>
                          </tr>
                        ))}

                        {studentHistory.length === 0 && (
                          <tr>
                            <td
                              colSpan={5}
                              className="py-8 text-center text-xs text-slate-500"
                            >
                              {activeStudent.name}-এর এখনো কোনো বেতন আদায়ের
                              রেকর্ড নেই।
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
                কোনো ছাত্রীর ডেটা পাওয়া যায়নি। প্রথমে ছাত্রী পোর্টাল থেকে ছাত্রী
                যুক্ত করুন।
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default function StudentAccountsPage() {
  return (
    <MadrasaWorkspaceProvider>
      <StudentAccountsContent />
    </MadrasaWorkspaceProvider>
  );
}