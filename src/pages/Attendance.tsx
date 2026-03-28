import { useState, useEffect } from "react";
import { collection, getDocs, addDoc, query, where, orderBy, writeBatch, doc } from "firebase/firestore";
import { db } from "../firebase";
import { Attendance, Student, User } from "../types";
import { 
  Calendar, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Save, 
  Loader2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Download
} from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from "date-fns";
import { cn } from "../lib/utils";
import jsPDF from "jspdf";
import "jspdf-autotable";

interface AttendanceProps {
  user: User;
}

export default function AttendancePage({ user }: AttendanceProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [selectedClass, setSelectedClass] = useState("All Classes");
  const [markingAttendance, setMarkingAttendance] = useState<Record<string, 'present' | 'absent' | 'late'>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, [selectedDate, selectedClass]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const studentsSnap = await getDocs(collection(db, "students"));
      const studentsData = studentsSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Student));
      
      const filteredStudents = selectedClass === "All Classes" 
        ? studentsData 
        : studentsData.filter(s => s.class === selectedClass);
      
      setStudents(filteredStudents);

      const attendanceSnap = await getDocs(query(
        collection(db, "attendance"),
        where("date", "==", selectedDate)
      ));
      
      const attendanceData = attendanceSnap.docs.map(doc => doc.data() as Attendance);
      setAttendance(attendanceData);

      // Initialize marking state
      const initialMarking: Record<string, 'present' | 'absent' | 'late'> = {};
      filteredStudents.forEach(s => {
        const record = attendanceData.find(a => a.studentId === s.id);
        initialMarking[s.id] = record ? record.status : 'present';
      });
      setMarkingAttendance(initialMarking);

    } catch (err) {
      console.error("Error fetching attendance:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAttendance = async () => {
    setSaving(true);
    try {
      const batch = writeBatch(db);
      
      // Delete existing records for this date and class
      const existingSnap = await getDocs(query(
        collection(db, "attendance"),
        where("date", "==", selectedDate)
      ));
      
      existingSnap.docs.forEach(doc => {
        const data = doc.data();
        if (selectedClass === "All Classes" || data.class === selectedClass) {
          batch.delete(doc.ref);
        }
      });

      // Add new records
      Object.entries(markingAttendance).forEach(([studentId, status]) => {
        const student = students.find(s => s.id === studentId);
        if (student) {
          const newRef = doc(collection(db, "attendance"));
          batch.set(newRef, {
            id: newRef.id,
            studentId,
            date: selectedDate,
            status,
            class: student.class
          });
        }
      });

      await batch.commit();
      fetchData();
    } catch (err) {
      console.error("Error saving attendance:", err);
    } finally {
      setSaving(false);
    }
  };

  const exportReport = () => {
    const doc = new jsPDF();
    doc.text(`Attendance Report - ${format(new Date(selectedDate), "PPP")}`, 14, 15);
    doc.text(`Class: ${selectedClass}`, 14, 22);
    
    const tableData = students.map(s => [
      s.id, 
      s.name, 
      s.class, 
      markingAttendance[s.id]?.toUpperCase() || "N/A"
    ]);

    (doc as any).autoTable({
      head: [["ID", "Name", "Class", "Status"]],
      body: tableData,
      startY: 30,
    });
    
    doc.save(`attendance_${selectedDate}.pdf`);
  };

  const classes = ["All Classes", ...Array.from(new Set(students.map(s => s.class)))];

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none min-w-[180px]"
            >
              {classes.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={exportReport}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition-all"
          >
            <Download size={18} />
            Export Report
          </button>
          <button 
            onClick={handleSaveAttendance}
            disabled={saving || loading}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 disabled:opacity-50"
          >
            {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
            Save Attendance
          </button>
        </div>
      </div>

      {/* Attendance List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Class</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center text-slate-500">
                    No students found for this class.
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center font-bold text-xs">
                          {student.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{student.name}</p>
                          <p className="text-xs text-slate-500 font-mono">{student.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {student.class}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-4">
                        <button
                          onClick={() => setMarkingAttendance({ ...markingAttendance, [student.id]: 'present' })}
                          className={cn(
                            "flex flex-col items-center gap-1 p-2 rounded-xl transition-all border-2",
                            markingAttendance[student.id] === 'present' 
                              ? "bg-emerald-50 border-emerald-500 text-emerald-600" 
                              : "bg-white border-transparent text-slate-400 hover:bg-slate-50"
                          )}
                        >
                          <CheckCircle2 size={20} />
                          <span className="text-[10px] font-bold uppercase">Present</span>
                        </button>
                        <button
                          onClick={() => setMarkingAttendance({ ...markingAttendance, [student.id]: 'absent' })}
                          className={cn(
                            "flex flex-col items-center gap-1 p-2 rounded-xl transition-all border-2",
                            markingAttendance[student.id] === 'absent' 
                              ? "bg-rose-50 border-rose-500 text-rose-600" 
                              : "bg-white border-transparent text-slate-400 hover:bg-slate-50"
                          )}
                        >
                          <XCircle size={20} />
                          <span className="text-[10px] font-bold uppercase">Absent</span>
                        </button>
                        <button
                          onClick={() => setMarkingAttendance({ ...markingAttendance, [student.id]: 'late' })}
                          className={cn(
                            "flex flex-col items-center gap-1 p-2 rounded-xl transition-all border-2",
                            markingAttendance[student.id] === 'late' 
                              ? "bg-amber-50 border-amber-500 text-amber-600" 
                              : "bg-white border-transparent text-slate-400 hover:bg-slate-50"
                          )}
                        >
                          <Clock size={20} />
                          <span className="text-[10px] font-bold uppercase">Late</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
