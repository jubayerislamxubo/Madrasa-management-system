"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  GraduationCap,
  CalendarCheck2,
  ArrowUpRight,
} from "lucide-react";
import { Student, Teacher, TeacherAttendanceRecord } from "@/types/madrasa";
import { formatMonthKey } from "@/lib/finance";

const STORAGE_KEY = "madrasa_management_system_v1";

interface PeopleManagerProps {
  students: Student[];
  teachers: Teacher[];
}

export default function PeopleManager({
  students,
  teachers,
}: PeopleManagerProps) {
  const [attendanceRecords, setAttendanceRecords] = useState<
    TeacherAttendanceRecord[]
  >([]);

  useEffect(() => {
    const syncAttendance = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.teacherAttendance)) {
          setAttendanceRecords(parsed.teacherAttendance);
        }
      } catch {
        // ignore
      }
    };

    syncAttendance();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        syncAttendance();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncAttendance();
      }
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", syncAttendance);
    window.addEventListener("madrasa-data-updated", syncAttendance);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", syncAttendance);
      window.removeEventListener("madrasa-data-updated", syncAttendance);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const activeStudents = students.filter((s) => s.status === "active");
  const cancelledStudents = students.filter((s) => s.status === "cancelled");
  const residentialCount = activeStudents.filter((s) => s.isResidential).length;
  const nonResidentialCount = activeStudents.length - residentialCount;

  const activeTeachers = teachers.filter((t) => t.status === "active");
  const cancelledTeachers = teachers.filter((t) => t.status === "cancelled");

  const currentMonth = formatMonthKey(new Date());
  const monthAttendance = attendanceRecords.filter(
    (r) => r.month === currentMonth
  );
  const presentInMonth = monthAttendance.filter(
    (r) => r.status === "present"
  ).length;
  const absentOrLeaveInMonth = monthAttendance.filter(
    (r) => r.status === "absent" || r.status === "leave"
  ).length;

  return (
    <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {/* কার্ড ১: মোট সক্রিয় ছাত্রী */}
      <Link
        href="/students"
        className="group relative overflow-hidden block rounded-2xl border border-emerald-300/85 hover:border-emerald-600 bg-gradient-to-br from-white via-emerald-50/40 to-teal-100/45 p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
      >
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-500" />
        <div className="flex items-start justify-between gap-4 pt-1">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 border border-emerald-300/70">
              <GraduationCap className="w-3.5 h-3.5 text-emerald-800" />
              ছাত্রী ব্যবস্থাপনা পেজ
            </span>
            <h2 className="text-base font-bold text-slate-800 pt-1">
              মোট সক্রিয় ছাত্রী
            </h2>
            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-4xl font-extrabold tracking-tight text-emerald-950 tabular-nums">
                {activeStudents.length} জন
              </span>
              {cancelledStudents.length > 0 && (
                <span className="rounded-md bg-white/80 px-2.5 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200 tabular-nums">
                  বাতিল: {cancelledStudents.length} জন
                </span>
              )}
            </div>
          </div>

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-900 to-teal-700 text-white shadow-sm group-hover:scale-105 transition-transform">
            <GraduationCap className="w-6 h-6" />
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-emerald-200/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 tabular-nums">
          <span>
            আবাসিক:{" "}
            <strong className="text-emerald-950">{residentialCount}</strong> ·
            অনাবাসিক:{" "}
            <strong className="text-emerald-950">{nonResidentialCount}</strong>
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-800 text-white px-3 py-1 font-bold group-hover:bg-emerald-900 transition">
            ছাত্রী পেজে যান
            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </Link>

      {/* কার্ড ২: মোট সক্রিয় শিক্ষিকা ও স্টাফ */}
      <Link
        href="/teachers"
        className="group relative overflow-hidden block rounded-2xl border border-amber-300/90 hover:border-amber-600 bg-gradient-to-br from-white via-amber-50/45 to-orange-100/45 p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
      >
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-amber-600 via-amber-500 to-orange-500" />
        <div className="flex items-start justify-between gap-4 pt-1">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950 border border-amber-300/80">
              <Users className="w-3.5 h-3.5 text-amber-800" />
              শিক্ষিকা ব্যবস্থাপনা পেজ
            </span>
            <h2 className="text-base font-bold text-slate-800 pt-1">
              মোট সক্রিয় শিক্ষিকা ও স্টাফ
            </h2>
            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-4xl font-extrabold tracking-tight text-amber-950 tabular-nums">
                {activeTeachers.length} জন
              </span>
              {cancelledTeachers.length > 0 && (
                <span className="rounded-md bg-white/80 px-2.5 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200 tabular-nums">
                  বাতিল: {cancelledTeachers.length} জন
                </span>
              )}
            </div>
          </div>

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-700 to-orange-600 text-white shadow-sm group-hover:scale-105 transition-transform">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-amber-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 tabular-nums">
          <span>
            মোট তালিকাভুক্ত:{" "}
            <strong className="text-amber-950">{teachers.length} জন</strong>
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-700 text-white px-3 py-1 font-bold group-hover:bg-amber-800 transition">
            শিক্ষিকা পেজে যান
            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </Link>

      {/* কার্ড ৩: শিক্ষিকা হাজিরা */}
      <Link
        href="/teachers/attendance"
        className="group relative overflow-hidden block rounded-2xl border border-indigo-300/85 hover:border-indigo-600 bg-gradient-to-br from-white via-indigo-50/40 to-sky-100/45 p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 md:col-span-2 xl:col-span-1"
      >
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-indigo-700 via-indigo-600 to-sky-600" />
        <div className="flex items-start justify-between gap-4 pt-1">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-950 border border-indigo-300/75">
              <CalendarCheck2 className="w-3.5 h-3.5 text-indigo-800" />
              শিক্ষিকা হাজিরা পেজ
            </span>
            <h2 className="text-base font-bold text-slate-800 pt-1">
              মাসিক হাজিরা রেকর্ড ({currentMonth})
            </h2>
            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-4xl font-extrabold tracking-tight text-indigo-950 tabular-nums">
                {presentInMonth}
              </span>
              <span className="text-sm font-bold text-indigo-800">
                উপস্থিতি এন্ট্রি
              </span>
            </div>
          </div>

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-800 to-sky-700 text-white shadow-sm group-hover:scale-105 transition-transform">
            <CalendarCheck2 className="w-6 h-6" />
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-indigo-200/75 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 tabular-nums">
          <span>
            অনুপস্থিত/ছুটি:{" "}
            <strong className="text-red-700">{absentOrLeaveInMonth}</strong>
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-800 text-white px-3 py-1 font-bold group-hover:bg-indigo-900 transition">
            হাজিরা পেজে যান
            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </Link>
    </section>
  );
}