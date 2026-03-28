import React, { useState, useEffect } from "react";
import { collection, getDocs, addDoc, updateDoc, doc, query, orderBy, where } from "firebase/firestore";
import { db } from "../firebase";
import { Fee, Student, User } from "../types";
import { 
  Plus, 
  Search, 
  Filter, 
  CreditCard, 
  Download, 
  CheckCircle, 
  Clock, 
  MoreVertical,
  X,
  Loader2,
  FileText,
  TrendingUp
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { cn } from "../lib/utils";
import jsPDF from "jspdf";
import "jspdf-autotable";

interface FeesProps {
  user: User;
}

export default function Fees({ user }: FeesProps) {
  const [fees, setFees] = useState<Fee[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Fee>>({
    studentId: "",
    amount: 0,
    date: format(new Date(), "yyyy-MM-dd"),
    month: format(new Date(), "MMMM"),
    year: new Date().getFullYear(),
    status: "paid",
  });

  const isAdmin = user.role === "admin";

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const feesSnap = await getDocs(query(collection(db, "fees"), orderBy("date", "desc")));
      const studentsSnap = await getDocs(collection(db, "students"));
      
      setFees(feesSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Fee)));
      setStudents(studentsSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Student)));
    } catch (err) {
      console.error("Error fetching fees:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    try {
      const selectedStudent = students.find(s => s.id === formData.studentId);
      const receiptNumber = `REC${Date.now().toString().slice(-6)}`;
      
      await addDoc(collection(db, "fees"), { 
        ...formData, 
        studentName: selectedStudent?.name || "Unknown",
        receiptNumber 
      });
      
      setIsModalOpen(false);
      setFormData({
        studentId: "",
        amount: 0,
        date: format(new Date(), "yyyy-MM-dd"),
        month: format(new Date(), "MMMM"),
        year: new Date().getFullYear(),
        status: "paid",
      });
      fetchData();
    } catch (err) {
      console.error("Error saving fee:", err);
    }
  };

  const generateReceipt = (fee: Fee) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(59, 130, 246);
    doc.text("COLLEGE CMS", 105, 20, { align: "center" });
    
    doc.setFontSize(12);
    doc.setTextColor(100, 116, 139);
    doc.text("Fee Payment Receipt", 105, 30, { align: "center" });
    
    // Divider
    doc.setDrawColor(226, 232, 240);
    doc.line(20, 40, 190, 40);
    
    // Details
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    
    const startY = 55;
    const col1 = 30;
    const col2 = 100;
    
    doc.text(`Receipt No: ${fee.receiptNumber}`, col1, startY);
    doc.text(`Date: ${format(new Date(fee.date), "PPP")}`, col2, startY);
    
    doc.text(`Student Name: ${fee.studentName}`, col1, startY + 15);
    doc.text(`Student ID: ${fee.studentId}`, col2, startY + 15);
    
    doc.text(`Month: ${fee.month}`, col1, startY + 30);
    doc.text(`Year: ${fee.year}`, col2, startY + 30);
    
    // Amount Box
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(20, 100, 170, 40, 3, 3, "F");
    
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("TOTAL AMOUNT PAID", 105, 115, { align: "center" });
    
    doc.setFontSize(24);
    doc.setTextColor(59, 130, 246);
    doc.text(`INR ${fee.amount.toLocaleString()}`, 105, 130, { align: "center" });
    
    // Footer
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(148, 163, 184);
    doc.text("This is a computer generated receipt and does not require a signature.", 105, 160, { align: "center" });
    
    doc.save(`receipt_${fee.receiptNumber}.pdf`);
  };

  const filteredFees = fees.filter(f => 
    f.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.studentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.receiptNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalCollected = fees.filter(f => f.status === "paid").reduce((acc, curr) => acc + curr.amount, 0);
  const totalPending = fees.filter(f => f.status === "pending").reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="space-y-8">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-4 bg-blue-50 text-blue-600 rounded-xl">
            <TrendingUp size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Collected</p>
            <h3 className="text-2xl font-bold text-slate-900">₹{totalCollected.toLocaleString()}</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-4 bg-rose-50 text-rose-600 rounded-xl">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Pending</p>
            <h3 className="text-2xl font-bold text-slate-900">₹{totalPending.toLocaleString()}</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Payments Today</p>
            <h3 className="text-2xl font-bold text-slate-900">
              {fees.filter(f => f.date === format(new Date(), "yyyy-MM-dd")).length}
            </h3>
          </div>
        </div>
      </div>

      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search by student name, ID, or receipt..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all shadow-sm"
          />
        </div>
        {isAdmin && (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20"
          >
            <Plus size={18} />
            Record Payment
          </button>
        )}
      </div>

      {/* Fees Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Receipt & Date</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Period</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : filteredFees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    No fee records found.
                  </td>
                </tr>
              ) : (
                filteredFees.map((fee) => (
                  <tr key={fee.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-slate-900">{fee.receiptNumber || "N/A"}</p>
                      <p className="text-xs text-slate-500">{format(new Date(fee.date), "MMM dd, yyyy")}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-slate-800">{fee.studentName}</p>
                      <p className="text-xs text-slate-500 font-mono">{fee.studentId}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {fee.month} {fee.year}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-slate-900">₹{fee.amount.toLocaleString()}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        fee.status === "paid" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                      )}>
                        {fee.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => generateReceipt(fee)}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Download Receipt"
                      >
                        <FileText size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="text-xl font-bold text-slate-900">Record Fee Payment</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Select Student *</label>
                  <select
                    required
                    value={formData.studentId}
                    onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  >
                    <option value="">Choose a student</option>
                    {students.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Amount (INR) *</label>
                    <input
                      required
                      type="number"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Payment Date *</label>
                    <input
                      required
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Month *</label>
                    <select
                      required
                      value={formData.month}
                      onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    >
                      {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Year *</label>
                    <input
                      required
                      type="number"
                      value={formData.year}
                      onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="pt-6 flex items-center justify-end gap-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-6 py-2.5 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-2.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20"
                  >
                    Save Payment
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
