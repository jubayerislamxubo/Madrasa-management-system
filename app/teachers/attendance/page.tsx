"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarCheck2,
  Save,
  ListOrdered,
  CheckCircle2,
  Users,
  Wallet,
} from "lucide-react";
import {
  Teacher,
  TeacherAttendanceRecord,
  TeacherAttendanceStatus,
} from "@/types/madrasa";
import { formatMonthKey, getBanglaDayName } from "@/lib/finance";

const STORAGE_KEY = "madrasa_management_system_v1";

const STATUS_LABEL: Record<TeacherAttendanceStatus, string> = {
  present: "উপস্থিত",
  absent: "অনুপস্থিত",
  leave: "ছুটি",
  late: "বিলম্বে",
};

const STATUS_BADGE: Record<TeacherAttendanceStatus, string> = {
  present: "bg-emerald-50 text-emerald-800 border border-emerald-200",
  absent: "bg-red-50 text-red-700 border border-red-200",
  leave: "bg-amber-50 text-amber-800 border border-amber-200",
  late: "bg-slate-100 text-slate-700 border border-slate-200",
};

export default function TeacherAttendancePage() {
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    formatMonthKey(new Date())
  );
  const [attendanceDate, setAttendanceDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [records, setRecords] = useState<TeacherAttendanceRecord[]>([]);

  const [draftStatusMap, setDraftStatusMap] = useState<
    Record<string, TeacherAttendanceStatus>
  >({});
  const [draftNoteMap, setDraftNoteMap] = useState<Record<string, string>>({});
  const [logStatusFilter, setLogStatusFilter] = useState<
    "all" | TeacherAttendanceStatus
  >("all");
  const [savedNotice, setSavedNotice] = useState<string>("");

  const initializedForDateRef = useRef<string>("");

  const persistAttendanceToStorage = (nextRecords: TeacherAttendanceRecord[]) => {
    try {
      const existingRaw = localStorage.getItem(STORAGE_KEY);
      const existing = existingRaw ? JSON.parse(existingRaw) : {};
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          ...existing,
          teacherAttendance: nextRecords,
        })
      );
      window.dispatchEvent(new Event("madrasa-data-updated"));
    } catch {
      // স্টোরেজ কোটা পূর্ণ হলে নিরাপদে উপেক্ষা করা হবে
    }
  };

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.teachers)) {
          setTeachers(parsed.teachers);
        }
        if (Array.isArray(parsed.teacherAttendance)) {
          setRecords(parsed.teacherAttendance);
        }
      } catch {
        // স্টোরেজ ত্রুটি হলে ডিফল্ট স্টেট ব্যবহৃত হবে
      }
    };

    syncFromStorage();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        initializedForDateRef.current = "";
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

  const activeTeachers = useMemo(
    () => teachers.filter((t) => t.status === "active"),
    [teachers]
  );

  // শুধুমাত্র তারিখ বদলালে বা প্রথমবার শিক্ষিকা লোড হলে ড্রাফট সেট করবে
  useEffect(() => {
    if (activeTeachers.length === 0) return;
    const initKey = `${attendanceDate}::${activeTeachers.map((t) => t.id).join(",")}`;
    if (initializedForDateRef.current === initKey) return;

    const nextStatus: Record<string, TeacherAttendanceStatus> = {};
    const nextNote: Record<string, string> = {};

    for (const t of activeTeachers) {
      const existing = records.find(
        (r) => r.teacherId === t.id && r.date === attendanceDate
      );
      nextStatus[t.id] = existing ? existing.status : "present";
      nextNote[t.id] = existing?.note || "";
    }

    setDraftStatusMap(nextStatus);
    setDraftNoteMap(nextNote);
    initializedForDateRef.current = initKey;
  }, [activeTeachers, records, attendanceDate]);

  const handleDateChange = (nextDate: string) => {
    if (!nextDate) return;
    initializedForDateRef.current = "";
    setAttendanceDate(nextDate);
    setSelectedMonth(nextDate.slice(0, 7));
  };

  const handleMarkAllPresent = () => {
    const allPresent: Record<string, TeacherAttendanceStatus> = {};
    for (const t of activeTeachers) {
      allPresent[t.id] = "present";
    }
    setDraftStatusMap(allPresent);
  };

  const handleSaveAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!attendanceDate || activeTeachers.length === 0) return;

    const monthKey = attendanceDate.slice(0, 7);
    const dayName = getBanglaDayName(attendanceDate);

    const otherDays = records.filter((r) => r.date !== attendanceDate);
    const forDay: TeacherAttendanceRecord[] = activeTeachers.map((t) => ({
      id: `att-${t.id}-${attendanceDate}`,
      teacherId: t.id,
      date: attendanceDate,
      month: monthKey,
      dayName,
      status: draftStatusMap[t.id] || "present",
      note: (draftNoteMap[t.id] || "").trim() || undefined,
    }));

    const nextRecords = [...forDay, ...otherDays];
    setRecords(nextRecords);
    setSelectedMonth(monthKey);
    persistAttendanceToStorage(nextRecords);

    setSavedNotice(
      `${attendanceDate} (${dayName || "বার"}) তারিখের ${activeTeachers.length} জন শিক্ষিকার হাজিরা সংরক্ষিত হয়েছে।`
    );
    setTimeout(() => setSavedNotice(""), 3000);
  };

  const monthSummary = useMemo(() => {
    const list = records.filter((r) => r.month === selectedMonth);
    const present = list.filter((r) => r.status === "present").length;
    const absent = list.filter((r) => r.status === "absent").length;
    const leave = list.filter((r) => r.status === "leave").length;
    const late = list.filter((r) => r.status === "late").length;
    const total = list.length;
    const attendanceRate =
      total > 0 ? Math.round(((present + late) / total) * 100) : 0;

    return {
      present,
      absent,
      leave,
      late,
      total,
      attendanceRate,
    };
  }, [records, selectedMonth]);

  const serialLogs = useMemo(() => {
    return records
      .filter((r) => r.month === selectedMonth)
      .filter((r) =>
        logStatusFilter === "all" ? true : r.status === logStatusFilter
      )
      .sort((a, b) => {
        const cmp = (a.date || "").localeCompare(b.date || "");
        if (cmp !== 0) return cmp;
        return (a.teacherId || "").localeCompare(b.teacherId || "");
      });
  }, [records, selectedMonth, logStatusFilter]);

  const getTeacherName = (id: string) =>
    teachers.find((t) => t.id === id)?.name || "অজানা শিক্ষিকা";

  const toggleStatusFilter = (status: TeacherAttendanceStatus) => {
    setLogStatusFilter((prev) => (prev === status ? "all" : status));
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
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
                <CalendarCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
                  শিক্ষিকা হাজিরা
                </h1>
                <p className="text-xs text-slate-500">
                  তারিখ ও বার অনুযায়ী শিক্ষিকাদের হাজিরা ও মাসিক রেকর্ড
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/teachers"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/80 hover:bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-950 transition"
            >
              <Users className="w-3.5 h-3.5 text-amber-700" />
              শিক্ষিকা পোর্টাল
            </Link>
            <Link
              href="/accounts/teachers"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition"
            >
              <Wallet className="w-3.5 h-3.5 text-amber-700" />
              বেতন হিসাব
            </Link>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5">
              <span className="text-xs font-semibold text-slate-600">মাস:</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => {
                  if (!e.target.value) return;
                  setSelectedMonth(e.target.value);
                  const currentDay = attendanceDate.slice(8, 10) || "01";
                  handleDateChange(`${e.target.value}-${currentDay}`);
                }}
                className="bg-transparent text-sm font-bold text-slate-900 focus:outline-none tabular-nums"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-7 space-y-7">
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 tabular-nums">
          <button
            type="button"
            onClick={() => toggleStatusFilter("present")}
            className={`text-left rounded-2xl border bg-white p-5 shadow-xs transition cursor-pointer ${
              logStatusFilter === "present"
                ? "border-emerald-600 ring-2 ring-emerald-600/15"
                : "border-slate-200/90 hover:border-emerald-300"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500">উপস্থিত</span>
              {monthSummary.total > 0 && (
                <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                  {monthSummary.attendanceRate}% হার
                </span>
              )}
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1.5">
              {monthSummary.present}
            </div>
          </button>

          <button
            type="button"
            onClick={() => toggleStatusFilter("absent")}
            className={`text-left rounded-2xl border bg-white p-5 shadow-xs transition cursor-pointer ${
              logStatusFilter === "absent"
                ? "border-red-600 ring-2 ring-red-600/15"
                : "border-slate-200/90 hover:border-red-300"
            }`}
          >
            <div className="text-xs font-bold text-slate-500">অনুপস্থিত</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-red-700 mt-1.5">
              {monthSummary.absent}
            </div>
          </button>

          <button
            type="button"
            onClick={() => toggleStatusFilter("leave")}
            className={`text-left rounded-2xl border bg-white p-5 shadow-xs transition cursor-pointer ${
              logStatusFilter === "leave"
                ? "border-amber-600 ring-2 ring-amber-600/15"
                : "border-slate-200/90 hover:border-amber-300"
            }`}
          >
            <div className="text-xs font-bold text-slate-500">ছুটি</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-1.5">
              {monthSummary.leave}
            </div>
          </button>

          <button
            type="button"
            onClick={() => toggleStatusFilter("late")}
            className={`text-left rounded-2xl border bg-white p-5 shadow-xs transition cursor-pointer ${
              logStatusFilter === "late"
                ? "border-slate-800 ring-2 ring-slate-800/15"
                : "border-slate-200/90 hover:border-slate-400"
            }`}
          >
            <div className="text-xs font-bold text-slate-500">বিলম্বে</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5">
              {monthSummary.late}
            </div>
          </button>
        </section>

        <form
          onSubmit={handleSaveAttendance}
          className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                দৈনিক হাজিরা ({activeTeachers.length} জন সক্রিয় শিক্ষিকা)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                তারিখ: {attendanceDate} · বার:{" "}
                <strong className="text-slate-700">
                  {getBanglaDayName(attendanceDate) || "—"}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeTeachers.length > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllPresent}
                  className="rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-900 transition cursor-pointer"
                >
                  সবাইকে উপস্থিত করুন
                </button>
              )}

              <input
                type="date"
                required
                value={attendanceDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-slate-400"
              />
            </div>
          </div>

          {savedNotice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              {savedNotice}
            </div>
          )}

          <div className="divide-y divide-slate-100">
            {activeTeachers.map((teacher) => {
              const currentStatus = draftStatusMap[teacher.id] || "present";
              const currentNote = draftNoteMap[teacher.id] || "";

              return (
                <div
                  key={teacher.id}
                  className="py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {teacher.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {teacher.designation}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        "present",
                        "absent",
                        "leave",
                        "late",
                      ] as TeacherAttendanceStatus[]
                    ).map((st) => {
                      const active = currentStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            setDraftStatusMap((prev) => ({
                              ...prev,
                              [teacher.id]: st,
                            }))
                          }
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                            active
                              ? STATUS_BADGE[st] + " ring-1 ring-slate-900/20"
                              : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {STATUS_LABEL[st]}
                        </button>
                      );
                    })}

                    <input
                      type="text"
                      value={currentNote}
                      onChange={(e) =>
                        setDraftNoteMap((prev) => ({
                          ...prev,
                          [teacher.id]: e.target.value,
                        }))
                      }
                      placeholder="মন্তব্য (ঐচ্ছিক)"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-slate-400 w-44"
                    />
                  </div>
                </div>
              );
            })}

            {activeTeachers.length === 0 && (
              <div className="py-8 text-center text-xs text-slate-500">
                কোনো সক্রিয় শিক্ষিকা পাওয়া যায়নি। প্রথমে শিক্ষিকা পোর্টাল থেকে
                শিক্ষিকা যুক্ত করুন।
              </div>
            )}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={activeTeachers.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold px-4 py-2 transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              হাজিরা সংরক্ষণ করুন
            </button>
          </div>
        </form>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 tabular-nums">
              <ListOrdered className="w-4 h-4 text-slate-600" />
              {selectedMonth} মাসের শিক্ষিকা হাজিরা লগ ({serialLogs.length}টি
              এন্ট্রি)
            </h2>

            {logStatusFilter !== "all" && (
              <button
                type="button"
                onClick={() => setLogStatusFilter("all")}
                className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition cursor-pointer"
              >
                ফিল্টার: {STATUS_LABEL[logStatusFilter]} · সব দেখুন
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                  <th className="py-2.5 px-3">সিরিয়াল</th>
                  <th className="py-2.5 px-3">শিক্ষিকা</th>
                  <th className="py-2.5 px-3">তারিখ</th>
                  <th className="py-2.5 px-3">বার</th>
                  <th className="py-2.5 px-3">অবস্থা</th>
                  <th className="py-2.5 px-3">মন্তব্য</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {serialLogs.map((rec, idx) => (
                  <tr key={rec.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3 text-xs font-semibold text-slate-500 tabular-nums">
                      #{idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {getTeacherName(rec.teacherId)}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 tabular-nums">
                      {rec.date}
                    </td>
                    <td className="py-2.5 px-3 text-xs font-medium text-slate-700">
                      {rec.dayName || getBanglaDayName(rec.date) || "—"}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_BADGE[rec.status]
                        }`}
                      >
                        {STATUS_LABEL[rec.status]}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-500">
                      {rec.note || "—"}
                    </td>
                  </tr>
                ))}

                {serialLogs.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-xs text-slate-500"
                    >
                      এই মাসে এখনো কোনো হাজিরা রেকর্ড নেই।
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