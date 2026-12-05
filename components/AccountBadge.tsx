"use client";

import React, { useEffect, useState } from "react";
import { useMadrasaWorkspace } from "@/components/MadrasaWorkspaceProvider";
import { CheckCircle2, Cloud, Loader2, LogOut } from "lucide-react";

interface AccountBadgeProps {
  email?: string | null;
  fullName?: string | null;
  avatarUrl?: string | null;
  onLogout?: () => void | Promise<void>;
}

function getSafeHttpUrl(url?: string | null): string | null {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export default function AccountBadge({
  email,
  fullName,
  avatarUrl,
  onLogout,
}: AccountBadgeProps) {
  const workspace = useMadrasaWorkspace();
  const [imgError, setImgError] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const resolvedEmail = (email ?? workspace.userEmail ?? "").trim();
  const resolvedName = (
    fullName ??
    workspace.userDisplayName ??
    (resolvedEmail ? resolvedEmail.split("@")[0] : "Admin")
  ).trim();
  const safeAvatar = getSafeHttpUrl(avatarUrl ?? workspace.userAvatar);
  const handleLogoutAction = onLogout ?? workspace.signOut;
  const canLogout = typeof handleLogoutAction === "function";

  useEffect(() => {
    setImgError(false);
  }, [safeAvatar]);

  const safeEmailText = resolvedEmail || "authenticated-user";
  const displayNameText = resolvedName || "Admin";
  const initial = displayNameText.charAt(0).toUpperCase() || "A";
  const showAvatar = Boolean(safeAvatar) && !imgError;

  const onLogoutClick = async () => {
    if (!canLogout || loggingOut) return;
    setLoggingOut(true);
    try {
      await handleLogoutAction();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3 py-1.5 shadow-2xs transition hover:border-emerald-300/90">
      <div className="relative shrink-0">
        {showAvatar ? (
          <img
            src={safeAvatar!}
            alt={displayNameText}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-9 w-9 rounded-full object-cover ring-2 ring-emerald-500/30"
          />
        ) : (
          <div
            aria-label={displayNameText}
            title={displayNameText}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-800 to-teal-950 text-xs font-extrabold text-white ring-2 ring-emerald-500/20"
          >
            {initial}
          </div>
        )}
        <span
          title="Google Verified"
          className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-white"
        >
          <CheckCircle2 className="h-2.5 w-2.5" />
        </span>
      </div>

      <div className="min-w-0 leading-tight">
        <div className="flex items-center gap-1.5">
          <span className="max-w-[140px] truncate text-xs font-extrabold text-slate-900">
            {displayNameText}
          </span>

          {workspace.isSyncing ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200/80">
              <Loader2 className="h-2.5 w-2.5 animate-spin" />
              সিঙ্ক
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50/90 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200/80">
              <Cloud className="h-2.5 w-2.5" />
              Cloud
            </span>
          )}
        </div>

        <p
          title={safeEmailText}
          className="max-w-[240px] truncate text-[11px] font-medium text-slate-500"
        >
          {safeEmailText}
        </p>
      </div>

      {canLogout && (
        <button
          type="button"
          onClick={onLogoutClick}
          disabled={loggingOut}
          title="অ্যাকাউন্ট থেকে লগআউট করুন"
          className="ml-0.5 inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60 cursor-pointer shrink-0"
        >
          {loggingOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogOut className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">লগআউট</span>
        </button>
      )}
    </div>
  );
}