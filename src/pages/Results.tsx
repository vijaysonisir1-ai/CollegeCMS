import React, { useState, useEffect } from "react";
import { collection, getDocs, addDoc, query, where, orderBy, doc, deleteDoc } from "firebase/firestore";
import { db } from "../firebase";
import { Result, Student, User } from "../types";
import { 
  GraduationCap, 
  Plus, 
  Search, 
  Download, 
  Trash2, 
  X, 
  Loader2,
  FileText,
  Trophy,
  TrendingUp,
  Award
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "../lib/utils";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { motion, AnimatePresence } from "framer-motion";

interface ResultsProps {
  user: User;
}

export default function Results({ user }: ResultsProps) {
  const [results, setResults] = useState<Result[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Result>>({
    studentId: "",
    examType: "Final Exam",
    marks: {},
    maxMarks: 100,
    date: format(new Date(), "yyyy-MM-dd"),
  });
  const [subjects, setSubjects] = useState<string[]>(["Mathematics", "Physics", "Chemistry", "English", "Computer Science"]);

  const isAdmin = user.role === "admin";

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const resultsSnap = await getDocs(query(collection(db, "results"), orderBy("date", "desc")));
      const studentsSnap = await getDocs(collection(db, "students"));
      
      setResults(resultsSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Result)));
      setStudents(studentsSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Student)));
    } catch (err) {
      console.error("Error fetching results:", err);
    } finally {
      setLoading(false);
    }
  };

  const calculateGrade = (percentage: number) => {
    if (percentage >= 90) return "A+";
    if (percentage >= 80) return "A";
    if (percentage >= 70) return "B";
    if (percentage >= 60) return "C";
    if (percentage >= 50) return "D";
    return "F";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    try {
      const selectedStudent = students.find(s => s.id === formData.studentId);
      const marksValues = Object.values(formData.marks || {}) as number[];
      const totalMarks = marksValues.reduce((a, b) => a + b, 0);
      const maxTotal = subjects.length * (formData.maxMarks || 100);
      const percentage = (totalMarks / maxTotal) * 100;
      const grade = calculateGrade(percentage);

      await addDoc(collection(db, "results"), {
        ...formData,
        studentName: selectedStudent?.name || "Unknown",
        totalMarks,
        maxMarks: maxTotal,
        percentage: Number(percentage.toFixed(2)),
        grade,
      });

      setIsModalOpen(false);
      setFormData({
        studentId: "",
        examType: "Final Exam",
        marks: {},
        maxMarks: 100,
        date: format(new Date(), "yyyy-MM-dd"),
      });
      fetchData();
    } catch (err) {
      console.error("Error saving result:", err);
    }
  };

  const generateReportCard = (result: Result) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(59, 130, 246);
    doc.text("COLLEGE CMS", 105, 20, { align: "center" });
    
    doc.setFontSize(14);
    doc.setTextColor(100, 116, 139);
    doc.text("Academic Report Card", 105, 30, { align: "center" });
    
    // Student Info
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text(`Student Name: ${result.studentName}`, 20, 50);
    doc.text(`Student ID: ${result.studentId}`, 20, 57);
    doc.text(`Exam Type: ${result.examType}`, 140, 50);
    doc.text(`Date: ${format(new Date(result.date), "PPP")}`, 140, 57);
    
    // Marks Table
    const tableData = Object.entries(result.marks).map(([subject, marks]) => [subject, marks, result.maxMarks / subjects.length]);
    
    (doc as any).autoTable({
      head: [["Subject", "Marks Obtained", "Max Marks"]],
      body: tableData,
      startY: 70,
      theme: "striped",
      headStyles: { fillColor: [59, 130, 246] },
    });
    
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    
    // Summary
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(`Total Marks: ${result.totalMarks} / ${result.maxMarks}`, 20, finalY);
    doc.text(`Percentage: ${result.percentage}%`, 20, finalY + 10);
    doc.text(`Grade: ${result.grade}`, 20, finalY + 20);
    
    // Result Status
    const status = result.grade !== "F" ? "PASSED" : "FAILED";
    doc.setFontSize(18);
    if (status === "PASSED") {
      doc.setTextColor(16, 185, 129);
    } else {
      doc.setTextColor(239, 68, 68);
    }
    doc.text(`RESULT: ${status}`, 105, finalY + 40, { align: "center" });
    
    doc.save(`report_card_${result.studentId}.pdf`);
  };

  const filteredResults = results.filter(r => 
    r.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.studentId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search by student name or ID..."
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
            Add Result
          </button>
        )}
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-20 text-center">
            <Loader2 className="w-10 h-10 animate-spin text-blue-600 mx-auto" />
          </div>
        ) : filteredResults.length === 0 ? (
          <div className="col-span-full py-20 text-center text-slate-500">
            No results found.
          </div>
        ) : (
          filteredResults.map((result) => (
            <motion.div
              key={result.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                    <GraduationCap size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{result.studentName}</h4>
                    <p className="text-xs text-slate-500 font-mono">{result.studentId}</p>
                  </div>
                </div>
                <div className={cn(
                  "px-2 py-1 rounded-lg text-xs font-bold",
                  result.grade === "A+" || result.grade === "A" ? "bg-emerald-50 text-emerald-600" :
                  result.grade === "F" ? "bg-rose-50 text-rose-600" : "bg-blue-50 text-blue-600"
                )}>
                  {result.grade}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">Exam Type</span>
                  <span className="font-semibold text-slate-800">{result.examType}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">Percentage</span>
                  <span className="font-bold text-blue-600">{result.percentage}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div 
                    className={cn(
                      "h-full transition-all duration-500",
                      result.percentage >= 75 ? "bg-emerald-500" : result.percentage >= 50 ? "bg-blue-500" : "bg-rose-500"
                    )}
                    style={{ width: `${result.percentage}%` }}
                  ></div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400">{format(new Date(result.date), "MMM dd, yyyy")}</span>
                <button 
                  onClick={() => generateReportCard(result)}
                  className="flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors"
                >
                  <FileText size={16} />
                  Report Card
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Add Result Modal */}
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
              className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="text-xl font-bold text-slate-900">Add Academic Result</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-6">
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
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Exam Type *</label>
                    <select
                      required
                      value={formData.examType}
                      onChange={(e) => setFormData({ ...formData, examType: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    >
                      <option value="Midterm Exam">Midterm Exam</option>
                      <option value="Final Exam">Final Exam</option>
                      <option value="Unit Test">Unit Test</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Subject Marks</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {subjects.map(subject => (
                      <div key={subject} className="flex items-center gap-4">
                        <label className="text-sm text-slate-600 flex-1">{subject}</label>
                        <input
                          type="number"
                          max={100}
                          min={0}
                          placeholder="0"
                          onChange={(e) => setFormData({
                            ...formData,
                            marks: { ...formData.marks, [subject]: Number(e.target.value) }
                          })}
                          className="w-24 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                    ))}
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
                    Save Result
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
