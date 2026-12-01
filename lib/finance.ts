import {
  ExternalExpense,
  Student,
  StudentFeePayment,
  Teacher,
  TeacherSalaryRecord,
} from "@/types/madrasa";

const BANGLA_DAYS = [
  "রবিবার",
  "সোমবার",
  "মঙ্গলবার",
  "বুধবার",
  "বৃহস্পতিবার",
  "শুক্রবার",
  "শনিবার",
];

export function getBanglaDayName(dateString: string): string {
  if (!dateString) return "";
  const parsed = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "";
  return BANGLA_DAYS[parsed.getDay()];
}

export function formatMonthKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function formatCurrency(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return `৳${Math.round(safeAmount).toLocaleString("en-US")}`;
}

function getEffectiveMonth(monthValue?: string, dateValue?: string): string {
  if (monthValue && monthValue.length >= 7) {
    return monthValue.slice(0, 7);
  }
  if (dateValue && dateValue.length >= 7) {
    return dateValue.slice(0, 7);
  }
  return "";
}

/**
 * নির্দিষ্ট মাসের (YYYY-MM) জন্য ছাত্রীর নির্ধারিত বেতন বের করে।
 */
export function getStudentFeeForMonth(
  student: Student,
  targetMonth: string
): number {
  const joinedMonth = student.joinedDate
    ? student.joinedDate.slice(0, 7)
    : targetMonth;
  if (targetMonth < joinedMonth) return 0;

  if (student.status === "cancelled" && student.cancelledDate) {
    const cancelMonth = student.cancelledDate.slice(0, 7);
    if (targetMonth > cancelMonth) return 0;
  }

  if (!student.feeHistory || student.feeHistory.length === 0) {
    return Number(student.monthlyFee) || 0;
  }

  const applicable = student.feeHistory
    .filter((item) => item.effectiveMonth <= targetMonth)
    .sort((a, b) => a.effectiveMonth.localeCompare(b.effectiveMonth));

  if (applicable.length > 0) {
    return Number(applicable[applicable.length - 1].newAmount) || 0;
  }

  return Number(student.monthlyFee) || 0;
}

/**
 * নির্দিষ্ট মাসের (YYYY-MM) জন্য শিক্ষিকার নির্ধারিত প্রাপ্য বেতন বের করে।
 */
export function getTeacherSalaryForMonth(
  teacher: Teacher,
  targetMonth: string
): number {
  const joinedMonth = teacher.joinedDate
    ? teacher.joinedDate.slice(0, 7)
    : targetMonth;
  if (targetMonth < joinedMonth) return 0;

  if (teacher.status === "cancelled" && teacher.cancelledDate) {
    const cancelMonth = teacher.cancelledDate.slice(0, 7);
    if (targetMonth > cancelMonth) return 0;
  }

  if (!teacher.salaryHistory || teacher.salaryHistory.length === 0) {
    return Number(teacher.monthlySalary) || 0;
  }

  const applicable = teacher.salaryHistory
    .filter((item) => item.effectiveMonth <= targetMonth)
    .sort((a, b) => a.effectiveMonth.localeCompare(b.effectiveMonth));

  if (applicable.length > 0) {
    return Number(applicable[applicable.length - 1].newAmount) || 0;
  }

  return Number(teacher.monthlySalary) || 0;
}

export interface StudentMonthDue {
  month: string;
  expectedFee: number;
  paidAmount: number;
  dueAmount: number;
}

/**
 * নির্বাচিত মাসের আগের যেসব মাসে ছাত্রীর বেতন জমা হয়েছে বা নির্ধারিত ফি বকেয়া ছিল,
 * সেগুলোর সঠিক বকেয়া হিসাব করে।
 */
export function getStudentPreviousDues(
  student: Student,
  selectedMonth: string,
  payments: StudentFeePayment[]
): {
  items: StudentMonthDue[];
  totalPreviousDue: number;
} {
  const studentPayments = payments.filter((p) => p.studentId === student.id);
  const items: StudentMonthDue[] = [];
  let totalPreviousDue = 0;

  const priorPaidMonths = Array.from(
    new Set(
      studentPayments
        .map((p) => getEffectiveMonth(p.month, p.paidDate))
        .filter((m) => Boolean(m) && m < selectedMonth)
    )
  ).sort((a, b) => a.localeCompare(b));

  for (const monthKey of priorPaidMonths) {
    const expectedFee = getStudentFeeForMonth(student, monthKey);
    const paidAmount = studentPayments
      .filter((p) => getEffectiveMonth(p.month, p.paidDate) === monthKey)
      .reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);

    const dueAmount = Math.max(0, expectedFee - paidAmount);
    if (dueAmount > 0) {
      items.push({
        month: monthKey,
        expectedFee,
        paidAmount,
        dueAmount,
      });
      totalPreviousDue += dueAmount;
    }
  }

  return { items, totalPreviousDue };
}

export interface ReceivableItem {
  id: string;
  category:
    | "ছাত্রীর বকেয়া"
    | "ছাত্রের বকেয়া"
    | "শিক্ষকের বকেয়া"
    | "বাহ্যিক খরচ বাকি";
  personOrTitle: string;
  subtitle: string;
  dueAmount: number;
  monthOrDate: string;
  refId: string;
}

/**
 * নির্বাচিত মাসের ভিত্তিতে শুধুমাত্র ছাত্রীদের পাওনা ও বকেয়া তালিকা তৈরি করে।
 */
