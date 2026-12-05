"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  Settings2,
  Plus,
  User,
  Phone,
  Calendar,
  Wallet,
  Layers,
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

interface SubCategoryItem {
  id: string;
  name: string;
}

interface DepartmentCategory {
  id: string;
  name: string;
  subCategories: SubCategoryItem[];
}

const DEFAULT_DEPARTMENTS: DepartmentCategory[] = [
  {
    id: "dept-nurani",
    name: "নূরানী",
    subCategories: [
      { id: "sub-nurani-shishu", name: "শিশু" },
      { id: "sub-nurani-one", name: "ওয়ান" },
      { id: "sub-nurani-two", name: "টু" },
    ],
  },
  {
    id: "dept-najera",
    name: "নাজেরা",
    subCategories: [
      { id: "sub-najera-shishu", name: "শিশু" },
      { id: "sub-najera-one", name: "ওয়ান" },
      { id: "sub-najera-two", name: "টু" },
    ],
  },
  {
    id: "dept-hifz",
    name: "হিফজ",
    subCategories: [
      { id: "sub-hifz-shishu", name: "শিশু" },
      { id: "sub-hifz-one", name: "ওয়ান" },
      { id: "sub-hifz-two", name: "টু" },
    ],
  },
  {
    id: "dept-kitab",
    name: "কিতাব",
    subCategories: [
      { id: "sub-kitab-shishu", name: "শিশু" },
      { id: "sub-kitab-one", name: "ওয়ান" },
      { id: "sub-kitab-two", name: "টু" },
    ],
  },
];

function cloneDefaultDepartments(): DepartmentCategory[] {
  return DEFAULT_DEPARTMENTS.map((dept) => ({
    ...dept,
    subCategories: dept.subCategories.map((sub) => ({ ...sub })),
  }));
}

