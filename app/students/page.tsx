"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  GraduationCap,
  UserPlus,
  Search,
  Ban,
  RotateCcw,
  Pencil,
  Check,
  X,
  AlertTriangle,
  ChevronDown,
  ListFilter,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SalaryHistoryItem, Student } from "@/types/madrasa";
import {
  formatCurrency,
  formatMonthKey,
  getStudentFeeForMonth,
  getStudentPreviousDues,
} from "@/lib/finance";
import MadrasaWorkspaceProvider, {
  useMadrasaWorkspace,
} from "@/components/MadrasaWorkspaceProvider";

const INITIAL_PAGE_SIZE = 10;

function StudentsPortalContent() {
  const supabase = useMemo(() => createClient(), []);
  const { user, madrasaId, workspaceData, refreshWorkspace } =
    useMadrasaWorkspace();

  const { students, feePayments } = workspaceData;

  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    formatMonthKey(new Date())
  );
  const [actionNotice, setActionNotice] = useState<string>("");
  const [errorNotice, setErrorNotice] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "cancelled"
  >("all");
  const [deptFilter, setDeptFilter] = useState<string>("সব");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_PAGE_SIZE);

  // Add student states
  const [name, setName] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState("হিফজ");
  const [isResidential, setIsResidential] = useState(true);
  const [monthlyFee, setMonthlyFee] = useState("");
  const [joinedDate, setJoinedDate] = useState(`${formatMonthKey()}-01`);

  // Edit fee states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFee, setEditFee] = useState<string>("");
  const [editEffectiveMonth, setEditEffectiveMonth] = useState<string>(
    formatMonthKey()
  );

  // Cancel states
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelDate, setCancelDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [cancelReason, setCancelReason] = useState<string>("");

  const showNotice = (msg: string) => {
    setErrorNotice("");
    setActionNotice(msg);
    setTimeout(() => setActionNotice(""), 3500);
  };

  const showError = (msg: string) => {
    setActionNotice("");
    setErrorNotice(msg);
    setTimeout(() => setErrorNotice(""), 4500);
  };

  const buildStudentExtraData = (stu: Student) => ({
    name: stu.name,
    guardianName: stu.guardianName,
    phone: stu.phone,
    department: stu.department,
    isResidential: stu.isResidential,
    monthlyFee: stu.monthlyFee,
    joinedDate: stu.joinedDate,
    status: stu.status,
    cancelledDate: stu.cancelledDate,
    cancelReason: stu.cancelReason,
    feeHistory: stu.feeHistory || [],
  });

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !madrasaId) return;
    const cleanName = name.trim();
    if (!cleanName) return;

    const feeNum = Math.max(0, Number(monthlyFee) || 0);
    const effectiveJoinedDate = joinedDate || `${selectedMonth}-01`;
    const cleanGuardian = guardianName.trim() || "অভিভাবক";
    const cleanPhone = phone.trim();

    const initialHistory: SalaryHistoryItem[] = [
      {
        id: `fh-${Date.now()}`,
        previousAmount: 0,
        newAmount: feeNum,
        effectiveMonth: effectiveJoinedDate.slice(0, 7),
        changedAt: new Date().toISOString(),
        note: "নতুন ভর্তি",
      },
    ];

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("students").insert({
        madrasa_id: madrasaId,
        owner_id: user.id,
        full_name: cleanName,
        guardian_name: cleanGuardian,
        phone: cleanPhone,
        student_type: isResidential ? "residential" : "non_residential",
        monthly_fee: feeNum,
        admission_date: effectiveJoinedDate,
        status: "active",
        extra_data: {
          name: cleanName,
          guardianName: cleanGuardian,
          phone: cleanPhone,
          department,
          isResidential,
          monthlyFee: feeNum,
          joinedDate: effectiveJoinedDate,
          status: "active",
          feeHistory: initialHistory,
        },
      });

      if (error) throw error;

      await refreshWorkspace();
      setName("");
      setGuardianName("");
      setPhone("");
      setMonthlyFee("");
      showNotice(
        `নতুন ছাত্রী "${cleanName}" (${formatCurrency(feeNum)}) ডাটাবেজে যুক্ত হয়েছে।`
      );
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : "ছাত্রী যুক্ত করতে সমস্যা হয়েছে।"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelStudent = async (student: Student) => {
    if (!user || !madrasaId) return;
    const reason = cancelReason.trim() || "বাতিল করা হয়েছে";

    setIsSubmitting(true);
    try {
      const updatedStudent: Student = {
        ...student,
        status: "cancelled",
        cancelledDate: cancelDate,
        cancelReason: reason,
      };

      const { error } = await supabase
        .from("students")
        .update({
          status: "cancelled",
          extra_data: buildStudentExtraData(updatedStudent),
        })
        .eq("id", student.id)
        .eq("madrasa_id", madrasaId)
        .eq("owner_id", user.id);

      if (error) throw error;

      await refreshWorkspace();
      setCancellingId(null);
      setCancelReason("");
      showNotice("ছাত্রীর ভর্তি বাতিল করা হয়েছে এবং হিসাব আপডেট হয়েছে।");
    } catch (err) {
      showError(
        err instanceof Error ? err.message : "ভর্তি বাতিল করতে সমস্যা হয়েছে।"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestoreStudent = async (student: Student) => {
    if (!user || !madrasaId) return;
    setIsSubmitting(true);
    try {
      const updatedStudent: Student = {
        ...student,
        status: "active",
        cancelledDate: undefined,
        cancelReason: undefined,
      };

      const { error } = await supabase
        .from("students")
        .update({
          status: "active",
          extra_data: buildStudentExtraData(updatedStudent),
        })
        .eq("id", student.id)
        .eq("madrasa_id", madrasaId)
        .eq("owner_id", user.id);

      if (error) throw error;

      await refreshWorkspace();
      showNotice("ছাত্রী পুনরায় সক্রিয় করা হয়েছে।");
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : "ছাত্রী পুনরায় সক্রিয় করতে সমস্যা হয়েছে।"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveFeeEdit = async (student: Student) => {
    if (!user || !madrasaId) return;
    const num = Number(editFee);
    if (Number.isNaN(num) || num < 0) return;

    const effectiveMonth = editEffectiveMonth || selectedMonth;
    const nextFeeHistory: SalaryHistoryItem[] = [
      ...(student.feeHistory || []),
      {
        id: `fh-${Date.now()}`,
        previousAmount: student.monthlyFee,
        newAmount: num,
        effectiveMonth,
        changedAt: new Date().toISOString(),
        note: "মাসিক বেতন এডিট করা হয়েছে",
      },
    ];
    const nextMonthlyFee =
      effectiveMonth <= selectedMonth ? num : student.monthlyFee;

    setIsSubmitting(true);
    try {
      const updatedStudent: Student = {
        ...student,
        monthlyFee: nextMonthlyFee,
        feeHistory: nextFeeHistory,
      };

      const { error } = await supabase
        .from("students")
        .update({
          monthly_fee: nextMonthlyFee,
          extra_data: buildStudentExtraData(updatedStudent),
        })
        .eq("id", student.id)
        .eq("madrasa_id", madrasaId)
        .eq("owner_id", user.id);

      if (error) throw error;

      await refreshWorkspace();
      setEditingId(null);
      showNotice("ছাত্রীর মাসিক বেতন ডাটাবেজে আপডেট হয়েছে।");
    } catch (err) {
      showError(
        err instanceof Error ? err.message : "বেতন আপডেট করতে সমস্যা হয়েছে।"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === "active"),
    [students]
  );
  const cancelledStudents = useMemo(
    () => students.filter((s) => s.status === "cancelled"),
    [students]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((s) =>
        statusFilter === "all" ? true : s.status === statusFilter
      )
      .filter((s) =>
        deptFilter === "সব" ? true : s.department === deptFilter
      )
      .filter((s) =>
        !q
          ? true
          : `${s.name} ${s.guardianName} ${s.department} ${s.phone}`
              .toLowerCase()
              .includes(q)
      );
  }, [students, statusFilter, deptFilter, searchQuery]);

  const visibleStudents = useMemo(
    () => filteredStudents.slice(0, visibleCount),
    [filteredStudents, visibleCount]
  );
  const hasMore = filteredStudents.length > visibleCount;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              মূল ড্যাশবোর্ড
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-900 text-white">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
                  ছাত্রী ব্যবস্থাপনা পোর্টাল
                </h1>
                <p className="text-xs text-slate-500">
                  ভর্তি, বাতিল, বেতন এডিট ও বকেয়া অবস্থা
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <span className="text-xs font-semibold text-slate-600">মাস:</span>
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

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-emerald-800">
              মোট সক্রিয় ছাত্রী
            </div>
            <div className="text-3xl font-extrabold text-emerald-950 mt-1 tabular-nums">
              {activeStudents.length} জন
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-slate-600">
              বাতিলকৃত ছাত্রী
            </div>
            <div className="text-3xl font-extrabold text-slate-700 mt-1 tabular-nums">
              {cancelledStudents.length} জন
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-amber-800">
              মোট তালিকাভুক্ত রেকর্ড
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {students.length} জন
            </div>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-emerald-800" />
            নতুন ছাত্রী ভর্তি করুন
          </h2>

          <form
            onSubmit={handleAddStudent}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
          >
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ছাত্রীর পূর্ণ নাম *"
              className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-emerald-700 focus:outline-none"
            />
            <input
              type="text"
              value={guardianName}
              onChange={(e) => setGuardianName(e.target.value)}
              placeholder="অভিভাবকের নাম"
              className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-emerald-700 focus:outline-none"
            />
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-emerald-700 focus:outline-none"
            >
              <option value="নূরানী">বিভাগ: নূরানী</option>
              <option value="নাজেরা">বিভাগ: নাজেরা</option>
              <option value="হিফজ">বিভাগ: হিফজ</option>
              <option value="কিতাব">বিভাগ: কিতাব</option>
            </select>
            <select
              value={isResidential ? "res" : "non-res"}
              onChange={(e) => setIsResidential(e.target.value === "res")}
              className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-emerald-700 focus:outline-none"
            >
              <option value="res">আবাসিক ছাত্রী</option>
              <option value="non-res">অনাবাসিক ছাত্রী</option>
            </select>
            <input
              type="number"
              min="0"
              required
              value={monthlyFee}
              onChange={(e) => setMonthlyFee(e.target.value)}
              placeholder="মাসিক বেতন (৳) *"
              className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-emerald-700 focus:outline-none tabular-nums"
            />
            <input
              type="date"
              required
              value={joinedDate}
              onChange={(e) => setJoinedDate(e.target.value)}
              className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-emerald-700 focus:outline-none tabular-nums"
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="মোবাইল নম্বর (ঐচ্ছিক)"
              className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-emerald-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 transition cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              ছাত্রী যুক্ত করুন
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <ListFilter className="w-4 h-4 text-slate-600" />
              <h2 className="text-base font-bold text-slate-900 tabular-nums">
                ছাত্রী তালিকা ({visibleStudents.length} / {filteredStudents.length}{" "}
                জন দেখাচ্ছে)
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(INITIAL_PAGE_SIZE);
                  }}
                  placeholder="নাম দিয়ে খুঁজুন..."
                  className="pl-9 pr-3 py-1.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-700"
                />
              </div>

              <select
                value={deptFilter}
                onChange={(e) => {
                  setDeptFilter(e.target.value);
                  setVisibleCount(INITIAL_PAGE_SIZE);
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50"
              >
                <option value="সব">সব বিভাগ</option>
                <option value="নূরানী">নূরানী</option>
                <option value="নাজেরা">নাজেরা</option>
                <option value="হিফজ">হিফজ</option>
                <option value="কিতাব">কিতাব</option>
              </select>

              {(["all", "active", "cancelled"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab);
                    setVisibleCount(INITIAL_PAGE_SIZE);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    statusFilter === tab
                      ? "bg-emerald-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {tab === "all"
                    ? "সবাই"
                    : tab === "active"
                    ? "সক্রিয়"
                    : "বাতিল"}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                  <th className="py-3 px-3">ছাত্রী ও বিভাগ</th>
                  <th className="py-3 px-3">ধরন</th>
                  <th className="py-3 px-3">মাসিক বেতন ({selectedMonth})</th>
                  <th className="py-3 px-3">বকেয়া অবস্থা</th>
                  <th className="py-3 px-3">অবস্থা</th>
                  <th className="py-3 px-3 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleStudents.map((student) => {
                  const isCancelled = student.status === "cancelled";
                  const monthFee = getStudentFeeForMonth(student, selectedMonth);
                  const prevDue = getStudentPreviousDues(
                    student,
                    selectedMonth,
                    feePayments
                  ).totalPreviousDue;
                  const paidThisMonth = feePayments
                    .filter(
                      (p) =>
                        p.studentId === student.id && p.month === selectedMonth
                    )
                    .reduce((s, p) => s + (Number(p.amountPaid) || 0), 0);
                  const currentDue = Math.max(0, monthFee - paidThisMonth);
                  const totalDue = prevDue + currentDue;

                  return (
                    <tr
                      key={student.id}
                      className={
                        isCancelled
                          ? "bg-slate-50/80 text-slate-500"
                          : "hover:bg-slate-50/60"
                      }
                    >
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">
                          {student.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {student.department} · অভিভাবক:{" "}
                          {student.guardianName}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs">
                        {student.isResidential ? "আবাসিক" : "অনাবাসিক"}
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        {editingId === student.id ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="number"
                              min="0"
                              value={editFee}
                              onChange={(e) => setEditFee(e.target.value)}
                              className="w-24 px-2 py-1 text-xs border rounded-lg bg-white"
                            />
                            <input
                              type="month"
                              value={editEffectiveMonth}
                              onChange={(e) =>
                                setEditEffectiveMonth(e.target.value)
                              }
                              className="px-2 py-1 text-xs border rounded-lg bg-white"
                            />
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => handleSaveFeeEdit(student)}
                              className="p-1 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1 rounded-lg bg-slate-200 text-slate-700 hover:bg-slate-300 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-800">
                              {formatCurrency(monthFee || student.monthlyFee)}
                            </span>
                            {!isCancelled && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(student.id);
                                  setEditFee(String(student.monthlyFee));
                                  setEditEffectiveMonth(selectedMonth);
                                  setCancellingId(null);
                                }}
                                className="inline-flex items-center gap-1 text-xs text-emerald-800 hover:underline cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                এডিট
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        {totalDue > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-red-50 border border-red-200 px-2 py-0.5 text-xs font-bold text-red-700">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            বকেয়া: {formatCurrency(totalDue)}
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-emerald-700">
                            বকেয়া নেই
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {isCancelled ? (
                          <div>
                            <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                              বাতিল
                            </span>
                            {student.cancelledDate && (
                              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                                {student.cancelledDate}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 border border-emerald-200">
                            সক্রিয়
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {cancellingId === student.id ? (
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <input
                              type="date"
                              value={cancelDate}
                              onChange={(e) => setCancelDate(e.target.value)}
                              className="px-2 py-1 text-xs border rounded-lg bg-white tabular-nums"
                            />
                            <input
                              type="text"
                              value={cancelReason}
                              onChange={(e) => setCancelReason(e.target.value)}
                              placeholder="কারণ"
                              className="w-24 px-2 py-1 text-xs border rounded-lg bg-white"
                            />
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => handleCancelStudent(student)}
                              className="px-2.5 py-1 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-800 cursor-pointer"
                            >
                              বাতিল নিশ্চিত
                            </button>
                            <button
                              type="button"
                              onClick={() => setCancellingId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs cursor-pointer"
                            >
                              বন্ধ
                            </button>
                          </div>
                        ) : isCancelled ? (
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => handleRestoreStudent(student)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            পুনরায় সক্রিয়
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setCancellingId(student.id);
                              setEditingId(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            বাতিল করুন
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {visibleStudents.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      কোনো ছাত্রীর তথ্য পাওয়া যায়নি।
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {(hasMore || visibleCount > INITIAL_PAGE_SIZE) && (
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              {hasMore && (
                <button
                  type="button"
                  onClick={() =>
                    setVisibleCount((prev) => prev + INITIAL_PAGE_SIZE)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold px-4 py-2 transition cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                  Load More (আরও {filteredStudents.length - visibleCount} জন
                  দেখুন)
                </button>
              )}
              {hasMore && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredStudents.length)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-bold px-4 py-2 transition cursor-pointer"
                >
                  সম্পূর্ণ তালিকা দেখুন ({filteredStudents.length} জন)
                </button>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default function StudentsPage() {
  return (
    <MadrasaWorkspaceProvider>
      <StudentsPortalContent />
    </MadrasaWorkspaceProvider>
  );
}