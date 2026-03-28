export type UserRole = 'admin' | 'staff';

export interface User {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Student {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  class: string;
  rollNumber: string;
  address?: string;
  dob?: string;
  admissionDate?: string;
  status: 'active' | 'inactive';
}

export interface Fee {
  id: string;
  studentId: string;
  studentName: string;
  amount: number;
  date: string;
  month: string;
  year: number;
  status: 'paid' | 'pending';
  receiptNumber?: string;
}

export interface Attendance {
  id: string;
  studentId: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  class: string;
}

export interface Result {
  id: string;
  studentId: string;
  studentName: string;
  examType: string;
  marks: Record<string, number>;
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  grade: string;
  date: string;
}

export interface DashboardStats {
  totalStudents: number;
  totalFeesCollected: number;
  pendingFees: number;
  attendanceRate: number;
}