export function getReceivablesList(params: {
  selectedMonth: string;
  students: Student[];
  teachers: Teacher[];
  feePayments: StudentFeePayment[];
  teacherRecords: TeacherSalaryRecord[];
  expenses: ExternalExpense[];
}): ReceivableItem[] {
  const { selectedMonth, students, feePayments } = params;
  const list: ReceivableItem[] = [];

  for (const student of students) {
    const prev = getStudentPreviousDues(student, selectedMonth, feePayments);
    const expectedCurrent = getStudentFeeForMonth(student, selectedMonth);
    const paidCurrent = feePayments
      .filter(
        (p) =>
          p.studentId === student.id &&
          getEffectiveMonth(p.month, p.paidDate) === selectedMonth
      )
      .reduce((s, p) => s + (Number(p.amountPaid) || 0), 0);
    const currentDue = Math.max(0, expectedCurrent - paidCurrent);

    const totalDue = prev.totalPreviousDue + currentDue;
    if (totalDue > 0) {
      const dueMonths = [
        ...prev.items.map((i) => i.month),
        ...(currentDue > 0 ? [selectedMonth] : []),
      ];
      list.push({
        id: `rec-stu-${student.id}`,
        category: "ছাত্রীর বকেয়া",
        personOrTitle: student.name,
        subtitle: `${student.department} · বকেয়া মাস: ${dueMonths.join(", ")}`,
        dueAmount: totalDue,
        monthOrDate: dueMonths[0] || selectedMonth,
        refId: student.id,
      });
    }
  }

  return list.sort((a, b) => b.dueAmount - a.dueAmount);
}

/**
 * নির্বাচিত মাসের মোট আয়, মোট ব্যয় ও সঞ্চয়/লাভ-উদ্বৃত্ত হিসাব করে।
 */
export function calculateMonthlyFinancialSummary(params: {
  selectedMonth: string;
  students: Student[];
  teachers: Teacher[];
  feePayments: StudentFeePayment[];
  teacherRecords: TeacherSalaryRecord[];
  expenses: ExternalExpense[];
}) {
  const {
    selectedMonth,
    students,
    teachers,
    feePayments,
    teacherRecords,
    expenses,
  } = params;

  // ১. ছাত্রীদের বেতন আদায় ও বকেয়া (নির্বাচিত মাসে)
  const monthFeePayments = feePayments.filter(
    (p) =>
      getEffectiveMonth(p.month, p.paidDate) === selectedMonth ||
      (p.paidDate || "").slice(0, 7) === selectedMonth
  );
  const totalStudentFeeCollected = monthFeePayments.reduce(
    (sum, p) => sum + (Number(p.amountPaid) || 0),
    0
  );

  let totalStudentDueInMonth = 0;
  for (const student of students) {
    const expected = getStudentFeeForMonth(student, selectedMonth);
    const paidForThisMonth = feePayments
      .filter(
        (p) =>
          p.studentId === student.id &&
          getEffectiveMonth(p.month, p.paidDate) === selectedMonth
      )
      .reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);
    totalStudentDueInMonth += Math.max(0, expected - paidForThisMonth);
  }

  // ২. শিক্ষিকাদের বেতন, বোনাস ও বকেয়া/বেশি নেওয়া (নির্বাচিত মাসে)
  const monthTeacherRecords = teacherRecords.filter(
    (r) =>
      getEffectiveMonth(r.month, r.paidDate) === selectedMonth ||
      (r.paidDate || "").slice(0, 7) === selectedMonth
  );
  const totalTeacherSalaryPaid = monthTeacherRecords.reduce(
    (sum, r) => sum + (Number(r.amountGiven) || 0),
    0
  );
  const totalTeacherBonusPaid = monthTeacherRecords.reduce(
    (sum, r) => sum + (Number(r.bonusAmount) || 0),
    0
  );

  let totalTeacherExpected = 0;
  let totalTeacherDue = 0;
  let totalTeacherAdvanceOrExcess = 0;

  for (const teacher of teachers) {
    const tRecs = monthTeacherRecords.filter((r) => r.teacherId === teacher.id);
    const expected = getTeacherSalaryForMonth(teacher, selectedMonth);
    totalTeacherExpected += expected;

    if (tRecs.length > 0) {
      const given = tRecs.reduce(
        (sum, r) => sum + (Number(r.amountGiven) || 0),
        0
      );
      const diff = expected - given;
      if (diff > 0) {
        totalTeacherDue += diff;
      } else if (diff < 0) {
        totalTeacherAdvanceOrExcess += Math.abs(diff);
      }
    }
  }

  // ৩. বাহ্যিক ও অন্যান্য খরচ (নির্বাচিত মাসে)
  const monthExpenses = expenses.filter(
    (e) => (e.expenseDate || "").slice(0, 7) === selectedMonth
  );
  const totalExternalExpensePaid = monthExpenses.reduce(
    (sum, e) => sum + (Number(e.paidAmount) || 0),
    0
  );
  const totalExternalExpenseDue = monthExpenses.reduce(
    (sum, e) => sum + (Number(e.dueAmount) || 0),
    0
  );

  // ৪. সামগ্রিক আয়, ব্যয় ও সঞ্চয়/লাভ-উদ্বৃত্ত
  const totalIncome = totalStudentFeeCollected;
  const totalExpense =
    totalTeacherSalaryPaid + totalTeacherBonusPaid + totalExternalExpensePaid;
  const netSavingsOrSurplus = totalIncome - totalExpense;

  return {
    totalStudentFeeCollected,
    totalStudentDueInMonth,
    totalTeacherExpected,
    totalTeacherSalaryPaid,
    totalTeacherBonusPaid,
    totalTeacherDue,
    totalTeacherAdvanceOrExcess,
    totalExternalExpensePaid,
    totalExternalExpenseDue,
    totalIncome,
    totalExpense,
    netSavingsOrSurplus,
  };
}