"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import LandingPage from "@/components/LandingPage";
import {
  ExternalExpense,
  PersonStatus,
  SalaryHistoryItem,
  Student,
  StudentFeePayment,
  Teacher,
  TeacherAttendanceRecord,
  TeacherAttendanceStatus,
  TeacherSalaryRecord,
} from "@/types/madrasa";
import { getBanglaDayName } from "@/lib/finance";
import { Building2, Loader2, LogOut, ShieldCheck } from "lucide-react";

const DEFAULT_HELPLINE = "01321901053";
const MADRASA_TYPE_STORAGE_PREFIX = "madrasa_type_v1_";

export type MadrasaGenderType = "female" | "male";

export interface MadrasaTerminology {
  madrasaType: MadrasaGenderType;
  studentSingular: string; // ছাত্রী | ছাত্র
  studentPlural: string; // ছাত্রীরা | ছাত্ররা
  studentGenitive: string; // ছাত্রীর | ছাত্রের
  teacherSingular: string; // শিক্ষিকা | শিক্ষক
  teacherPlural: string; // শিক্ষিকারা | শিক্ষকরা
  teacherGenitive: string; // শিক্ষিকার | শিক্ষকের
}

export function getMadrasaTerminology(
  madrasaType: MadrasaGenderType
): MadrasaTerminology {
  if (madrasaType === "male") {
    return {
      madrasaType: "male",
      studentSingular: "ছাত্র",
      studentPlural: "ছাত্ররা",
      studentGenitive: "ছাত্রের",
      teacherSingular: "শিক্ষক",
      teacherPlural: "শিক্ষকরা",
      teacherGenitive: "শিক্ষকের",
    };
  }
  return {
    madrasaType: "female",
    studentSingular: "ছাত্রী",
    studentPlural: "ছাত্রীরা",
    studentGenitive: "ছাত্রীর",
    teacherSingular: "শিক্ষিকা",
    teacherPlural: "শিক্ষিকারা",
    teacherGenitive: "শিক্ষিকার",
  };
}

export interface MadrasaWorkspaceData {
  students: Student[];
  teachers: Teacher[];
  feePayments: StudentFeePayment[];
  teacherRecords: TeacherSalaryRecord[];
  teacherAttendance: TeacherAttendanceRecord[];
  expenses: ExternalExpense[];
}

export const EMPTY_WORKSPACE_DATA: MadrasaWorkspaceData = {
  students: [],
  teachers: [],
  feePayments: [],
  teacherRecords: [],
  teacherAttendance: [],
  expenses: [],
};

interface MadrasaRow {
  id: string;
  owner_id: string;
  owner_email: string;
  name: string;
  address: string | null;
  helpline: string | null;
  extra_data?: Record<string, unknown> | null;
}

interface MadrasaContextValue {
  user: User | null;
  userEmail: string;
  userDisplayName: string;
  userAvatar: string | null;
  madrasaId: string | null;
  madrasaName: string;
  madrasaAddress: string;
  madrasaHelpline: string;
  madrasaType: MadrasaGenderType;
  terminology: MadrasaTerminology;
  workspaceData: MadrasaWorkspaceData;
  isSyncing: boolean;
  refreshWorkspace: () => Promise<void>;
  signOut: () => Promise<void>;
  updateMadrasaInfo: (info: {
    name: string;
    address: string;
    helpline: string;
    madrasaType?: MadrasaGenderType;
  }) => Promise<void>;
}

const MadrasaWorkspaceContext = createContext<MadrasaContextValue | null>(null);

export function useMadrasaWorkspace() {
  const ctx = useContext(MadrasaWorkspaceContext);
  if (!ctx) {
    throw new Error(
      "useMadrasaWorkspace অবশ্যই MadrasaWorkspaceProvider-এর ভেতরে ব্যবহার করতে হবে।"
    );
  }
  return ctx;
}

function readStoredMadrasaType(madrasaId: string | null): MadrasaGenderType {
  if (!madrasaId || typeof window === "undefined") return "female";
  try {
    const val = window.localStorage.getItem(
      `${MADRASA_TYPE_STORAGE_PREFIX}${madrasaId}`
    );
    return val === "male" ? "male" : "female";
  } catch {
    return "female";
  }
}

