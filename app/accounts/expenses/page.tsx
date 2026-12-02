"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  PlusCircle,
  Search,
  ListOrdered,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ExternalExpense } from "@/types/madrasa";
import {
  formatCurrency,
  formatMonthKey,
  getBanglaDayName,
} from "@/lib/finance";
import MadrasaWorkspaceProvider, {
  useMadrasaWorkspace,
} from "@/components/MadrasaWorkspaceProvider";

function ExternalExpensesContent() {
  const supabase = useMemo(() => createClient(), []);
  const { user, madrasaId, workspaceData, refreshWorkspace } =
    useMadrasaWorkspace();

  const { expenses } = workspaceData;

  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    formatMonthKey(new Date())
  );
  const [categoryFilter, setCategoryFilter] = useState<string>("সব");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [category, setCategory] = useState<string>("বাজার");
  const [title, setTitle] = useState<string>("");
  const [totalAmount, setTotalAmount] = useState<string>("");
  const [paidAmount, setPaidAmount] = useState<string>("");
  const [expenseDate, setExpenseDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [settlingId, setSettlingId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string>("");
  const [errorNotice, setErrorNotice] = useState<string>("");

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

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !madrasaId) return;

    const total = Math.max(0, Number(totalAmount) || 0);
    const cleanTitle = title.trim();
    if (!cleanTitle || total <= 0) return;

    const paid =
      paidAmount === ""
        ? total
        : Math.min(total, Math.max(0, Number(paidAmount) || 0));

    const cleanDate =
      expenseDate && /^\d{4}-\d{2}-\d{2}$/.test(expenseDate)
        ? expenseDate
        : new Date().toISOString().slice(0, 10);
    const monthKey = cleanDate.slice(0, 7) || selectedMonth;

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("expenses").insert({
        madrasa_id: madrasaId,
        owner_id: user.id,
        month_key: monthKey,
        category,
        title: cleanTitle,
        total_amount: total,
        paid_amount: paid,
        expense_date: cleanDate,
        note: cleanTitle,
      });

      if (error) throw error;

      await refreshWorkspace();
      setTitle("");
      setTotalAmount("");
      setPaidAmount("");
      showNotice(`"${cleanTitle}" খরচ ডাটাবেজে সংরক্ষিত হয়েছে।`);
    } catch (err) {
      showError(
        err instanceof Error ? err.message : "খরচ সংরক্ষণ করতে সমস্যা হয়েছে।"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSettleDue = async (exp: ExternalExpense) => {
    if (!user || !madrasaId || exp.dueAmount <= 0) return;

    const nextPaid = exp.totalAmount;
    setSettlingId(exp.id);
    try {
      const { error } = await supabase
        .from("expenses")
        .update({
          paid_amount: nextPaid,
        })
        .eq("id", exp.id)
        .eq("madrasa_id", madrasaId)
        .eq("owner_id", user.id);

      if (error) throw error;

      await refreshWorkspace();
      showNotice(`"${exp.title}"-এর বাকি টাকা পরিশোধ দেখানো হয়েছে।`);
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : "বাকি পরিশোধ করতে সমস্যা হয়েছে।"
      );
    } finally {
      setSettlingId(null);
    }
  };

  const monthExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses
      .filter((e) => (e.expenseDate || "").slice(0, 7) === selectedMonth)
      .filter((e) =>
        categoryFilter === "সব" ? true : e.category === categoryFilter
      )
      .filter((e) =>
        !q
          ? true
          : `${e.title} ${e.category} ${e.dueReason || ""}`
              .toLowerCase()
              .includes(q)
      )
      .sort((a, b) => {
        const cmp = (a.expenseDate || "").localeCompare(b.expenseDate || "");
        if (cmp !== 0) return cmp;
        return (a.id || "").localeCompare(b.id || "");
      });
  }, [expenses, selectedMonth, categoryFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = monthExpenses.reduce(
      (s, e) => s + (Number(e.totalAmount) || 0),
      0
    );
    const paid = monthExpenses.reduce(
      (s, e) => s + (Number(e.paidAmount) || 0),
      0
    );
    const due = monthExpenses.reduce(
      (s, e) => s + (Number(e.dueAmount) || 0),
      0
    );
    return { total, paid, due };
  }, [monthExpenses]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-[#f8fafc] to-slate-100/40 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              হিসাব ড্যাশবোর্ড
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
                  বাহ্যিক ও অন্যান্য খরচ ব্যবস্থাপনা
                </h1>
                <p className="text-xs text-slate-500">
                  বাজার, কিতাব, কলম-খাতা, বিল ও অন্যান্য খরচের হিসাব ও বাকি পরিশোধ
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <span className="text-xs font-semibold text-slate-600">
              হিসাবের মাস:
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

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-bold text-slate-600">
              নির্বাচিত মাসের মোট খরচ ({selectedMonth})
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5">
              {formatCurrency(stats.total)}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200/80 bg-white p-5">
            <div className="text-xs font-bold text-emerald-800">
              পরিশোধিত খরচ
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-950 mt-1.5">
              {formatCurrency(stats.paid)}
            </div>
          </div>

          <div className="rounded-2xl border border-red-200/90 bg-white p-5">
            <div className="text-xs font-bold text-red-700">
              অবশিষ্ট বাকি টাকা
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-red-700 mt-1.5">
              {formatCurrency(stats.due)}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-slate-800" />
            নতুন বাহ্যিক খরচ যুক্ত করুন
          </h2>

          <form
            onSubmit={handleAddExpense}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
          >
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                খাতের ধরন
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none"
              >
                <option value="বাজার">বাজার</option>
                <option value="কিতাব">কিতাব</option>
                <option value="কলম ও খাতা">কলম ও খাতা</option>
                <option value="বিদ্যুৎ/বিল">বিদ্যুৎ/বিল</option>
                <option value="অন্যান্য">অন্যান্য</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                কিসে খরচ হয়েছে *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="যেমন: চাল-ডাল, কিতাব বা খাতা"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                মোট খরচ (৳) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                placeholder="মোট টাকা"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                পরিশোধিত টাকা (৳)
              </label>
              <input
                type="number"
                min="0"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder="খালি রাখলে পূর্ণ পরিশোধ ধরা হবে"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                তারিখ ({getBanglaDayName(expenseDate) || "বার"})
              </label>
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none tabular-nums"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-bold px-4 py-2 transition cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PlusCircle className="w-4 h-4" />
                )}
                খরচ যুক্ত করুন
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 tabular-nums">
              <ListOrdered className="w-4 h-4 text-slate-800" />
              সিরিয়াল খরচের তালিকা ({monthExpenses.length}টি এন্ট্রি)
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="খরচের নাম খুঁজুন..."
                  className="pl-9 pr-3 py-1.5 text-sm rounded-xl border border-slate-200 focus:outline-none"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50"
              >
                <option value="সব">সব খাত</option>
                <option value="বাজার">বাজার</option>
                <option value="কিতাব">কিতাব</option>
                <option value="কলম ও খাতা">কলম ও খাতা</option>
                <option value="বিদ্যুৎ/বিল">বিদ্যুৎ/বিল</option>
                <option value="অন্যান্য">অন্যান্য</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                  <th className="py-2.5 px-3">সিরিয়াল</th>
                  <th className="py-2.5 px-3">খরচের বিবরণ ও খাত</th>
                  <th className="py-2.5 px-3">তারিখ ও বার</th>
                  <th className="py-2.5 px-3 text-right">মোট খরচ</th>
                  <th className="py-2.5 px-3 text-right">পরিশোধিত</th>
                  <th className="py-2.5 px-3 text-right">বাকি ও অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthExpenses.map((exp, idx) => (
                  <tr key={exp.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-bold text-slate-500 tabular-nums">
                      #{idx + 1}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{exp.title}</div>
                      <div className="text-xs text-slate-500">{exp.category}</div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700 tabular-nums">
                      {exp.expenseDate} (
                      {exp.dayName || getBanglaDayName(exp.expenseDate) || "—"})
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900 tabular-nums">
                      {formatCurrency(exp.totalAmount)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-emerald-800 tabular-nums">
                      {formatCurrency(exp.paidAmount)}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {exp.dueAmount > 0 ? (
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="inline-flex items-center gap-1 rounded-md bg-red-50 border border-red-200 px-2 py-0.5 text-xs font-bold text-red-700">
                            <AlertTriangle className="w-3 h-3" />
                            বাকি: {formatCurrency(exp.dueAmount)}
                          </span>
                          <button
                            type="button"
                            disabled={settlingId === exp.id}
                            onClick={() => handleSettleDue(exp)}
                            className="rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-60 text-emerald-900 text-[11px] font-bold px-2.5 py-1 transition cursor-pointer"
                          >
                            {settlingId === exp.id
                              ? "আপডেট হচ্ছে..."
                              : "বাকি শোধ করুন"}
                          </button>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          পরিশোধিত
                        </span>
                      )}
                    </td>
                  </tr>
                ))}

                {monthExpenses.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-xs text-slate-500"
                    >
                      এই মাসে কোনো বাহ্যিক খরচের এন্ট্রি পাওয়া যায়নি।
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

export default function ExternalExpensesPage() {
  return (
    <MadrasaWorkspaceProvider>
      <ExternalExpensesContent />
    </MadrasaWorkspaceProvider>
  );
}