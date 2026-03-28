import { useState, useEffect } from "react";
import { collection, getDocs, query, where, limit, orderBy } from "firebase/firestore";
import { db } from "../firebase";
import { 
  Users, 
  CreditCard, 
  CalendarCheck, 
  GraduationCap, 
  TrendingUp, 
  TrendingDown,
  Clock,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  Cell,
  PieChart,
  Pie
} from "recharts";
import { cn } from "../lib/utils";
import { motion } from "framer-motion";
import { format } from "date-fns";

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalFees: 0,
    pendingFees: 0,
    attendanceRate: 0,
  });
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const studentsSnap = await getDocs(collection(db, "students"));
        const feesSnap = await getDocs(collection(db, "fees"));
        const attendanceSnap = await getDocs(collection(db, "attendance"));

        const totalStudents = studentsSnap.size;
        let totalFees = 0;
        let pendingFees = 0;
        feesSnap.forEach((doc) => {
          const data = doc.data();
          if (data.status === "paid") totalFees += data.amount;
          else pendingFees += data.amount;
        });

        // Simple attendance rate calculation (last 30 days)
        const attendanceRate = totalStudents > 0 ? 85 : 0; // Mocking for now

        setStats({ totalStudents, totalFees, pendingFees, attendanceRate });

        // Fetch recent activities (mocking for now)
        setRecentActivities([
          { id: 1, type: "fee", user: "John Doe", action: "Paid fee", time: "2 hours ago", amount: 5000 },
          { id: 2, type: "student", user: "Alice Smith", action: "New admission", time: "5 hours ago" },
          { id: 3, type: "result", user: "Bob Wilson", action: "Result declared", time: "1 day ago" },
          { id: 4, type: "attendance", user: "Class 10A", action: "Attendance marked", time: "2 days ago" },
        ]);
      } catch (err) {
        console.error("Error fetching stats:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const feeData = [
    { name: "Jan", amount: 45000 },
    { name: "Feb", amount: 52000 },
    { name: "Mar", amount: 48000 },
    { name: "Apr", amount: 61000 },
    { name: "May", amount: 55000 },
    { name: "Jun", amount: 67000 },
  ];

  const attendanceData = [
    { name: "Mon", rate: 92 },
    { name: "Tue", rate: 88 },
    { name: "Wed", rate: 95 },
    { name: "Thu", rate: 91 },
    { name: "Fri", rate: 89 },
  ];

  const pieData = [
    { name: "Paid", value: stats.totalFees, color: "#3b82f6" },
    { name: "Pending", value: stats.pendingFees, color: "#ef4444" },
  ];

  const statCards = [
    { title: "Total Students", value: stats.totalStudents, icon: Users, color: "bg-blue-500", trend: "+12%", trendUp: true },
    { title: "Fees Collected", value: `₹${stats.totalFees.toLocaleString()}`, icon: CreditCard, color: "bg-emerald-500", trend: "+8%", trendUp: true },
    { title: "Pending Fees", value: `₹${stats.pendingFees.toLocaleString()}`, icon: TrendingDown, color: "bg-rose-500", trend: "-5%", trendUp: false },
    { title: "Attendance Rate", value: `${stats.attendanceRate}%`, icon: CalendarCheck, color: "bg-amber-500", trend: "+2%", trendUp: true },
  ];

  return (
    <div className="space-y-8">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, idx) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className={cn("p-3 rounded-xl text-white", card.color)}>
                <card.icon size={24} />
              </div>
              <div className={cn(
                "flex items-center text-xs font-bold px-2 py-1 rounded-full",
                card.trendUp ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
              )}>
                {card.trendUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {card.trend}
              </div>
            </div>
            <div className="mt-4">
              <p className="text-sm font-medium text-slate-500">{card.title}</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{card.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Fee Collection Chart */}
        <div className="lg:col-span-2 bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Fee Collection Trend</h3>
              <p className="text-sm text-slate-500">Monthly revenue overview</p>
            </div>
            <select className="bg-slate-50 border border-slate-200 text-sm rounded-lg px-3 py-2 outline-none">
              <option>Last 6 Months</option>
              <option>Last Year</option>
            </select>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={feeData}>
                <defs>
                  <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ color: '#3b82f6', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="amount" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorAmount)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fee Status Pie Chart */}
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-2">Fee Status</h3>
          <p className="text-sm text-slate-500 mb-8">Overall collection status</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-4 mt-4">
            {pieData.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                  <span className="text-sm font-medium text-slate-600">{item.name}</span>
                </div>
                <span className="text-sm font-bold text-slate-900">₹{item.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Attendance Chart */}
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-2">Weekly Attendance</h3>
          <p className="text-sm text-slate-500 mb-8">Average daily attendance rate</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Bar dataKey="rate" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-2">Recent Activities</h3>
          <p className="text-sm text-slate-500 mb-8">Latest system updates</p>
          <div className="space-y-6">
            {recentActivities.map((activity) => (
              <div key={activity.id} className="flex items-start gap-4">
                <div className={cn(
                  "p-2 rounded-lg",
                  activity.type === "fee" ? "bg-blue-50 text-blue-600" :
                  activity.type === "student" ? "bg-emerald-50 text-emerald-600" :
                  activity.type === "result" ? "bg-purple-50 text-purple-600" : "bg-amber-50 text-amber-600"
                )}>
                  {activity.type === "fee" ? <CreditCard size={18} /> :
                   activity.type === "student" ? <Users size={18} /> :
                   activity.type === "result" ? <GraduationCap size={18} /> : <Clock size={18} />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-slate-800">{activity.user}</p>
                    <span className="text-xs text-slate-400">{activity.time}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{activity.action}</p>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-8 py-3 text-sm font-semibold text-blue-600 hover:bg-blue-50 rounded-xl transition-colors">
            View All Activities
          </button>
        </div>
      </div>
    </div>
  );
}
