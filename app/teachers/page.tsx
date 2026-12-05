"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Users,
  UserPlus,
  Search,
  Ban,
  RotateCcw,
  Pencil,
  Check,
  X,
  ChevronDown,
  ListFilter,
  CalendarCheck,
  Wallet,
  UserCheck,
  MapPin,
  IdCard,
  FileText,
  Calendar,
  Phone,
  Briefcase,
  Sparkles,
  ClockAlert,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SalaryHistoryItem, Teacher } from "@/types/madrasa";
import {
  formatCurrency,
  formatMonthKey,
  getBanglaDayName,
  getTeacherSalaryForMonth,
} from "@/lib/finance";
import MadrasaWorkspaceProvider, {
  useMadrasaWorkspace,
} from "@/components/MadrasaWorkspaceProvider";

const INITIAL_PAGE_SIZE = 10;

function buildMonthRange(startMonth: string, endMonth: string): string[] {
  if (!startMonth || !endMonth || startMonth > endMonth) return [];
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

function TeachersPortalContent() {
  const supabase = useMemo(() => createClient(), []);
  const { user, madrasaId, terminology, workspaceData, refreshWorkspace } =
    useMadrasaWorkspace();

  const {
    teachers,
    teacherRecords,
    teacherAttendance: attendanceRecords,
  } = workspaceData;

  const currentMonthKey = formatMonthKey(new Date());
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    formatMonthKey(new Date())
  );
  const [actionNotice, setActionNotice] = useState<string>("");
  const [errorNotice, setErrorNotice] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "cancelled"
  >("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_PAGE_SIZE);

  // নির্বাচিত শিক্ষিকার/শিক্ষকের সম্পূর্ণ প্রোফাইল ও হিস্ট্রি ড্রয়ার
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(
    null
  );
  const [profileMonthFilter, setProfileMonthFilter] = useState<string>("all");

  // নতুন শিক্ষিকা/শিক্ষক যুক্ত করার স্টেটসমূহ
  const [name, setName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [designation, setDesignation] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [nidNumber, setNidNumber] = useState("");
  const [profileNote, setProfileNote] = useState("");
  const [monthlySalary, setMonthlySalary] = useState("");
  const [joinedDate, setJoinedDate] = useState(`${formatMonthKey()}-01`);

  // বেতন এডিট স্টেটসমূহ
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSalary, setEditSalary] = useState<string>("");
  const [editEffectiveMonth, setEditEffectiveMonth] = useState<string>(
    formatMonthKey()
  );

  // বাতিল স্টেটসমূহ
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

  const buildTeacherExtraData = (tch: Teacher) => ({
    name: tch.name,
    fatherName: tch.fatherName,
    address: tch.address,
    nidNumber: tch.nidNumber,
    profileNote: tch.profileNote,
    designation: tch.designation,
    phone: tch.phone,
    monthlySalary: tch.monthlySalary,
    joinedDate: tch.joinedDate,
    status: tch.status,
    cancelledDate: tch.cancelledDate,
    cancelReason: tch.cancelReason,
    salaryHistory: tch.salaryHistory || [],
  });

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !madrasaId) return;
    const cleanName = name.trim();
    if (!cleanName) return;

    const salNum = Math.max(0, Number(monthlySalary) || 0);
    const effectiveJoinedDate = joinedDate || `${selectedMonth}-01`;
    const cleanDesignation =
      designation.trim() || terminology.teacherSingular;
    const cleanPhone = phone.trim();

    const initialHistory: SalaryHistoryItem[] = [
      {
        id: `sh-${Date.now()}`,
        previousAmount: 0,
        newAmount: salNum,
        effectiveMonth: effectiveJoinedDate.slice(0, 7),
        changedAt: new Date().toISOString(),
        note: "নতুন নিয়োগ",
      },
    ];

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("teachers").insert({
        madrasa_id: madrasaId,
        owner_id: user.id,
        full_name: cleanName,
        designation: cleanDesignation,
        phone: cleanPhone,
        monthly_salary: salNum,
        joining_date: effectiveJoinedDate,
        status: "active",
        extra_data: {
          name: cleanName,
          fatherName: fatherName.trim() || undefined,
          address: address.trim() || undefined,
          nidNumber: nidNumber.trim() || undefined,
          profileNote: profileNote.trim() || undefined,
          designation: cleanDesignation,
          phone: cleanPhone,
          monthlySalary: salNum,
          joinedDate: effectiveJoinedDate,
          status: "active",
          salaryHistory: initialHistory,
        },
      });

      if (error) throw error;

      await refreshWorkspace();
      setName("");
      setFatherName("");
      setPhone("");
      setAddress("");
      setNidNumber("");
      setProfileNote("");
      setMonthlySalary("");
      showNotice(
        `নতুন ${terminology.teacherSingular} "${cleanName}" ডাটাবেজে যুক্ত হয়েছে এবং সিঙ্ক হয়েছে।`
      );
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : `${terminology.teacherSingular} যুক্ত করতে সমস্যা হয়েছে।`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelTeacher = async (teacher: Teacher) => {
    if (!user || !madrasaId) return;
    const reason = cancelReason.trim() || "বাতিল করা হয়েছে";

    setIsSubmitting(true);
    try {
      const updatedTeacher: Teacher = {
        ...teacher,
        status: "cancelled",
        cancelledDate: cancelDate,
        cancelReason: reason,
      };

      const { error } = await supabase
        .from("teachers")
        .update({
          status: "cancelled",
          extra_data: buildTeacherExtraData(updatedTeacher),
        })
        .eq("id", teacher.id)
        .eq("madrasa_id", madrasaId)
        .eq("owner_id", user.id);

      if (error) throw error;

      await refreshWorkspace();
      setCancellingId(null);
      setCancelReason("");
      showNotice(
        `${terminology.teacherGenitive} নিয়োগ বাতিল করা হয়েছে।`
      );
    } catch (err) {
      showError(
        err instanceof Error ? err.message : "নিয়োগ বাতিল করতে সমস্যা হয়েছে।"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestoreTeacher = async (teacher: Teacher) => {
    if (!user || !madrasaId) return;
    setIsSubmitting(true);
    try {
      const updatedTeacher: Teacher = {
        ...teacher,
        status: "active",
        cancelledDate: undefined,
        cancelReason: undefined,
      };

      const { error } = await supabase
        .from("teachers")
        .update({
          status: "active",
          extra_data: buildTeacherExtraData(updatedTeacher),
        })
        .eq("id", teacher.id)
        .eq("madrasa_id", madrasaId)
        .eq("owner_id", user.id);

      if (error) throw error;

      await refreshWorkspace();
      showNotice(
        `${terminology.teacherSingular} পুনরায় সক্রিয় করা হয়েছে।`
      );
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : `${terminology.teacherSingular} সক্রিয় করতে সমস্যা হয়েছে।`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveSalaryEdit = async (teacher: Teacher) => {
    if (!user || !madrasaId) return;
    const num = Number(editSalary);
    if (Number.isNaN(num) || num < 0) return;

    const effectiveMonth = editEffectiveMonth || selectedMonth;
    const nextHistory: SalaryHistoryItem[] = [
      ...(teacher.salaryHistory || []),
      {
        id: `sh-${Date.now()}`,
        previousAmount: teacher.monthlySalary,
        newAmount: num,
        effectiveMonth,
        changedAt: new Date().toISOString(),
        note: "মাসিক বেতন এডিট করা হয়েছে",
      },
    ];
    const nextMonthlySalary =
      effectiveMonth <= selectedMonth ? num : teacher.monthlySalary;

    setIsSubmitting(true);
    try {
      const updatedTeacher: Teacher = {
        ...teacher,
        monthlySalary: nextMonthlySalary,
        salaryHistory: nextHistory,
      };

      const { error } = await supabase
        .from("teachers")
        .update({
          monthly_salary: nextMonthlySalary,
          extra_data: buildTeacherExtraData(updatedTeacher),
        })
        .eq("id", teacher.id)
        .eq("madrasa_id", madrasaId)
        .eq("owner_id", user.id);

      if (error) throw error;

      await refreshWorkspace();
      setEditingId(null);
      showNotice(
        `${terminology.teacherGenitive} মাসিক বেতন ডাটাবেজে আপডেট হয়েছে।`
      );
    } catch (err) {
      showError(
        err instanceof Error ? err.message : "বেতন আপডেট করতে সমস্যা হয়েছে।"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeTeachers = useMemo(
    () => teachers.filter((t) => t.status === "active"),
    [teachers]
  );
  const cancelledTeachers = useMemo(
    () => teachers.filter((t) => t.status === "cancelled"),
    [teachers]
  );

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teachers
      .filter((t) =>
        statusFilter === "all" ? true : t.status === statusFilter
      )
      .filter((t) =>
        !q
          ? true
          : `${t.name} ${t.fatherName || ""} ${t.designation} ${t.phone} ${
              t.nidNumber || ""
            }`
              .toLowerCase()
              .includes(q)
      );
  }, [teachers, statusFilter, searchQuery]);

  const visibleTeachers = useMemo(
    () => filteredTeachers.slice(0, visibleCount),
    [filteredTeachers, visibleCount]
  );
  const hasMore = filteredTeachers.length > visibleCount;

  const selectedTeacher = useMemo(
    () => teachers.find((t) => t.id === selectedTeacherId) || null,
    [teachers, selectedTeacherId]
  );

  const teacherProfileAnalytics = useMemo(() => {
    if (!selectedTeacher) return null;

    const allTeacherAttendance = attendanceRecords
      .filter((r) => r.teacherId === selectedTeacher.id)
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

    const allTeacherSalaryRecs = teacherRecords
      .filter((r) => r.teacherId === selectedTeacher.id)
      .sort((a, b) => (b.paidDate || "").localeCompare(a.paidDate || ""));

    const joinMonth = (selectedTeacher.joinedDate || selectedMonth).slice(0, 7);
    const maxEndMonth =
      selectedMonth > currentMonthKey ? selectedMonth : currentMonthKey;
    const rangeMonths =
      joinMonth <= maxEndMonth ? buildMonthRange(joinMonth, maxEndMonth) : [];

    const availableMonths = Array.from(
      new Set([
        ...rangeMonths,
        ...allTeacherAttendance.map(
          (r) => r.month || (r.date || "").slice(0, 7)
        ),
        ...allTeacherSalaryRecs.map(
          (r) => r.month || (r.paidDate || "").slice(0, 7)
        ),
        selectedMonth,
      ])
    )
      .filter(Boolean)
      .sort((a, b) => b.localeCompare(a));

    const filteredAttendance =
      profileMonthFilter === "all"
        ? allTeacherAttendance
        : allTeacherAttendance.filter(
            (r) => (r.month || (r.date || "").slice(0, 7)) === profileMonthFilter
          );

    const filteredSalaryRecs =
      profileMonthFilter === "all"
        ? allTeacherSalaryRecs
        : allTeacherSalaryRecs.filter(
            (r) =>
              (r.month || (r.paidDate || "").slice(0, 7)) === profileMonthFilter
          );

    const presentDays = filteredAttendance.filter(
      (r) => r.status === "present"
    ).length;
    const absentDays = filteredAttendance.filter(
      (r) => r.status === "absent"
    ).length;
    const leaveDays = filteredAttendance.filter(
      (r) => r.status === "leave"
    ).length;
    const lateDays = filteredAttendance.filter(
      (r) => r.status === "late"
    ).length;

    const totalGiven = filteredSalaryRecs.reduce(
      (sum, r) => sum + (Number(r.amountGiven) || 0),
      0
    );
    const totalBonus = filteredSalaryRecs.reduce(
      (sum, r) => sum + (Number(r.bonusAmount) || 0),
      0
    );

    const monthsForSummary =
      profileMonthFilter === "all" ? availableMonths : [profileMonthFilter];

    const monthlyBreakdown = monthsForSummary.map((m) => {
      const expected = getTeacherSalaryForMonth(selectedTeacher, m);
      const mRecs = allTeacherSalaryRecs.filter(
        (r) => (r.month || (r.paidDate || "").slice(0, 7)) === m
      );
      const given = mRecs.reduce(
        (s, r) => s + (Number(r.amountGiven) || 0),
        0
      );
      const bonus = mRecs.reduce(
        (s, r) => s + (Number(r.bonusAmount) || 0),
        0
      );
      const unpaid = Math.max(0, expected - given);

      return {
        month: m,
        expectedSalary: expected,
        amountGiven: given,
        bonusAmount: bonus,
        unpaidAmount: unpaid,
        payments: mRecs,
      };
    });

    const unpaidMonths = monthlyBreakdown
      .filter((item) => item.unpaidAmount > 0)
      .sort((a, b) => a.month.localeCompare(b.month));

    const totalUnpaidAmount = unpaidMonths.reduce(
      (sum, item) => sum + item.unpaidAmount,
      0
    );

    return {
      availableMonths,
      filteredAttendance,
      filteredSalaryRecs,
      presentDays,
      absentDays,
      leaveDays,
      lateDays,
      totalGiven,
      totalBonus,
      monthlyBreakdown,
      unpaidMonths,
      totalUnpaidAmount,
    };
  }, [
    selectedTeacher,
    attendanceRecords,
    teacherRecords,
    selectedMonth,
    currentMonthKey,
    profileMonthFilter,
  ]);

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
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-700 text-white">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {terminology.teacherSingular} ব্যবস্থাপনা পোর্টাল
                </h1>
                <p className="text-xs text-slate-500">
                  নিয়োগ, বাতিল, বেতন এডিট, সম্পূর্ণ প্রোফাইল ও মাসিক হাজিরা-বেতন
                  ইতিহাস
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/teachers/attendance"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-950 transition"
            >
              <CalendarCheck className="w-3.5 h-3.5 text-amber-700" />
              {terminology.teacherSingular} হাজিরা পেজ
            </Link>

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
            <div className="text-xs font-semibold text-amber-800">
              মোট সক্রিয় {terminology.teacherSingular}
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {activeTeachers.length} জন
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-slate-600">
              বাতিলকৃত {terminology.teacherSingular}
            </div>
            <div className="text-3xl font-extrabold text-slate-700 mt-1 tabular-nums">
              {cancelledTeachers.length} জন
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-emerald-800">
              মোট তালিকাভুক্ত রেকর্ড
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {teachers.length} জন
            </div>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-amber-700" />
              নতুন {terminology.teacherSingular} যুক্ত করুন
            </h2>
            <span className="text-[11px] text-slate-500">
              {terminology.teacherGenitive} নামে ক্লিক করলে প্রোফাইল, বাকি মাস ও
              সম্পূর্ণ হিসাব দেখা যাবে
            </span>
          </div>

          <form onSubmit={handleAddTeacher} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={`${terminology.teacherGenitive} নাম *`}
                className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-amber-700 focus:outline-none"
              />
              <input
                type="text"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                placeholder="বাবার নাম"
                className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-amber-700 focus:outline-none"
              />
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder={`পদবি (যেমন: সিনিয়র ${terminology.teacherSingular})`}
                className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-amber-700 focus:outline-none"
              />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="মোবাইল নম্বর"
                className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-amber-700 focus:outline-none"
              />
              <input
                type="number"
                min="0"
                required
                value={monthlySalary}
                onChange={(e) => setMonthlySalary(e.target.value)}
                placeholder="মাসিক বেতন (৳) *"
                className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-amber-700 focus:outline-none tabular-nums"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="ঠিকানা (গ্রাম/মহল্লা, থানা, জেলা)"
                className="lg:col-span-2 px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-amber-700 focus:outline-none"
              />
              <input
                type="text"
                value={nidNumber}
                onChange={(e) => setNidNumber(e.target.value)}
                placeholder="এনআইডি / জন্ম নিবন্ধন নম্বর"
                className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-amber-700 focus:outline-none tabular-nums"
              />
              <input
                type="text"
                value={profileNote}
                onChange={(e) => setProfileNote(e.target.value)}
                placeholder="অতিরিক্ত নোট / মন্তব্য"
                className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-amber-700 focus:outline-none"
              />
              <input
                type="date"
                required
                value={joinedDate}
                onChange={(e) => setJoinedDate(e.target.value)}
                title="যোগদানের তারিখ"
                className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-amber-700 focus:outline-none tabular-nums"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 transition cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                {terminology.teacherSingular} যুক্ত করুন
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <ListFilter className="w-4 h-4 text-slate-600" />
              <h2 className="text-base font-bold text-slate-900 tabular-nums">
                {terminology.teacherSingular} তালিকা ({visibleTeachers.length} /{" "}
                {filteredTeachers.length} জন দেখাচ্ছে)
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
                  placeholder="নাম, বাবার নাম বা পদবি দিয়ে খুঁজুন..."
                  className="pl-9 pr-3 py-1.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-amber-700"
                />
              </div>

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
                      ? "bg-amber-700 text-white"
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
                  <th className="py-3 px-3">
                    {terminology.teacherSingular} ও পদবি
                  </th>
                  <th className="py-3 px-3">মাসিক বেতন ({selectedMonth})</th>
                  <th className="py-3 px-3">বকেয়া / অগ্রিম / বোনাস</th>
                  <th className="py-3 px-3">অবস্থা</th>
                  <th className="py-3 px-3 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleTeachers.map((teacher) => {
                  const isCancelled = teacher.status === "cancelled";
                  const expected = getTeacherSalaryForMonth(
                    teacher,
                    selectedMonth
                  );
                  const recs = teacherRecords.filter(
                    (r) =>
                      r.teacherId === teacher.id && r.month === selectedMonth
                  );
                  const given = recs.reduce(
                    (s, r) => s + (Number(r.amountGiven) || 0),
                    0
                  );
                  const bonus = recs.reduce(
                    (s, r) => s + (Number(r.bonusAmount) || 0),
                    0
                  );
                  const diff = expected - given;

                  return (
                    <tr
                      key={teacher.id}
                      className={
                        isCancelled
                          ? "bg-slate-50/80 text-slate-500"
                          : "hover:bg-slate-50/60"
                      }
                    >
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTeacherId(teacher.id);
                            setProfileMonthFilter("all");
                          }}
                          title="সম্পূর্ণ প্রোফাইল ও পুরনো সব মাসের হিসাব দেখুন"
                          className="font-bold text-slate-900 hover:text-amber-800 underline decoration-amber-600/40 underline-offset-4 transition text-left cursor-pointer"
                        >
                          {teacher.name}
                        </button>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {teacher.designation}
                          {teacher.fatherName
                            ? ` · পিতা: ${teacher.fatherName}`
                            : ""}
                          {teacher.phone ? ` · ${teacher.phone}` : ""}
                        </div>
                      </td>
                      <td className="py-3 px-3 tabular-nums">
                        {editingId === teacher.id ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="number"
                              min="0"
                              value={editSalary}
                              onChange={(e) => setEditSalary(e.target.value)}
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
                              onClick={() => handleSaveSalaryEdit(teacher)}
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
                              {formatCurrency(
                                expected || teacher.monthlySalary
                              )}
                            </span>
                            {!isCancelled && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(teacher.id);
                                  setEditSalary(String(teacher.monthlySalary));
                                  setEditEffectiveMonth(selectedMonth);
                                  setCancellingId(null);
                                }}
                                className="inline-flex items-center gap-1 text-xs text-amber-800 hover:underline cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                এডিট
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs tabular-nums space-y-0.5">
                        {diff > 0 ? (
                          <div className="font-bold text-red-700">
                            বাকি: {formatCurrency(diff)}
                          </div>
                        ) : diff < 0 ? (
                          <div className="font-bold text-amber-800">
                            বেশি/অগ্রিম: {formatCurrency(Math.abs(diff))}
                          </div>
                        ) : (
                          <div className="text-emerald-700 font-medium">
                            বেতন সমান
                          </div>
                        )}
                        {bonus > 0 && (
                          <div className="text-emerald-800 font-semibold">
                            বোনাস: {formatCurrency(bonus)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {isCancelled ? (
                          <div>
                            <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                              বাতিল
                            </span>
                            {teacher.cancelledDate && (
                              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                                {teacher.cancelledDate}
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
                        {cancellingId === teacher.id ? (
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
                              onClick={() => handleCancelTeacher(teacher)}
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
                            onClick={() => handleRestoreTeacher(teacher)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            পুনরায় সক্রিয়
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setCancellingId(teacher.id);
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
                {visibleTeachers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      কোনো {terminology.teacherGenitive} তথ্য পাওয়া যায়নি।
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-700/30 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold px-4 py-2 transition cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                  Load More (আরও {filteredTeachers.length - visibleCount} জন
                  দেখুন)
                </button>
              )}
              {hasMore && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredTeachers.length)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold px-4 py-2 transition cursor-pointer"
                >
                  সম্পূর্ণ তালিকা দেখুন ({filteredTeachers.length} জন)
                </button>
              )}
            </div>
          )}
        </section>
      </main>

      {selectedTeacher && teacherProfileAnalytics && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end"
          onClick={() => setSelectedTeacherId(null)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-white h-full overflow-y-auto border-l border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900">
                    {selectedTeacher.name}
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      selectedTeacher.status === "active"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {selectedTeacher.status === "active" ? "সক্রিয়" : "বাতিল"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedTeacher.designation} · যোগদানের তারিখ:{" "}
                  <strong className="text-slate-700 tabular-nums">
                    {selectedTeacher.joinedDate}
                  </strong>{" "}
                  ({getBanglaDayName(selectedTeacher.joinedDate)})
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTeacherId(null)}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-amber-700" />
                ব্যক্তিগত ও নিয়োগ তথ্য
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    <strong>পদবি:</strong> {selectedTeacher.designation}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    <strong>বাবার নাম:</strong>{" "}
                    {selectedTeacher.fatherName || "উল্লেখ নেই"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="tabular-nums">
                    <strong>মোবাইল:</strong> {selectedTeacher.phone || "নেই"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="tabular-nums">
                    <strong>যোগদান:</strong> {selectedTeacher.joinedDate} (
                    {getBanglaDayName(selectedTeacher.joinedDate)})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <IdCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="tabular-nums">
                    <strong>এনআইডি:</strong>{" "}
                    {selectedTeacher.nidNumber || "উল্লেখ নেই"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    <strong>ঠিকানা:</strong>{" "}
                    {selectedTeacher.address || "উল্লেখ নেই"}
                  </span>
                </div>
              </div>
              {selectedTeacher.profileNote && (
                <div className="pt-2 border-t border-slate-200/80 flex items-start gap-2 text-xs text-slate-600">
                  <FileText className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>নোট:</strong> {selectedTeacher.profileNote}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">
                মাসভিত্তিক হাজিরা ও বেতন ফিল্টার
              </h3>
              <select
                value={profileMonthFilter}
                onChange={(e) => setProfileMonthFilter(e.target.value)}
                className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none tabular-nums"
              >
                <option value="all">সকল মাস (শুরু থেকে আজ পর্যন্ত)</option>
                {teacherProfileAnalytics.availableMonths.map((m) => (
                  <option key={m} value={m}>
                    মাস: {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl border border-red-200/80 bg-red-50/25 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 tabular-nums">
                  <ClockAlert className="w-4 h-4 text-red-700" />
                  কোন মাসে কত টাকা বেতন দেওয়া হয়নি (
                  {teacherProfileAnalytics.unpaidMonths.length}টি মাস)
                </h3>
                {teacherProfileAnalytics.totalUnpaidAmount > 0 && (
                  <span className="rounded-lg bg-red-100 border border-red-200 px-2.5 py-0.5 text-xs font-extrabold text-red-800 tabular-nums">
                    মোট বাকি:{" "}
                    {formatCurrency(teacherProfileAnalytics.totalUnpaidAmount)}
                  </span>
                )}
              </div>

              {teacherProfileAnalytics.unpaidMonths.length === 0 ? (
                <p className="text-xs font-semibold text-emerald-700">
                  নির্বাচিত সময়সীমায় কোনো মাসের বেতন বাকি নেই।
                </p>
              ) : (
                <div className="divide-y divide-red-100 rounded-xl border border-red-200/80 bg-white">
                  {teacherProfileAnalytics.unpaidMonths.map((item) => (
                    <div
                      key={item.month}
                      className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums"
                    >
                      <div>
                        <span className="font-bold text-slate-900">
                          মাস: {item.month}
                        </span>{" "}
                        <span className="text-slate-500">
                          (নির্ধারিত: {formatCurrency(item.expectedSalary)} ·
                          প্রদত্ত: {formatCurrency(item.amountGiven)})
                        </span>
                      </div>
                      <span className="font-extrabold text-red-700">
                        বাকি: {formatCurrency(item.unpaidAmount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-emerald-700" />
                ক্লাস ও হাজিরা পরিসংখ্যান
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
                  <div className="text-[11px] font-bold text-emerald-800">
                    ক্লাস করিয়েছেন (উপস্থিত)
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-950 mt-1 tabular-nums">
                    {teacherProfileAnalytics.presentDays} দিন
                  </div>
                </div>
                <div className="rounded-xl border border-red-200 bg-red-50/60 p-3.5">
                  <div className="text-[11px] font-bold text-red-800">
                    আসেননি (অনুপস্থিত)
                  </div>
                  <div className="text-2xl font-extrabold text-red-900 mt-1 tabular-nums">
                    {teacherProfileAnalytics.absentDays} দিন
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
                  <div className="text-[11px] font-bold text-amber-800">
                    ছুটিতে ছিলেন
                  </div>
                  <div className="text-2xl font-extrabold text-amber-950 mt-1 tabular-nums">
                    {teacherProfileAnalytics.leaveDays} দিন
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="text-[11px] font-bold text-slate-700">
                    বিলম্বে এসেছেন
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                    {teacherProfileAnalytics.lateDays} দিন
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Wallet className="w-4 h-4 text-amber-700" />
                মাসভিত্তিক বেতন, বোনাস ও পরিশোধের বিবরণ
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500">
                    মোট প্রদত্ত বেতন
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 mt-0.5 tabular-nums">
                    {formatCurrency(teacherProfileAnalytics.totalGiven)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="text-xs text-slate-500 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                    মোট প্রদত্ত বোনাস
                  </div>
                  <div className="text-xl font-extrabold text-emerald-800 mt-0.5 tabular-nums">
                    {formatCurrency(teacherProfileAnalytics.totalBonus)}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2.5 px-3">মাস</th>
                      <th className="py-2.5 px-3">নির্ধারিত বেতন</th>
                      <th className="py-2.5 px-3">প্রাপ্ত বেতন</th>
                      <th className="py-2.5 px-3">বোনাস</th>
                      <th className="py-2.5 px-3">বকেয়া / অগ্রিম</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {teacherProfileAnalytics.monthlyBreakdown.map((item) => {
                      const diff = item.expectedSalary - item.amountGiven;
                      return (
                        <tr key={item.month}>
                          <td className="py-2.5 px-3 font-bold text-slate-800">
                            {item.month}
                          </td>
                          <td className="py-2.5 px-3">
                            {formatCurrency(item.expectedSalary)}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">
                            {formatCurrency(item.amountGiven)}
                          </td>
                          <td className="py-2.5 px-3 text-emerald-700 font-semibold">
                            {formatCurrency(item.bonusAmount)}
                          </td>
                          <td className="py-2.5 px-3 font-bold">
                            {diff > 0 ? (
                              <span className="text-red-700">
                                বাকি: {formatCurrency(diff)}
                              </span>
                            ) : diff < 0 ? (
                              <span className="text-amber-800">
                                অগ্রিম/বেশি: {formatCurrency(Math.abs(diff))}
                              </span>
                            ) : (
                              <span className="text-emerald-700">সমান</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="space-y-2 pt-1">
                <div className="text-xs font-bold text-slate-700">
                  বেতন ও বোনাস পরিশোধের তারিখ ও বার
                </div>
                {teacherProfileAnalytics.filteredSalaryRecs.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    এই সময়ে কোনো বেতন বা বোনাস পরিশোধের রেকর্ড নেই।
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/40">
                    {teacherProfileAnalytics.filteredSalaryRecs.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums"
                      >
                        <div>
                          <span className="font-bold text-slate-900">
                            {rec.paidDate}
                          </span>{" "}
                          <span className="text-slate-500">
                            ({rec.dayName || getBanglaDayName(rec.paidDate)})
                          </span>{" "}
                          <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            মাস: {rec.month}
                          </span>
                          {rec.note && (
                            <div className="text-slate-500 mt-0.5">
                              {rec.note}
                            </div>
                          )}
                        </div>
                        <div className="text-right font-bold">
                          <div className="text-slate-900">
                            বেতন: {formatCurrency(rec.amountGiven)}
                          </div>
                          {rec.bonusAmount > 0 && (
                            <div className="text-emerald-700">
                              বোনাস: {formatCurrency(rec.bonusAmount)}
                              {rec.bonusReason ? ` (${rec.bonusReason})` : ""}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">
                তারিখ ও বার অনুযায়ী হাজিরা লগ
              </div>
              {teacherProfileAnalytics.filteredAttendance.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  এই সময়ে কোনো হাজিরা রেকর্ড সংরক্ষিত নেই।
                </p>
              ) : (
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {teacherProfileAnalytics.filteredAttendance.map((att) => {
                    const statusLabel =
                      att.status === "present"
                        ? "উপস্থিত (ক্লাস করিয়েছেন)"
                        : att.status === "absent"
                        ? "অনুপস্থিত (আসেননি)"
                        : att.status === "leave"
                        ? "ছুটি"
                        : "বিলম্বে উপস্থিত";
                    const badgeClass =
                      att.status === "present"
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : att.status === "absent"
                        ? "bg-red-50 text-red-700 border-red-200"
                        : att.status === "leave"
                        ? "bg-amber-50 text-amber-800 border-amber-200"
                        : "bg-slate-100 text-slate-700 border-slate-200";

                    return (
                      <div
                        key={att.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs tabular-nums"
                      >
                        <div>
                          <span className="font-bold text-slate-900">
                            {att.date}
                          </span>{" "}
                          <span className="text-slate-500">
                            ({att.dayName || getBanglaDayName(att.date)})
                          </span>
                          {att.note && (
                            <span className="text-slate-500">
                              {" "}
                              — {att.note}
                            </span>
                          )}
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeClass}`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default function TeachersPage() {
  return (
    <MadrasaWorkspaceProvider>
      <TeachersPortalContent />
    </MadrasaWorkspaceProvider>
  );
}