function writeStoredMadrasaType(
  madrasaId: string | null,
  madrasaType: MadrasaGenderType
) {
  if (!madrasaId || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${MADRASA_TYPE_STORAGE_PREFIX}${madrasaId}`,
      madrasaType
    );
  } catch {
    // Ignore storage error
  }
}

function resolveMadrasaTypeFromRow(
  row: Record<string, unknown> | null | undefined,
  fallbackId?: string | null
): MadrasaGenderType {
  if (row) {
    const extra =
      row.extra_data && typeof row.extra_data === "object"
        ? (row.extra_data as Record<string, unknown>)
        : {};
    if (extra.madrasaType === "male" || row.madrasa_type === "male") {
      return "male";
    }
    if (extra.madrasaType === "female" || row.madrasa_type === "female") {
      return "female";
    }
  }
  return readStoredMadrasaType(fallbackId ?? null);
}

function getSafeAvatarUrl(user: User | null): string | null {
  if (!user) return null;
  const meta = user.user_metadata || {};
  const candidates = [
    meta.avatar_url,
    meta.picture,
    Array.isArray(user.identities)
      ? user.identities[0]?.identity_data?.avatar_url
      : null,
    Array.isArray(user.identities)
      ? user.identities[0]?.identity_data?.picture
      : null,
  ];

  for (const raw of candidates) {
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
        return trimmed;
      }
    }
  }
  return null;
}

function getDisplayName(user: User | null): string {
  if (!user) return "অ্যাডমিন";
  const meta = user.user_metadata || {};
  const rawName =
    meta.full_name ||
    meta.name ||
    (user.email ? user.email.split("@")[0] : "") ||
    "অ্যাডমিন";
  return String(rawName).trim() || "অ্যাডমিন";
}

function mapStudentRow(row: Record<string, unknown>): Student {
  const extra =
    row.extra_data && typeof row.extra_data === "object"
      ? (row.extra_data as Record<string, unknown>)
      : {};
  const rawStatus = String(row.status || extra.status || "active");
  const status: PersonStatus = rawStatus === "cancelled" ? "cancelled" : "active";
  const joinedDate = String(
    extra.joinedDate ||
      row.admission_date ||
      new Date().toISOString().slice(0, 10)
  );
  const monthlyFee = Number(row.monthly_fee ?? extra.monthlyFee ?? 0) || 0;

  return {
    id: String(row.id),
    name: String(row.full_name || extra.name || ""),
    guardianName: String(row.guardian_name || extra.guardianName || "অভিভাবক"),
    phone: String(row.phone || extra.phone || ""),
    department: String(extra.department || "হিফজ"),
    isResidential:
      typeof extra.isResidential === "boolean"
        ? extra.isResidential
        : String(row.student_type || "residential") !== "non_residential",
    monthlyFee,
    joinedDate,
    status,
    cancelledDate:
      typeof extra.cancelledDate === "string" ? extra.cancelledDate : undefined,
    cancelReason:
      typeof extra.cancelReason === "string" ? extra.cancelReason : undefined,
    feeHistory: Array.isArray(extra.feeHistory)
      ? (extra.feeHistory as SalaryHistoryItem[])
      : [],
  };
}

function mapTeacherRow(row: Record<string, unknown>): Teacher {
  const extra =
    row.extra_data && typeof row.extra_data === "object"
      ? (row.extra_data as Record<string, unknown>)
      : {};
  const rawStatus = String(row.status || extra.status || "active");
  const status: PersonStatus = rawStatus === "cancelled" ? "cancelled" : "active";
  const joinedDate = String(
    extra.joinedDate || row.joining_date || new Date().toISOString().slice(0, 10)
  );
  const monthlySalary =
    Number(row.monthly_salary ?? extra.monthlySalary ?? 0) || 0;

  return {
    id: String(row.id),
    name: String(row.full_name || extra.name || ""),
    fatherName:
      typeof extra.fatherName === "string" ? extra.fatherName : undefined,
    address: typeof extra.address === "string" ? extra.address : undefined,
    nidNumber:
      typeof extra.nidNumber === "string" ? extra.nidNumber : undefined,
    profileNote:
      typeof extra.profileNote === "string" ? extra.profileNote : undefined,
    designation: String(row.designation || extra.designation || "শিক্ষিকা"),
    phone: String(row.phone || extra.phone || ""),
    monthlySalary,
    joinedDate,
    status,
    cancelledDate:
      typeof extra.cancelledDate === "string" ? extra.cancelledDate : undefined,
    cancelReason:
      typeof extra.cancelReason === "string" ? extra.cancelReason : undefined,
    salaryHistory: Array.isArray(extra.salaryHistory)
      ? (extra.salaryHistory as SalaryHistoryItem[])
      : [],
  };
}

function mapFeePaymentRow(row: Record<string, unknown>): StudentFeePayment {
  const paidDate = String(
    row.paid_at
      ? String(row.paid_at).slice(0, 10)
      : new Date().toISOString().slice(0, 10)
  );
  const rawNote = typeof row.note === "string" ? row.note : "";
  const isDueSettlement = rawNote.includes("[DUE_SETTLEMENT]");
  const cleanNote = rawNote.replace("[DUE_SETTLEMENT]", "").trim() || undefined;

  return {
    id: String(row.id),
    studentId: String(row.student_id),
    month: String(row.month_key || paidDate.slice(0, 7)),
    amountPaid: Number(row.paid_amount) || 0,
    isDueSettlement,
    paidDate,
    dayName: getBanglaDayName(paidDate),
    note: cleanNote,
  };
}

function mapTeacherPayrollRow(
  row: Record<string, unknown>
): TeacherSalaryRecord {
  const paidDate = String(
    row.payment_date || new Date().toISOString().slice(0, 10)
  );
  const rawNote = typeof row.note === "string" ? row.note : "";
  const bonusMatch = rawNote.match(/\[BONUS_REASON:(.*?)\]/);
  const bonusReason = bonusMatch ? bonusMatch[1].trim() || undefined : undefined;
  const cleanNote =
    rawNote.replace(/\[BONUS_REASON:.*?\]/g, "").trim() || undefined;

  return {
    id: String(row.id),
    teacherId: String(row.teacher_id),
    month: String(row.month_key || paidDate.slice(0, 7)),
    amountGiven: Number(row.paid_salary) || 0,
    bonusAmount: Number(row.bonus_amount) || 0,
    bonusReason,
    paidDate,
    dayName: getBanglaDayName(paidDate),
    note: cleanNote,
  };
}

function mapAttendanceRow(
  row: Record<string, unknown>
): TeacherAttendanceRecord {
  const dateStr = String(
    row.attendance_date || new Date().toISOString().slice(0, 10)
  );
  const rawStatus = String(row.status || "present");
  const status: TeacherAttendanceStatus =
    rawStatus === "absent" || rawStatus === "leave" || rawStatus === "late"
      ? rawStatus
      : "present";

  return {
    id: String(row.id),
    teacherId: String(row.teacher_id),
    date: dateStr,
    month: String(row.month_key || dateStr.slice(0, 7)),
    dayName: getBanglaDayName(dateStr),
    status,
    note: typeof row.note === "string" && row.note ? row.note : undefined,
  };
}

function mapExpenseRow(row: Record<string, unknown>): ExternalExpense {
  const expenseDate = String(
    row.expense_date || new Date().toISOString().slice(0, 10)
  );
  const totalAmount = Number(row.total_amount) || 0;
  const paidAmount = Number(row.paid_amount) || 0;
  const dueAmount =
    row.due_amount !== undefined && row.due_amount !== null
      ? Number(row.due_amount) || 0
      : Math.max(0, totalAmount - paidAmount);

  const rawNote = typeof row.note === "string" ? row.note : "";
  const reasonMatch = rawNote.match(/\[DUE_REASON:(.*?)\]/);
  const dueReason = reasonMatch ? reasonMatch[1].trim() || undefined : undefined;
  const cleanNote =
    rawNote.replace(/\[DUE_REASON:.*?\]/g, "").trim() || undefined;

  return {
    id: String(row.id),
    category: String(row.category || "general"),
    title: String(row.title || cleanNote || "খরচ"),
    totalAmount,
    paidAmount,
    dueAmount,
    dueReason,
    expenseDate,
    dayName: getBanglaDayName(expenseDate),
  };
}

export default function MadrasaWorkspaceProvider({
  children,
  authError = false,
}: {
  children: React.ReactNode;
  authError?: boolean;
}) {
  const supabase = useMemo(() => createClient(), []);

  const [user, setUser] = useState<User | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [madrasaRow, setMadrasaRow] = useState<MadrasaRow | null>(null);
  const [madrasaType, setMadrasaType] = useState<MadrasaGenderType>("female");
  const [needsSetup, setNeedsSetup] = useState(false);
  const [setupName, setSetupName] = useState("");
  const [setupAddress, setSetupAddress] = useState("");
  const [setupHelpline, setSetupHelpline] = useState(DEFAULT_HELPLINE);
  const [setupMadrasaType, setSetupMadrasaType] =
    useState<MadrasaGenderType>("female");
  const [setupSaving, setSetupSaving] = useState(false);
  const [setupError, setSetupError] = useState("");

  const [workspaceData, setWorkspaceData] =
    useState<MadrasaWorkspaceData>(EMPTY_WORKSPACE_DATA);

  const fetchRelationalWorkspace = useCallback(
    async (mId: string, ownerId: string) => {
      setIsSyncing(true);
      try {
        const [stuRes, tchRes, feeRes, payRes, attRes, expRes] =
          await Promise.all([
            supabase
              .from("students")
              .select("*")
              .eq("madrasa_id", mId)
              .eq("owner_id", ownerId)
              .order("created_at", { ascending: false }),
            supabase
              .from("teachers")
              .select("*")
              .eq("madrasa_id", mId)
              .eq("owner_id", ownerId)
              .order("created_at", { ascending: false }),
            supabase
              .from("fee_payments")
              .select("*")
              .eq("madrasa_id", mId)
              .eq("owner_id", ownerId)
              .order("created_at", { ascending: false }),
            supabase
              .from("teacher_payroll")
              .select("*")
              .eq("madrasa_id", mId)
              .eq("owner_id", ownerId)
              .order("created_at", { ascending: false }),
            supabase
              .from("teacher_attendance")
              .select("*")
              .eq("madrasa_id", mId)
              .eq("owner_id", ownerId)
              .order("attendance_date", { ascending: false }),
            supabase
              .from("expenses")
              .select("*")
              .eq("madrasa_id", mId)
              .eq("owner_id", ownerId)
              .order("expense_date", { ascending: false }),
          ]);

        setWorkspaceData({
          students: Array.isArray(stuRes.data)
            ? stuRes.data.map((r) =>
                mapStudentRow(r as Record<string, unknown>)
              )
            : [],
          teachers: Array.isArray(tchRes.data)
            ? tchRes.data.map((r) =>
                mapTeacherRow(r as Record<string, unknown>)
              )
            : [],
          feePayments: Array.isArray(feeRes.data)
            ? feeRes.data.map((r) =>
                mapFeePaymentRow(r as Record<string, unknown>)
              )
            : [],
          teacherRecords: Array.isArray(payRes.data)
            ? payRes.data.map((r) =>
                mapTeacherPayrollRow(r as Record<string, unknown>)
              )
            : [],
          teacherAttendance: Array.isArray(attRes.data)
            ? attRes.data.map((r) =>
                mapAttendanceRow(r as Record<string, unknown>)
              )
            : [],
          expenses: Array.isArray(expRes.data)
            ? expRes.data.map((r) =>
                mapExpenseRow(r as Record<string, unknown>)
              )
            : [],
        });
      } finally {
        setIsSyncing(false);
      }
    },
    [supabase]
  );

  const loadOrCreateMadrasa = useCallback(
    async (authUser: User) => {
      setLoadingWorkspace(true);
      setSetupError("");
      setWorkspaceData(EMPTY_WORKSPACE_DATA);

      try {
        const { data: existing, error } = await supabase
          .from("madrasas")
          .select("*")
          .eq("owner_id", authUser.id)
          .maybeSingle();

        if (error) {
          throw error;
        }

        if (existing) {
          const row = existing as MadrasaRow;
          const resolvedType = resolveMadrasaTypeFromRow(
            existing as Record<string, unknown>,
            row.id
          );
          writeStoredMadrasaType(row.id, resolvedType);
          setMadrasaRow(row);
          setMadrasaType(resolvedType);
          setNeedsSetup(false);
          await fetchRelationalWorkspace(row.id, authUser.id);
        } else {
          setMadrasaRow(null);
          const suggestedName =
            (authUser.user_metadata?.full_name as string | undefined) || "";
          setSetupName(suggestedName ? `${suggestedName} — মাদ্রাসা` : "");
          setSetupAddress("");
          setSetupHelpline(DEFAULT_HELPLINE);
          setSetupMadrasaType("female");
          setNeedsSetup(true);
        }
      } catch (err) {
        setSetupError(
          err instanceof Error
            ? err.message
            : "মাদ্রাসার ওয়ার্কস্পেস লোড করতে সমস্যা হয়েছে।"
        );
      } finally {
        setLoadingWorkspace(false);
      }
    },
    [supabase, fetchRelationalWorkspace]
  );

  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();
        if (!active) return;
        setUser(currentUser ?? null);
        if (currentUser) {
          await loadOrCreateMadrasa(currentUser);
        } else {
          setMadrasaRow(null);
          setNeedsSetup(false);
        }
      } finally {
        if (active) setLoadingSession(false);
      }
    };

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        await loadOrCreateMadrasa(nextUser);
      } else {
        setMadrasaRow(null);
        setWorkspaceData(EMPTY_WORKSPACE_DATA);
        setNeedsSetup(false);
      }
      setLoadingSession(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase, loadOrCreateMadrasa]);

  const refreshWorkspace = useCallback(async () => {
    if (!user || !madrasaRow) return;
    await fetchRelationalWorkspace(madrasaRow.id, user.id);
  }, [user, madrasaRow, fetchRelationalWorkspace]);

  useEffect(() => {
    if (!user || !madrasaRow || needsSetup) return;
    const handleUpdate = () => {
      void fetchRelationalWorkspace(madrasaRow.id, user.id);
    };
    window.addEventListener("madrasa-data-updated", handleUpdate);
    return () => {
      window.removeEventListener("madrasa-data-updated", handleUpdate);
    };
  }, [user, madrasaRow, needsSetup, fetchRelationalWorkspace]);

  const handleCompleteSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanName = setupName.trim();
    if (!cleanName) {
      setSetupError("অনুগ্রহ করে আপনার মাদ্রাসার নাম লিখুন।");
      return;
    }

    setSetupSaving(true);
    setSetupError("");

    try {
      const { data: inserted, error } = await supabase
        .from("madrasas")
        .insert({
          owner_id: user.id,
          owner_email: user.email || "",
          name: cleanName,
          address: setupAddress.trim(),
          helpline: setupHelpline.trim() || DEFAULT_HELPLINE,
        })
        .select("*")
        .single();

      if (error) throw error;

      const row = inserted as MadrasaRow;
      writeStoredMadrasaType(row.id, setupMadrasaType);
      setMadrasaRow(row);
      setMadrasaType(setupMadrasaType);
      setWorkspaceData(EMPTY_WORKSPACE_DATA);
      setNeedsSetup(false);
    } catch (err) {
      setSetupError(
        err instanceof Error
          ? err.message
          : "মাদ্রাসা প্রোফাইল তৈরি করতে সমস্যা হয়েছে।"
      );
    } finally {
      setSetupSaving(false);
    }
  };

  const updateMadrasaInfo = useCallback(
    async (info: {
      name: string;
      address: string;
      helpline: string;
      madrasaType?: MadrasaGenderType;
    }) => {
      if (!user || !madrasaRow) return;
      const nextType = info.madrasaType ?? madrasaType;
      writeStoredMadrasaType(madrasaRow.id, nextType);
      setMadrasaType(nextType);

      const { data: updated, error } = await supabase
        .from("madrasas")
        .update({
          name: info.name.trim() || madrasaRow.name,
          address: info.address.trim(),
          helpline: info.helpline.trim(),
        })
        .eq("id", madrasaRow.id)
        .eq("owner_id", user.id)
        .select("*")
        .single();

      if (!error && updated) {
        setMadrasaRow(updated as MadrasaRow);
      }
    },
    [user, madrasaRow, madrasaType, supabase]
  );

  const signOut = useCallback(async () => {
    setMadrasaRow(null);
    setWorkspaceData(EMPTY_WORKSPACE_DATA);
    setNeedsSetup(false);
    await supabase.auth.signOut();
  }, [supabase]);

  const userEmail = user?.email || "";
  const userDisplayName = useMemo(() => getDisplayName(user), [user]);
  const userAvatar = useMemo(() => getSafeAvatarUrl(user), [user]);
  const terminology = useMemo(
    () => getMadrasaTerminology(madrasaType),
    [madrasaType]
  );

  if (loadingSession || (user && loadingWorkspace)) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center gap-3 text-slate-700">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-800" />
        <p className="text-sm font-semibold">
          নিরাপদ মাদ্রাসা ওয়ার্কস্পেস লোড হচ্ছে...
        </p>
      </div>
    );
  }

  if (!user) {
    return <LandingPage authError={authError} />;
  }

  if (needsSetup) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-lg space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-900 text-white">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  প্রথমবার সেটআপ
                </span>
                <h1 className="text-xl font-extrabold text-slate-900">
                  আপনার মাদ্রাসার প্রোফাইল তৈরি করুন
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              লগআউট
            </button>
          </div>

          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 px-4 py-3 text-xs text-emerald-950 flex items-center gap-3">
            {userAvatar ? (
              <img
                src={userAvatar}
                alt={userDisplayName}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full object-cover ring-2 ring-emerald-600/30 shrink-0"
              />
            ) : (
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            )}
            <span>
              লগইন করা অ্যাকাউন্ট: <strong>{userEmail}</strong> — এই
              অ্যাকাউন্টের জন্য সম্পূর্ণ আলাদা মাদ্রাসা হিসাব তৈরি হবে।
            </span>
          </div>

          {setupError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
              {setupError}
            </div>
          )}

          <form onSubmit={handleCompleteSetup} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                মাদ্রাসার ধরন *
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSetupMadrasaType("female")}
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                    setupMadrasaType === "female"
                      ? "border-emerald-700 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-700"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="text-xs font-extrabold">মহিলা মাদ্রাসা</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    ছাত্রী ও শিক্ষিকা ব্যবহৃত হবে
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSetupMadrasaType("male")}
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                    setupMadrasaType === "male"
                      ? "border-emerald-700 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-700"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="text-xs font-extrabold">পুরুষ মাদ্রাসা</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    ছাত্র ও শিক্ষক ব্যবহৃত হবে
                  </div>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                মাদ্রাসার নাম *
              </label>
              <input
                type="text"
                required
                value={setupName}
                onChange={(e) => setSetupName(e.target.value)}
                placeholder="যেমন: দারুল উলুম মহিলা মাদ্রাসা"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                ঠিকানা (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={setupAddress}
                onChange={(e) => setSetupAddress(e.target.value)}
                placeholder="যেমন: মিরপুর, ঢাকা"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                অফিস হেল্পলাইন নম্বর
              </label>
              <input
                type="text"
                value={setupHelpline}
                onChange={(e) => setSetupHelpline(e.target.value)}
                placeholder={DEFAULT_HELPLINE}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-emerald-700"
              />
            </div>

            <button
              type="submit"
              disabled={setupSaving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-900 hover:bg-emerald-800 disabled:opacity-60 text-white py-3 text-sm font-bold transition cursor-pointer"
            >
              {setupSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              {setupSaving
                ? "মাদ্রাসা সংরক্ষণ হচ্ছে..."
                : "মাদ্রাসা চালু করুন ও ড্যাশবোর্ডে যান"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <MadrasaWorkspaceContext.Provider
      value={{
        user,
        userEmail,
        userDisplayName,
        userAvatar,
        madrasaId: madrasaRow?.id ?? null,
        madrasaName: madrasaRow?.name || "আমার মাদ্রাসা",
        madrasaAddress: madrasaRow?.address || "",
        madrasaHelpline: madrasaRow?.helpline || DEFAULT_HELPLINE,
        madrasaType,
        terminology,
        workspaceData,
        isSyncing,
        refreshWorkspace,
        signOut,
        updateMadrasaInfo,
      }}
    >
      {children}
    </MadrasaWorkspaceContext.Provider>
  );
}