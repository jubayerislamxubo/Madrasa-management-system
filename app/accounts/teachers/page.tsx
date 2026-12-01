"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Users,
  PlusCircle,
  Search,
  UserCheck,
  Calendar,
  Phone,
  Briefcase,
  Award,
  ListOrdered,
  CalendarCheck,
  ClockAlert,
} from "lucide-react";
import { Teacher, TeacherSalaryRecord } from "@/types/madrasa";
import {
  formatCurrency,
  formatMonthKey,
  getBanglaDayName,
  getTeacherSalaryForMonth,
} from "@/lib/finance";

const STORAGE_KEY = "madrasa_management_system_v1";

interface UnpaidMonthItem {
  month: string;
  expected: number;
  given: number;
  unpaid: number;
  statusLabel: "অপরিশোধিত" | "আংশিক বাকি";
}

function buildMonthRange(startMonth: string, endMonth: string): string[] {
  if (!startMonth || !endMonth) return [];
  const [sy, sm] = startMonth.split("-").map(Number);
  const [ey, em] = endMonth.split("-").map(Number);
  if (!sy || !sm || !ey || !em) return [];

  const months: string[] = [];
  let y = sy;
  let m = sm;
  let guard = 0;

  while ((y < ey || (y === ey && m <= em)) && guard < 120) {
    months.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    guard += 1;
  }
  return months;
}