function StudentsPortalContent() {
  const supabase = useMemo(() => createClient(), []);
  const { user, madrasaId, terminology, workspaceData, refreshWorkspace } =
    useMadrasaWorkspace();

  const { students, feePayments } = workspaceData;

  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    formatMonthKey(new Date())
  );
  const [actionNotice, setActionNotice] = useState<string>("");
  const [errorNotice, setErrorNotice] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Dynamic Categories state
  const [departments, setDepartments] = useState<DepartmentCategory[]>(() =>
    cloneDefaultDepartments()
  );
  const [isCategoryModalOpen, setIsCategoryModalOpen] =
    useState<boolean>(false);
  const [draftDepartments, setDraftDepartments] = useState<
    DepartmentCategory[]
  >([]);
  const [newSubCategoryName, setNewSubCategoryName] = useState<
    Record<string, string>
  >({});
  const [newDeptName, setNewDeptName] = useState<string>("");

  // Filters & pagination
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "cancelled"
  >("all");
  const [deptFilter, setDeptFilter] = useState<string>("সব");
  const [subCategoryFilter, setSubCategoryFilter] = useState<string>("সব");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_PAGE_SIZE);

  // Add student states
  const [name, setName] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [phone, setPhone] = useState("");
  const [departmentId, setDepartmentId] = useState<string>("dept-nurani");
  const [subCategoryId, setSubCategoryId] = useState<string>(
    "sub-nurani-shishu"
  );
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

  // Student Details Modal state
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null
  );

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

  // Load saved category taxonomy from localStorage per madrasaId if available
  useEffect(() => {
    if (!madrasaId || typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(
        `madrasa_categories_${madrasaId}`
      );
      if (saved) {
        const parsed = JSON.parse(saved) as DepartmentCategory[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setDepartments(parsed);
          const firstDept = parsed[0];
          setDepartmentId(firstDept.id);
          setSubCategoryId(firstDept.subCategories[0]?.id || "");
        }
      }
    } catch {
      // Ignore storage parse error and keep defaults
    }
  }, [madrasaId]);

  const persistCategories = (nextDepts: DepartmentCategory[]) => {
    setDepartments(nextDepts);
    if (madrasaId && typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          `madrasa_categories_${madrasaId}`,
          JSON.stringify(nextDepts)
        );
      } catch {
        // Ignore storage quota error
      }
    }
  };

  // Resolve department & sub-category cleanly for any student (including legacy records)
  const resolveStudentCategory = useMemo(() => {
    return (stu: Student) => {
      const rawExtra =
        (stu as unknown as { extra_data?: Record<string, unknown> })
          .extra_data || {};
      const storedDeptId =
        typeof rawExtra.departmentId === "string" ? rawExtra.departmentId : "";
      const storedSubId =
        typeof rawExtra.subCategoryId === "string" ? rawExtra.subCategoryId : "";
      const storedSubName =
        typeof rawExtra.subCategoryName === "string"
          ? rawExtra.subCategoryName
          : typeof rawExtra.subCategory === "string"
          ? rawExtra.subCategory
          : "";

      const matchedDept =
        departments.find((d) => d.id === storedDeptId) ||
        departments.find((d) => d.name === stu.department) ||
        departments[0];

      const matchedSub =
        matchedDept?.subCategories.find((s) => s.id === storedSubId) ||
        matchedDept?.subCategories.find((s) => s.name === storedSubName) ||
        matchedDept?.subCategories[0];

      return {
        deptId: matchedDept?.id || "dept-nurani",
        deptName: matchedDept?.name || stu.department || "নূরানী",
        subCategoryId: matchedSub?.id || "",
        subCategoryName: matchedSub?.name || storedSubName || "শিশু",
      };
    };
  }, [departments]);

  const selectedAddDepartment = useMemo(
    () => departments.find((d) => d.id === departmentId) || departments[0],
    [departments, departmentId]
  );

  // Keep subCategoryId valid when department changes
  const handleDepartmentChangeInForm = (nextDeptId: string) => {
    setDepartmentId(nextDeptId);
    const targetDept = departments.find((d) => d.id === nextDeptId);
    setSubCategoryId(targetDept?.subCategories[0]?.id || "");
  };

  const buildStudentExtraData = (
    stu: Student,
    overrideCat?: {
      deptId: string;
      deptName: string;
      subCategoryId: string;
      subCategoryName: string;
    }
  ) => {
    const cat = overrideCat || resolveStudentCategory(stu);
    return {
      name: stu.name,
      guardianName: stu.guardianName,
      phone: stu.phone,
      department: cat.deptName,
      departmentId: cat.deptId,
      subCategory: cat.subCategoryName,
      subCategoryName: cat.subCategoryName,
      subCategoryId: cat.subCategoryId,
      isResidential: stu.isResidential,
      monthlyFee: stu.monthlyFee,
      joinedDate: stu.joinedDate,
      status: stu.status,
      cancelledDate: stu.cancelledDate,
      cancelReason: stu.cancelReason,
      feeHistory: stu.feeHistory || [],
    };
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !madrasaId) return;
    const cleanName = name.trim();
    if (!cleanName) return;

    const activeDept = selectedAddDepartment || departments[0];
    const activeSub =
      activeDept?.subCategories.find((s) => s.id === subCategoryId) ||
      activeDept?.subCategories[0];

    const deptLabel = activeDept?.name || "নূরানী";
    const subLabel = activeSub?.name || "শিশু";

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
          department: deptLabel,
          departmentId: activeDept?.id || "dept-nurani",
          subCategory: subLabel,
          subCategoryName: subLabel,
          subCategoryId: activeSub?.id || "",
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
        `নতুন ${terminology.studentSingular} "${cleanName}" (${deptLabel} · ${subLabel}, ${formatCurrency(
          feeNum
        )}) ডাটাবেজে যুক্ত হয়েছে।`
      );
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : `${terminology.studentSingular} যুক্ত করতে সমস্যা হয়েছে।`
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
      showNotice(
        `${terminology.studentGenitive} ভর্তি বাতিল করা হয়েছে এবং হিসাব আপডেট হয়েছে।`
      );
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
      showNotice(`${terminology.studentSingular} পুনরায় সক্রিয় করা হয়েছে।`);
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : `${terminology.studentSingular} পুনরায় সক্রিয় করতে সমস্যা হয়েছে।`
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
      showNotice(
        `${terminology.studentGenitive} মাসিক বেতন ডাটাবেজে আপডেট হয়েছে।`
      );
    } catch (err) {
      showError(
        err instanceof Error ? err.message : "বেতন আপডেট করতে সমস্যা হয়েছে।"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Category & Sub-category Manager handlers
  const openCategoryModal = () => {
    setDraftDepartments(
      departments.map((d) => ({
        ...d,
        subCategories: d.subCategories.map((s) => ({ ...s })),
      }))
    );
    setNewDeptName("");
    setNewSubCategoryName({});
    setIsCategoryModalOpen(true);
  };

  const handleDraftDeptNameChange = (deptId: string, nextName: string) => {
    setDraftDepartments((prev) =>
      prev.map((d) => (d.id === deptId ? { ...d, name: nextName } : d))
    );
  };

  const handleDraftSubNameChange = (
    deptId: string,
    subId: string,
    nextName: string
  ) => {
    setDraftDepartments((prev) =>
      prev.map((d) =>
        d.id === deptId
          ? {
              ...d,
              subCategories: d.subCategories.map((s) =>
                s.id === subId ? { ...s, name: nextName } : s
              ),
            }
          : d
      )
    );
  };

  const handleAddDraftSubCategory = (deptId: string) => {
    const raw = (newSubCategoryName[deptId] || "").trim();
    if (!raw) return;
    setDraftDepartments((prev) =>
      prev.map((d) =>
        d.id === deptId
          ? {
              ...d,
              subCategories: [
                ...d.subCategories,
                {
                  id: `sub-${deptId}-${Date.now()}`,
                  name: raw,
                },
              ],
            }
          : d
      )
    );
    setNewSubCategoryName((prev) => ({ ...prev, [deptId]: "" }));
  };

  const handleAddDraftDepartment = () => {
    const raw = newDeptName.trim();
    if (!raw) return;
    const newId = `dept-${Date.now()}`;
    setDraftDepartments((prev) => [
      ...prev,
      {
        id: newId,
        name: raw,
        subCategories: [
          { id: `sub-${newId}-shishu`, name: "শিশু" },
          { id: `sub-${newId}-one`, name: "ওয়ান" },
          { id: `sub-${newId}-two`, name: "টু" },
        ],
      },
    ]);
    setNewDeptName("");
  };

  const handleSaveCategories = async () => {
    const cleaned = draftDepartments
      .map((d) => ({
        ...d,
        name: d.name.trim() || "বিভাগ",
        subCategories: d.subCategories
          .map((s) => ({ ...s, name: s.name.trim() }))
          .filter((s) => s.name.length > 0),
      }))
      .map((d) => ({
        ...d,
        subCategories:
          d.subCategories.length > 0
            ? d.subCategories
            : [{ id: `sub-${d.id}-default`, name: "শিশু" }],
      }));

    if (cleaned.length === 0) return;

    setIsSubmitting(true);
    try {
      persistCategories(cleaned);

      // Keep active form & filters valid
      const currentDept =
        cleaned.find((d) => d.id === departmentId) || cleaned[0];
      setDepartmentId(currentDept.id);
      if (!currentDept.subCategories.some((s) => s.id === subCategoryId)) {
        setSubCategoryId(currentDept.subCategories[0]?.id || "");
      }

      if (deptFilter !== "সব") {
        const matchedStillExists = cleaned.some((d) => d.name === deptFilter);
        if (!matchedStillExists) {
          setDeptFilter("সব");
          setSubCategoryFilter("সব");
        }
      }

      // Sync updated department & subCategory names into student records safely
      if (user && madrasaId && students.length > 0) {
        for (const stu of students) {
          const rawExtra =
            (stu as unknown as { extra_data?: Record<string, unknown> })
              .extra_data || {};
          const storedDeptId =
            typeof rawExtra.departmentId === "string"
              ? rawExtra.departmentId
              : "";
          const storedSubId =
            typeof rawExtra.subCategoryId === "string"
              ? rawExtra.subCategoryId
              : "";

          const matchedDept =
            cleaned.find((d) => d.id === storedDeptId) ||
            cleaned.find((d) => d.name === stu.department);

          if (matchedDept) {
            const matchedSub =
              matchedDept.subCategories.find((s) => s.id === storedSubId) ||
              matchedDept.subCategories.find(
                (s) =>
                  s.name ===
                  (typeof rawExtra.subCategoryName === "string"
                    ? rawExtra.subCategoryName
                    : "")
              ) ||
              matchedDept.subCategories[0];

            const nextExtra = buildStudentExtraData(stu, {
              deptId: matchedDept.id,
              deptName: matchedDept.name,
              subCategoryId: matchedSub?.id || "",
              subCategoryName: matchedSub?.name || "শিশু",
            });

            await supabase
              .from("students")
              .update({ extra_data: nextExtra })
              .eq("id", stu.id)
              .eq("madrasa_id", madrasaId)
              .eq("owner_id", user.id);
          }
        }
        await refreshWorkspace();
      }

      setIsCategoryModalOpen(false);
      showNotice("বিভাগ ও সাব-ক্যাটাগরির তথ্য সফলভাবে সংরক্ষিত হয়েছে।");
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : "বিভাগ/সাব-ক্যাটাগরি সংরক্ষণে সমস্যা হয়েছে।"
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

  const activeFilterDepartment = useMemo(
    () =>
      deptFilter === "সব"
        ? null
        : departments.find((d) => d.name === deptFilter) || null,
    [departments, deptFilter]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((s) =>
        statusFilter === "all" ? true : s.status === statusFilter
      )
      .filter((s) => {
        const cat = resolveStudentCategory(s);
        if (deptFilter !== "সব" && cat.deptName !== deptFilter) {
          return false;
        }
        if (
          deptFilter !== "সব" &&
          subCategoryFilter !== "সব" &&
          cat.subCategoryName !== subCategoryFilter
        ) {
          return false;
        }
        return true;
      })
      .filter((s) => {
        if (!q) return true;
        const cat = resolveStudentCategory(s);
        return `${s.name} ${s.guardianName} ${cat.deptName} ${cat.subCategoryName} ${s.phone}`
          .toLowerCase()
          .includes(q);
      });
  }, [
    students,
    statusFilter,
    deptFilter,
    subCategoryFilter,
    searchQuery,
    resolveStudentCategory,
  ]);

  const visibleStudents = useMemo(
    () => filteredStudents.slice(0, visibleCount),
    [filteredStudents, visibleCount]
  );
  const hasMore = filteredStudents.length > visibleCount;

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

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
                  {terminology.studentSingular} ব্যবস্থাপনা পোর্টাল
                </h1>
                <p className="text-xs text-slate-500">
                  ভর্তি, বাতিল, বেতন এডিট ও বকেয়া অবস্থা
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openCategoryModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-800/20 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-3 py-1.5 text-xs font-bold transition cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              বিভাগ ও সাব-ক্যাটাগরি এডিট
            </button>

            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <span className="text-xs font-semibold text-slate-600">
                মাস:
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

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-emerald-800">
              মোট সক্রিয় {terminology.studentSingular}
            </div>
            <div className="text-3xl font-extrabold text-emerald-950 mt-1 tabular-nums">
              {activeStudents.length} জন
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-slate-600">
              বাতিলকৃত {terminology.studentSingular}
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

        {/* Add Student Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-emerald-800" />
              নতুন {terminology.studentSingular} ভর্তি করুন
            </h2>
            <span className="text-xs text-slate-500">
              নির্বাচিত বিভাগ ও সাব-ক্যাটাগরির অধীনে {terminology.studentSingular}{" "}
              যুক্ত হবে
            </span>
          </div>

          <form
            onSubmit={handleAddStudent}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
          >
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`${terminology.studentGenitive} পূর্ণ নাম *`}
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
              value={selectedAddDepartment?.id || ""}
              onChange={(e) => handleDepartmentChangeInForm(e.target.value)}
              className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-emerald-700 focus:outline-none"
            >
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  বিভাগ: {dept.name}
                </option>
              ))}
            </select>

            <select
              value={subCategoryId}
              onChange={(e) => setSubCategoryId(e.target.value)}
              className="px-3.5 py-2 text-sm rounded-xl border border-emerald-200 bg-emerald-50/40 focus:bg-white focus:border-emerald-700 focus:outline-none font-medium text-slate-800"
            >
              {(selectedAddDepartment?.subCategories || []).map((sub) => (
                <option key={sub.id} value={sub.id}>
                  সাব-ক্যাটাগরি: {sub.name}
                </option>
              ))}
            </select>

            <select
              value={isResidential ? "res" : "non-res"}
              onChange={(e) => setIsResidential(e.target.value === "res")}
              className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-emerald-700 focus:outline-none"
            >
              <option value="res">আবাসিক {terminology.studentSingular}</option>
              <option value="non-res">
                অনাবাসিক {terminology.studentSingular}
              </option>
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

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 transition cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                {terminology.studentSingular} যুক্ত করুন
              </button>
            </div>
          </form>
        </section>

        {/* Student List Section */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <ListFilter className="w-4 h-4 text-slate-600" />
              <h2 className="text-base font-bold text-slate-900 tabular-nums">
                {terminology.studentSingular} তালিকা ({visibleStudents.length} /{" "}
                {filteredStudents.length} জন দেখাচ্ছে)
              </h2>
              {deptFilter !== "সব" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                  {deptFilter}
                  {subCategoryFilter !== "সব" ? ` · ${subCategoryFilter}` : ""}
                </span>
              )}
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
                  setSubCategoryFilter("সব");
                  setVisibleCount(INITIAL_PAGE_SIZE);
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50"
              >
                <option value="সব">সব বিভাগ</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.name}>
                    {dept.name}
                  </option>
                ))}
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

          {/* Sub-category quick pills when a specific department is selected */}
          {activeFilterDepartment && (
            <div className="flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mr-1">
                <Layers className="w-3.5 h-3.5 text-emerald-800" />
                {activeFilterDepartment.name} সাব-ক্যাটাগরি:
              </span>
              <button
                type="button"
                onClick={() => {
                  setSubCategoryFilter("সব");
                  setVisibleCount(INITIAL_PAGE_SIZE);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  subCategoryFilter === "সব"
                    ? "bg-emerald-800 text-white"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                সব শ্রেণি
              </button>
              {activeFilterDepartment.subCategories.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setSubCategoryFilter(sub.name);
                    setVisibleCount(INITIAL_PAGE_SIZE);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    subCategoryFilter === sub.name
                      ? "bg-emerald-800 text-white"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                  <th className="py-3 px-3">
                    {terminology.studentSingular}, বিভাগ ও শ্রেণি
                  </th>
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
                  const cat = resolveStudentCategory(student);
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
                        <button
                          type="button"
                          onClick={() => setSelectedStudentId(student.id)}
                          className="font-bold text-slate-900 hover:text-emerald-800 underline-offset-2 hover:underline text-left cursor-pointer"
                          title="বিস্তারিত তথ্য দেখতে ক্লিক করুন"
                        >
                          {student.name}
                        </button>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {cat.deptName} ·{" "}
                          <span className="font-semibold text-emerald-800">
                            {cat.subCategoryName}
                          </span>{" "}
                          · অভিভাবক: {student.guardianName}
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
                              className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs cursor-pointer"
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
                      কোনো {terminology.studentGenitive} তথ্য পাওয়া যায়নি।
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

      {/* Category & Sub-Category Edit Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-emerald-800" />
                  বিভাগ ও সাব-ক্যাটাগরি ব্যবস্থাপনা
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  প্রতিটি বিভাগের সাব-ক্যাটাগরি (শিশু, ওয়ান, টু ইত্যাদি) বা
                  বিভাগের নাম এডিট কিংবা নতুন যুক্ত করুন
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {draftDepartments.map((dept) => (
                <div
                  key={dept.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700">
                      বিভাগের নাম:
                    </label>
                    <input
                      type="text"
                      value={dept.name}
                      onChange={(e) =>
                        handleDraftDeptNameChange(dept.id, e.target.value)
                      }
                      className="flex-1 min-w-[180px] max-w-xs px-3 py-1.5 text-sm font-bold rounded-lg border border-slate-300 bg-white focus:border-emerald-700 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-600">
                      সাব-ক্যাটাগরিসমূহ:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {dept.subCategories.map((sub) => (
                        <input
                          key={sub.id}
                          type="text"
                          value={sub.name}
                          onChange={(e) =>
                            handleDraftSubNameChange(
                              dept.id,
                              sub.id,
                              e.target.value
                            )
                          }
                          placeholder="সাব-ক্যাটাগরির নাম"
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white focus:border-emerald-700 focus:outline-none"
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={newSubCategoryName[dept.id] || ""}
                        onChange={(e) =>
                          setNewSubCategoryName((prev) => ({
                            ...prev,
                            [dept.id]: e.target.value,
                          }))
                        }
                        placeholder={`নতুন সাব-ক্যাটাগরি (${dept.name})`}
                        className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:border-emerald-700 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddDraftSubCategory(dept.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        সাব-ক্যাটাগরি যোগ
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {/* Add new department */}
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-slate-300 p-3.5">
                <input
                  type="text"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="নতুন বিভাগের নাম (যেমন: হিফজুল কুরআন)"
                  className="flex-1 min-w-[200px] px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-700 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddDraftDepartment}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-700/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  নতুন বিভাগ যুক্ত করুন
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSaveCategories}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                পরিবর্তন সংরক্ষণ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Profile Details Modal */}
      {selectedStudent && (
        <StudentDetailsModal
          student={selectedStudent}
          selectedMonth={selectedMonth}
          category={resolveStudentCategory(selectedStudent)}
          studentSingular={terminology.studentSingular}
          feePayments={feePayments}
          onClose={() => setSelectedStudentId(null)}
        />
      )}
    </div>
  );
}

function StudentDetailsModal({
  student,
  selectedMonth,
  category,
  studentSingular,
  feePayments,
  onClose,
}: {
  student: Student;
  selectedMonth: string;
  category: {
    deptId: string;
    deptName: string;
    subCategoryId: string;
    subCategoryName: string;
  };
  studentSingular: string;
  feePayments: ReturnType<typeof useMadrasaWorkspace>["workspaceData"]["feePayments"];
  onClose: () => void;
}) {
  const isCancelled = student.status === "cancelled";
  const monthFee = getStudentFeeForMonth(student, selectedMonth);
  const prevDueDetails = getStudentPreviousDues(
    student,
    selectedMonth,
    feePayments
  );
  const paidThisMonth = feePayments
    .filter((p) => p.studentId === student.id && p.month === selectedMonth)
    .reduce((s, p) => s + (Number(p.amountPaid) || 0), 0);
  const currentDue = Math.max(0, monthFee - paidThisMonth);
  const totalDue = prevDueDetails.totalPreviousDue + currentDue;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-900 text-white font-extrabold text-base">
              {student.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                {student.name}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {category.deptName} ·{" "}
                <span className="font-bold text-emerald-800">
                  {category.subCategoryName}
                </span>{" "}
                · {student.isResidential ? "আবাসিক" : "অনাবাসিক"}{" "}
                {studentSingular}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 flex items-center gap-2.5">
            <User className="w-4 h-4 text-emerald-800 shrink-0" />
            <div>
              <div className="text-[11px] text-slate-500">অভিভাবকের নাম</div>
              <div className="font-bold text-slate-900">
                {student.guardianName || "উল্লেখ নেই"}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 flex items-center gap-2.5">
            <Phone className="w-4 h-4 text-emerald-800 shrink-0" />
            <div>
              <div className="text-[11px] text-slate-500">মোবাইল নম্বর</div>
              <div className="font-bold text-slate-900 tabular-nums">
                {student.phone || "উল্লেখ নেই"}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-emerald-800 shrink-0" />
            <div>
              <div className="text-[11px] text-slate-500">ভর্তির তারিখ</div>
              <div className="font-bold text-slate-900 tabular-nums">
                {student.joinedDate || "উল্লেখ নেই"}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 flex items-center gap-2.5">
            <Wallet className="w-4 h-4 text-emerald-800 shrink-0" />
            <div>
              <div className="text-[11px] text-slate-500">
                মাসিক বেতন ({selectedMonth})
              </div>
              <div className="font-bold text-slate-900 tabular-nums">
                {formatCurrency(monthFee || student.monthlyFee)}
              </div>
            </div>
          </div>
        </div>

        {/* Fee & Due Summary */}
        <div className="rounded-xl border border-slate-200 p-4 space-y-2">
          <div className="text-xs font-bold text-slate-700">
            হিসাব ও বকেয়া সারসংক্ষেপ ({selectedMonth})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs pt-1 tabular-nums">
            <div className="rounded-lg bg-slate-50 p-2.5">
              <span className="text-slate-500 block">চলতি মাসে পরিশোধিত</span>
              <span className="font-bold text-emerald-800 text-sm">
                {formatCurrency(paidThisMonth)}
              </span>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <span className="text-slate-500 block">পূর্বের বকেয়া</span>
              <span className="font-bold text-slate-800 text-sm">
                {formatCurrency(prevDueDetails.totalPreviousDue)}
              </span>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <span className="text-slate-500 block">সর্বমোট বকেয়া</span>
              <span
                className={`font-extrabold text-sm ${
                  totalDue > 0 ? "text-red-700" : "text-emerald-700"
                }`}
              >
                {formatCurrency(totalDue)}
              </span>
            </div>
          </div>
        </div>

        {/* Cancellation Details if cancelled */}
        {isCancelled && (
          <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5 text-xs space-y-1">
            <div className="font-bold text-red-800">ভর্তি বাতিলকৃত তথ্য</div>
            <div className="text-red-700">
              তারিখ:{" "}
              <span className="font-semibold tabular-nums">
                {student.cancelledDate || "উল্লেখ নেই"}
              </span>{" "}
              · কারণ:{" "}
              <span className="font-semibold">
                {student.cancelReason || "বাতিল করা হয়েছে"}
              </span>
            </div>
          </div>
        )}

        {/* Fee History */}
        {student.feeHistory && student.feeHistory.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700">
              বেতন পরিবর্তনের ইতিহাস
            </div>
            <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 px-3">
              {student.feeHistory.map((item) => (
                <div
                  key={item.id}
                  className="py-2 flex items-center justify-between text-xs gap-2"
                >
                  <div>
                    <span className="font-semibold text-slate-800">
                      {item.note || "বেতন আপডেট"}
                    </span>
                    <span className="text-slate-500 ml-2 tabular-nums">
                      ({item.effectiveMonth})
                    </span>
                  </div>
                  <div className="font-bold text-emerald-900 tabular-nums">
                    {formatCurrency(item.newAmount)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-bold cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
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