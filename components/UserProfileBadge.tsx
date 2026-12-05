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
    <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-emerald-200/90 bg-gradient-to-r from-white via-emerald-50/30 to-white px-3 py-1.5 shadow-sm transition-all hover:border-emerald-300 hover:shadow">
      {showAvatar ? (
        <img
          src={safeAvatar!}
          alt={displayNameText}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-9 w-9 rounded-full object-cover ring-2 ring-emerald-500/35 shrink-0"
        />
      ) : (
        <div
          aria-label={displayNameText}
          title={displayNameText}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-700 via-teal-800 to-slate-900 text-sm font-extrabold text-white ring-2 ring-emerald-500/25 shrink-0"
        >
          {initial}
        </div>
      )}

      <div className="min-w-0 leading-tight">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="max-w-[160px] truncate text-xs font-extrabold text-slate-900">
            {displayNameText}
          </span>

          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            <CheckCircle2 className="h-2.5 w-2.5" />
            Verified
          </span>

          {workspace.isSyncing ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
              <Loader2 className="h-2.5 w-2.5 animate-spin" />
              সিঙ্ক
            </span>
          ) : (
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
              <Cloud className="h-2.5 w-2.5 text-emerald-600" />
              Cloud
            </span>
          )}
        </div>

        <p
          title={safeEmailText}
          className="max-w-[230px] truncate text-[11px] font-medium text-slate-600"
        >
          {safeEmailText}
        </p>
      </div>

      {canLogout && (
        <button
          type="button"
          onClick={onLogoutClick}
          disabled={loggingOut}
          className="ml-0.5 inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/90 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 cursor-pointer"
        >
          {loggingOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogOut className="h-3.5 w-3.5" />
          )}
          লগআউট
        </button>
      )}
    </div>
  );
}