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
  Student,
  StudentFeePayment,
  Teacher,
  TeacherAttendanceRecord,
  TeacherSalaryRecord,
} from "@/types/madrasa";
import { Building2, Loader2, LogOut, ShieldCheck } from "lucide-react";

const STORAGE_KEY = "madrasa_management_system_v1";

export interface MadrasaWorkspaceData {
  students: Student[];
  teachers: Teacher[];
  feePayments: StudentFeePayment[];
  teacherRecords: TeacherSalaryRecord[];
  teacherAttendance: TeacherAttendanceRecord[];
  expenses: ExternalExpense[];
}

const EMPTY_WORKSPACE_DATA: MadrasaWorkspaceData = {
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
  data: Partial<MadrasaWorkspaceData> | null;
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
  workspaceData: MadrasaWorkspaceData;
  isSyncing: boolean;
  signOut: () => Promise<void>;
  updateMadrasaInfo: (info: {
    name: string;
    address: string;
    helpline: string;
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

function normalizeWorkspaceData(
  raw: Partial<MadrasaWorkspaceData> | null | undefined
): MadrasaWorkspaceData {
  return {
    students: Array.isArray(raw?.students) ? raw.students : [],
    teachers: Array.isArray(raw?.teachers) ? raw.teachers : [],
    feePayments: Array.isArray(raw?.feePayments) ? raw.feePayments : [],
    teacherRecords: Array.isArray(raw?.teacherRecords)
      ? raw.teacherRecords
      : [],
    teacherAttendance: Array.isArray(raw?.teacherAttendance)
      ? raw.teacherAttendance
      : [],
    expenses: Array.isArray(raw?.expenses) ? raw.expenses : [],
  };
}

function readLocalWorkspace(): MadrasaWorkspaceData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_WORKSPACE_DATA;
    return normalizeWorkspaceData(JSON.parse(raw));
  } catch {
    return EMPTY_WORKSPACE_DATA;
  }
}

function writeLocalWorkspace(data: MadrasaWorkspaceData, emitEvent = true) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    if (emitEvent && typeof window !== "undefined") {
      window.dispatchEvent(new Event("madrasa-data-updated"));
    }
  } catch {
    // স্টোরেজ কোটা পূর্ণ হলে নিরাপদে উপেক্ষা করা হবে
  }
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
  const [needsSetup, setNeedsSetup] = useState(false);
  const [setupName, setSetupName] = useState("");
  const [setupAddress, setSetupAddress] = useState("");
  const [setupHelpline, setSetupHelpline] = useState("+880 1872-454846");
  const [setupSaving, setSetupSaving] = useState(false);
  const [setupError, setSetupError] = useState("");

  const [workspaceData, setWorkspaceData] =
    useState<MadrasaWorkspaceData>(EMPTY_WORKSPACE_DATA);

  const loadOrCreateMadrasa = useCallback(
    async (authUser: User) => {
      setLoadingWorkspace(true);
      setSetupError("");

      // আগের সেশনের ডেটা লিক হওয়া ঠেকাতে আগে লোকাল স্টেট পরিষ্কার করা হয়
      writeLocalWorkspace(EMPTY_WORKSPACE_DATA, false);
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
          const normalized = normalizeWorkspaceData(row.data);
          setMadrasaRow(row);
          setWorkspaceData(normalized);
          writeLocalWorkspace(normalized, true);
          setNeedsSetup(false);
        } else {
          // নতুন Gmail ব্যবহারকারী: মাদ্রাসার নাম সেটআপ (Onboarding) দেখাবে
          setMadrasaRow(null);
          const suggestedName =
            (authUser.user_metadata?.full_name as string | undefined) || "";
          setSetupName(suggestedName ? `${suggestedName} — মাদ্রাসা` : "");
          setSetupAddress("");
          setSetupHelpline("+880 1872-454846");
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
    [supabase]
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
          writeLocalWorkspace(EMPTY_WORKSPACE_DATA, false);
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
        writeLocalWorkspace(EMPTY_WORKSPACE_DATA, false);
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

  // সাব-পেজগুলো localStorage আপডেট করলে Supabase-এ সিঙ্ক করা
  useEffect(() => {
    if (!user || !madrasaRow || needsSetup) return;

    let timer: ReturnType<typeof setTimeout> | null = null;

    const pushToCloud = async () => {
      const latest = readLocalWorkspace();
      setWorkspaceData(latest);
      setIsSyncing(true);
      try {
        const { error } = await supabase
          .from("madrasas")
          .update({ data: latest })
          .eq("id", madrasaRow.id)
          .eq("owner_id", user.id);

        if (!error) {
          setMadrasaRow((prev) => (prev ? { ...prev, data: latest } : prev));
        }
      } finally {
        setIsSyncing(false);
      }
    };

    const handleLocalUpdate = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(pushToCloud, 250);
    };

    window.addEventListener("madrasa-data-updated", handleLocalUpdate);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("madrasa-data-updated", handleLocalUpdate);
    };
  }, [user, madrasaRow, needsSetup, supabase]);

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
          helpline: setupHelpline.trim() || "+880 1872-454846",
          data: EMPTY_WORKSPACE_DATA,
        })
        .select("*")
        .single();

      if (error) throw error;

      const row = inserted as MadrasaRow;
      setMadrasaRow(row);
      setWorkspaceData(EMPTY_WORKSPACE_DATA);
      writeLocalWorkspace(EMPTY_WORKSPACE_DATA, true);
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
    async (info: { name: string; address: string; helpline: string }) => {
      if (!user || !madrasaRow) return;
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
    [user, madrasaRow, supabase]
  );

  const signOut = useCallback(async () => {
    writeLocalWorkspace(EMPTY_WORKSPACE_DATA, false);
    setMadrasaRow(null);
    setWorkspaceData(EMPTY_WORKSPACE_DATA);
    setNeedsSetup(false);
    await supabase.auth.signOut();
  }, [supabase]);

  const userEmail = user?.email || "";
  const userDisplayName = useMemo(() => getDisplayName(user), [user]);
  const userAvatar = useMemo(() => getSafeAvatarUrl(user), [user]);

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
                placeholder="+880 1872-454846"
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
        madrasaHelpline: madrasaRow?.helpline || "+880 1872-454846",
        workspaceData,
        isSyncing,
        signOut,
        updateMadrasaInfo,
      }}
    >
      {children}
    </MadrasaWorkspaceContext.Provider>
  );
}