export default function TeacherAccountsPage() {
  const currentMonthKey = formatMonthKey(new Date());
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    formatMonthKey(new Date())
  );
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherRecords, setTeacherRecords] = useState<TeacherSalaryRecord[]>([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isHydrated, setIsHydrated] = useState(false);

  // শিক্ষিকা বেতন ও বোনাস ফর্ম স্টেট
  const [givenAmount, setGivenAmount] = useState<string>("");
  const [bonusAmount, setBonusAmount] = useState<string>("0");
  const [bonusReason, setBonusReason] = useState<string>("");
  const [payDate, setPayDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [note, setNote] = useState<string>("");

  // LocalStorage থেকে ডেটা লোড
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.teachers)) {
          setTeachers(parsed.teachers);
          if (parsed.teachers.length > 0) {
            setSelectedTeacherId(parsed.teachers[0].id);
          }
        }
        if (Array.isArray(parsed.teacherRecords)) {
          setTeacherRecords(parsed.teacherRecords);
        }
      }
    } catch {
      // স্টোরেজ ত্রুটি হলে ডিফল্ট স্টেট ব্যবহৃত হবে
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // পরিবর্তন সাথে সাথে LocalStorage-এ সংরক্ষণ
  useEffect(() => {
    if (!isHydrated) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const existing = raw ? JSON.parse(raw) : {};
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          ...existing,
          teachers,
          teacherRecords,
        })
      );
    } catch {
      // কোটা পূর্ণ হলে নিরাপদে উপেক্ষা করা হবে
    }
  }, [isHydrated, teachers, teacherRecords]);

  const filteredTeachers = useMemo(() => {
    return teachers.filter((t) =>
      `${t.name} ${t.fatherName || ""} ${t.designation} ${t.phone}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
    );
  }, [teachers, searchQuery]);

  const activeTeacher = useMemo(() => {
    return (
      teachers.find((t) => t.id === selectedTeacherId) ||
      filteredTeachers[0] ||
      teachers[0] ||
      null
    );
  }, [teachers, selectedTeacherId, filteredTeachers]);

  // নির্বাচিত শিক্ষিকার সিরিয়াল অনুযায়ী বেতন ও বোনাস রেকর্ড (তারিখ অনুযায়ী সাজানো)
  const teacherSerialRecords = useMemo(() => {
    if (!activeTeacher) return [];
    return teacherRecords
      .filter((r) => r.teacherId === activeTeacher.id)
      .sort((a, b) => {
        const dateCmp = a.paidDate.localeCompare(b.paidDate);
        if (dateCmp !== 0) return dateCmp;
        return a.id.localeCompare(b.id);
      });
  }, [activeTeacher, teacherRecords]);

  // শিক্ষিকার যোগদানের মাস থেকে বর্তমান/নির্বাচিত মাস পর্যন্ত যেসব মাসে বেতন দেওয়া হয়নি বা বাকি আছে
  const unpaidMonthsBreakdown = useMemo<UnpaidMonthItem[]>(() => {
    if (!activeTeacher) return [];
    const joinMonth = (activeTeacher.joinedDate || currentMonthKey).slice(0, 7);
    const endRange =
      selectedMonth > currentMonthKey ? selectedMonth : currentMonthKey;
    const months = buildMonthRange(joinMonth, endRange);

    const items: UnpaidMonthItem[] = [];
    for (const m of months) {
      const expected = getTeacherSalaryForMonth(activeTeacher, m);
      const monthRecs = teacherRecords.filter(
        (r) => r.teacherId === activeTeacher.id && r.month === m
      );
      const given = monthRecs.reduce((sum, r) => sum + r.amountGiven, 0);
      const unpaid = Math.max(0, expected - given);

      if (unpaid > 0) {
        items.push({
          month: m,
          expected,
          given,
          unpaid,
          statusLabel: given === 0 ? "অপরিশোধিত" : "আংশিক বাকি",
        });
      }
    }
    return items;
  }, [activeTeacher, selectedMonth, currentMonthKey, teacherRecords]);

  const totalUnpaidAcrossMonths = useMemo(() => {
    return unpaidMonthsBreakdown.reduce((sum, item) => sum + item.unpaid, 0);
  }, [unpaidMonthsBreakdown]);

  const teacherFinancialStats = useMemo(() => {
    if (!activeTeacher) {
      return {
        expectedSalary: 0,
        givenInMonth: 0,
        bonusInMonth: 0,
        dueAmount: 0,
        advanceOrExcess: 0,
        allTimeGiven: 0,
        allTimeBonus: 0,
      };
    }

    const expectedSalary = getTeacherSalaryForMonth(
      activeTeacher,
      selectedMonth
    );
    const monthRecs = teacherRecords.filter(
      (r) => r.teacherId === activeTeacher.id && r.month === selectedMonth
    );
    const hasMonthEntry = monthRecs.length > 0;
    const givenInMonth = monthRecs.reduce((s, r) => s + r.amountGiven, 0);
    const bonusInMonth = monthRecs.reduce((s, r) => s + r.bonusAmount, 0);

    let dueAmount = 0;
    let advanceOrExcess = 0;
    if (hasMonthEntry) {
      const diff = expectedSalary - givenInMonth;
      if (diff > 0) dueAmount = diff;
      else if (diff < 0) advanceOrExcess = Math.abs(diff);
    }

    const allTimeGiven = teacherSerialRecords.reduce(
      (s, r) => s + r.amountGiven,
      0
    );
    const allTimeBonus = teacherSerialRecords.reduce(
      (s, r) => s + r.bonusAmount,
      0
    );

    return {
      expectedSalary,
      givenInMonth,
      bonusInMonth,
      dueAmount,
      advanceOrExcess,
      allTimeGiven,
      allTimeBonus,
    };
  }, [activeTeacher, selectedMonth, teacherRecords, teacherSerialRecords]);

  const handleRecordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTeacher) return;
    const given = Number(givenAmount) || 0;
    const bonus = Number(bonusAmount) || 0;
    if (given <= 0 && bonus <= 0) return;

    const newRec: TeacherSalaryRecord = {
      id: `tr-${Date.now()}`,
      teacherId: activeTeacher.id,
      month: selectedMonth,
      amountGiven: given,
      bonusAmount: bonus,
      bonusReason: bonus > 0 ? bonusReason.trim() || "বোনাস" : undefined,
      paidDate: payDate,
      dayName: getBanglaDayName(payDate),
      note: note.trim() || undefined,
    };

    setTeacherRecords((prev) => [newRec, ...prev]);
    setGivenAmount("");
    setBonusAmount("0");
    setBonusReason("");
    setNote("");
  };

  return (
    <div className="min-h-screen bg-slate-50/95 text-slate-900">
      {/* টপ নেভিগেশন বার */}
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
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-700 text-white">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
                  শিক্ষিকার বেতন, বোনাস ও সিরিয়াল বিবরণ
                </h1>
                <p className="text-xs text-slate-500">
                  যেকোনো শিক্ষিকা নির্বাচন করে তার পরিচয়, যোগদানের তারিখ, বাকি মাস ও বেতন-বোনাস দেখুন
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/teachers/attendance"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/80 hover:bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-950 transition"
            >
              <CalendarCheck className="w-3.5 h-3.5 text-amber-700" />
              শিক্ষিকা হাজিরা
            </Link>

            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <span className="text-xs font-semibold text-slate-600">
                হিসাবের মাস:
              </span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent text-sm font-bold text-slate-900 focus:outline-none tabular-nums"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* বাম কলাম (৪ কলাম): শিক্ষিকা নির্বাচন তালিকা */}
        <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-amber-700" />
              শিক্ষিকা তালিকা ({filteredTeachers.length} জন)
            </h2>
            <Link
              href="/teachers"
              className="text-xs font-bold text-amber-800 hover:underline"
            >
              শিক্ষিকা পোর্টাল →
            </Link>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম বা পদবি দিয়ে খুঁজুন..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:border-amber-700 focus:outline-none"
            />
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {filteredTeachers.map((tch) => {
              const isSelected = activeTeacher?.id === tch.id;
              const isCancelled = tch.status === "cancelled";

              return (
                <button
                  key={tch.id}
                  type="button"
                  onClick={() => setSelectedTeacherId(tch.id)}
                  className={`w-full text-left rounded-xl border p-3.5 transition cursor-pointer ${
                    isSelected
                      ? "border-amber-700 bg-amber-50/70 shadow-2xs"
                      : "border-slate-200/80 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                        <span>{tch.name}</span>
                        {isCancelled && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                            বাতিল
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {tch.designation} · যোগদান: {tch.joinedDate}
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-amber-900 tabular-nums">
                      {formatCurrency(
                        getTeacherSalaryForMonth(tch, selectedMonth)
                      )}
                    </span>
                  </div>
                </button>
              );
            })}

            {filteredTeachers.length === 0 && (
              <div className="py-8 text-center text-xs text-slate-500">
                কোনো শিক্ষিকার তথ্য খুঁজে পাওয়া যায়নি।
              </div>
            )}
          </div>
        </aside>

        {/* ডান কলাম (৮ কলাম): নির্বাচিত শিক্ষিকার পরিচয়, যোগদানের তারিখ, ফর্ম, বাকি মাস ও সিরিয়াল হিস্ট্রি */}
        <section className="lg:col-span-8 space-y-6">
          {activeTeacher ? (
            <>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-extrabold text-slate-900">
                        {activeTeacher.name}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          activeTeacher.status === "active"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {activeTeacher.status === "active"
                          ? "সক্রিয় শিক্ষিকা"
                          : "বাতিলকৃত"}
                      </span>
                    </div>

                    {/* পরিচয় ও যোগদানের তারিখ */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-600 pt-1">
                      <div className="flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>
                          পদবি:{" "}
                          <strong className="text-slate-800">
                            {activeTeacher.designation}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>
                          যোগদানের তারিখ:{" "}
                          <strong className="text-slate-900">
                            {activeTeacher.joinedDate}
                          </strong>{" "}
                          ({getBanglaDayName(activeTeacher.joinedDate) || "বার"})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>
                          মোবাইল:{" "}
                          <strong className="text-slate-800">
                            {activeTeacher.phone || "উল্লেখ নেই"}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <Award className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>
                          সর্বমোট বোনাস:{" "}
                          <strong className="text-emerald-800">
                            {formatCurrency(teacherFinancialStats.allTimeBonus)}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 px-4 py-3 text-left md:text-right shrink-0 tabular-nums">
                    <div className="text-[11px] font-bold text-amber-800">
                      নির্বাচিত মাসের প্রাপ্য ({selectedMonth})
                    </div>
                    <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
                      {formatCurrency(teacherFinancialStats.expectedSalary)}
                    </div>
                  </div>
                </div>

                {/* ৩টি পরিসংখ্যান বক্স */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 tabular-nums">
                  <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3.5">
                    <div className="text-xs font-semibold text-amber-800">
                      এই মাসে প্রদত্ত বেতন
                    </div>
                    <div className="text-xl font-extrabold text-slate-900 mt-1">
                      {formatCurrency(teacherFinancialStats.givenInMonth)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5">
                    <div className="text-xs font-semibold text-emerald-800">
                      এই মাসে বোনাস
                    </div>
                    <div className="text-xl font-extrabold text-emerald-900 mt-1">
                      {formatCurrency(teacherFinancialStats.bonusInMonth)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                    <div className="text-xs font-semibold text-slate-600">
                      সর্বমোট বাকি বেতন (সব মাস)
                    </div>
                    <div className="text-sm font-extrabold mt-1.5">
                      {totalUnpaidAcrossMonths > 0 ? (
                        <span className="text-red-700">
                          {formatCurrency(totalUnpaidAcrossMonths)} (
                          {unpaidMonthsBreakdown.length} মাস)
                        </span>
                      ) : (
                        <span className="text-emerald-700">সব মাস পরিশোধিত</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* বেতন ও বোনাস এন্ট্রি ফর্ম */}
                <form
                  onSubmit={handleRecordSubmit}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 rounded-xl border border-slate-200 bg-slate-50/80 p-4"
                >
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      প্রদত্ত বেতন (৳)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={givenAmount}
                      onChange={(e) => setGivenAmount(e.target.value)}
                      placeholder="০"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      বোনাস (৳)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={bonusAmount}
                      onChange={(e) => setBonusAmount(e.target.value)}
                      placeholder="০"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      বোনাসের কারণ
                    </label>
                    <input
                      type="text"
                      value={bonusReason}
                      onChange={(e) => setBonusReason(e.target.value)}
                      placeholder="যেমন: ঈদ / বিশেষ দায়িত্ব"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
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
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="ঐচ্ছিক মন্তব্য"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
                    />
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-sm font-bold px-4 py-2 transition cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4" />
                      হিসাব যুক্ত করুন
                    </button>
                  </div>
                </form>
              </div>

              {/* যেসব মাসের বেতন এখনো দেওয়া হয়নি / বাকি আছে তার সিরিয়াল বিবরণ */}
              <div className="rounded-2xl border border-red-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 tabular-nums">
                    <ClockAlert className="w-4 h-4 text-red-700" />
                    {activeTeacher.name} — যেসব মাসের বেতন দেওয়া হয়নি / বাকি (
                    {unpaidMonthsBreakdown.length}টি মাস)
                  </h3>
                  {totalUnpaidAcrossMonths > 0 && (
                    <span className="rounded-lg bg-red-50 border border-red-200 px-3 py-1 text-xs font-extrabold text-red-700 tabular-nums">
                      মোট বাকি: {formatCurrency(totalUnpaidAcrossMonths)}
                    </span>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                        <th className="py-2.5 px-3">সিরিয়াল</th>
                        <th className="py-2.5 px-3">মাস</th>
                        <th className="py-2.5 px-3">অবস্থা</th>
                        <th className="py-2.5 px-3 text-right">নির্ধারিত বেতন</th>
                        <th className="py-2.5 px-3 text-right">প্রদত্ত টাকা</th>
                        <th className="py-2.5 px-3 text-right">দেওয়া হয়নি / বাকি</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {unpaidMonthsBreakdown.map((item, idx) => (
                        <tr key={item.month} className="hover:bg-red-50/20">
                          <td className="py-2.5 px-3 font-bold text-slate-500 tabular-nums">
                            #{idx + 1}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-slate-900 tabular-nums">
                            {item.month}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                                item.statusLabel === "অপরিশোধিত"
                                  ? "bg-red-50 text-red-700 border border-red-200"
                                  : "bg-amber-50 text-amber-800 border border-amber-200"
                              }`}
                            >
                              {item.statusLabel}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-700 tabular-nums">
                            {formatCurrency(item.expected)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-700 tabular-nums">
                            {formatCurrency(item.given)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-extrabold text-red-700 tabular-nums">
                            {formatCurrency(item.unpaid)}
                          </td>
                        </tr>
                      ))}

                      {unpaidMonthsBreakdown.length === 0 && (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-6 text-center text-xs font-semibold text-emerald-700"
                          >
                            {activeTeacher.name}-এর যোগদানের মাস থেকে বর্তমান মাস
                            পর্যন্ত কোনো মাসের বেতন বাকি নেই।
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* নির্বাচিত শিক্ষিকার সিরিয়াল অনুযায়ী বেতন ও বোনাস হিস্ট্রি টেবিল */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <ListOrdered className="w-4 h-4 text-amber-700" />
                    {activeTeacher.name} — সিরিয়াল বেতন ও বোনাস বিবরণ (
                    {teacherSerialRecords.length}টি এন্ট্রি)
                  </h3>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                        <th className="py-2.5 px-3">সিরিয়াল</th>
                        <th className="py-2.5 px-3">মাস</th>
                        <th className="py-2.5 px-3">তারিখ</th>
                        <th className="py-2.5 px-3">বার</th>
                        <th className="py-2.5 px-3 text-right">প্রদত্ত বেতন</th>
                        <th className="py-2.5 px-3 text-right">বোনাস ও কারণ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {teacherSerialRecords.map((rec, idx) => (
                        <tr key={rec.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-bold text-slate-500 tabular-nums">
                            #{idx + 1}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-800 tabular-nums">
                            {rec.month}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-700 tabular-nums">
                            {rec.paidDate}
                          </td>
                          <td className="py-2.5 px-3 text-xs font-semibold text-amber-800">
                            {rec.dayName ||
                              getBanglaDayName(rec.paidDate) ||
                              "—"}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums">
                            {formatCurrency(rec.amountGiven)}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            <div className="font-bold text-emerald-800">
                              {formatCurrency(rec.bonusAmount)}
                            </div>
                            {rec.bonusAmount > 0 && (
                              <div className="text-[11px] text-slate-500">
                                {rec.bonusReason || "বোনাস"}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}

                      {teacherSerialRecords.length === 0 && (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-8 text-center text-xs text-slate-500"
                          >
                            {activeTeacher.name}-এর এখনো কোনো বেতন বা বোনাসের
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
              কোনো শিক্ষিকার ডেটা পাওয়া যায়নি। প্রথমে শিক্ষিকা পোর্টাল থেকে
              শিক্ষিকা যুক্ত করুন।
            </div>
          )}
        </section>
      </main>
    </div>
  );
}