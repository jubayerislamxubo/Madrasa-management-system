export type PersonStatus = "active" | "cancelled";

export interface SalaryHistoryItem {
  id: string;
  previousAmount: number;
  newAmount: number;
  effectiveMonth: string; // YYYY-MM
  changedAt: string; // ISO date
  note?: string;
}

export interface Student {
  id: string;
  name: string;
  guardianName: string;
  phone: string;
  department: string; // নূরানী, নাজেরা, হিফজ, কিতাব
  isResidential: boolean;
  monthlyFee: number;
  joinedDate: string; // YYYY-MM-DD
  status: PersonStatus;
  cancelledDate?: string; // YYYY-MM-DD
  cancelReason?: string;
  feeHistory: SalaryHistoryItem[];
}

export interface Teacher {
  id: string;
  name: string;
  fatherName?: string; // বাবার নাম
  address?: string; // ঠিকানা
  nidNumber?: string; // এনআইডি নম্বর
  profileNote?: string; // অতিরিক্ত প্রোফাইল নোট
  designation: string; // শিক্ষিকা, হিফজ শিক্ষিকা, স্টাফ ইত্যাদি
  phone: string;
  monthlySalary: number;
  joinedDate: string; // YYYY-MM-DD
  status: PersonStatus;
  cancelledDate?: string; // YYYY-MM-DD
  cancelReason?: string;
  salaryHistory: SalaryHistoryItem[];
}

export interface StudentFeePayment {
  id: string;
  studentId: string;
  month: string; // যে মাসের বেতন বা বকেয়া পরিশোধ করা হচ্ছে (YYYY-MM)
  amountPaid: number;
  isDueSettlement?: boolean; // আগের বকেয়া পরিশোধ কি না
  paidDate: string; // YYYY-MM-DD
  dayName: string; // বার (যেমন: রবিবার)
  note?: string;
}

export interface TeacherSalaryRecord {
  id: string;
  teacherId: string;
  month: string; // YYYY-MM
  amountGiven: number; // প্রদত্ত বেতন/অর্থ
  bonusAmount: number; // বোনাস টাকা
  bonusReason?: string; // কী বাবদ বোনাস
  paidDate: string; // YYYY-MM-DD
  dayName: string; // বার
  note?: string;
}

export interface ExternalExpense {
  id: string;
  category: string; // বাজার, কলম, কিতাব, বিদ্যুৎ ইত্যাদি
  title: string; // কিসে খরচ হয়েছে
  totalAmount: number; // মোট খরচ
  paidAmount: number; // পরিশোধিত টাকা
  dueAmount: number; // বাকি টাকা
  dueReason?: string; // কিসের জন্য/কত টাকা বাকি
  expenseDate: string; // YYYY-MM-DD
  dayName: string; // বার
  settledHistory?: {
    amount: number;
    date: string;
    dayName: string;
  }[];
}

export type TeacherAttendanceStatus = "present" | "absent" | "leave" | "late";

export interface TeacherAttendanceRecord {
  id: string;
  teacherId: string;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  dayName: string; // বার (যেমন: সোমবার)
  status: TeacherAttendanceStatus;
  note?: string;
}