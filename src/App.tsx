import React, { useEffect, useState } from "react";
import {
  Trash2,
  Search,
  Download,
  CheckCheck,
  AlertTriangle,
  HelpCircle,
  RefreshCw,
  Upload,
} from "lucide-react";
import { AttendanceRecord, ExcuseNote, StudentRecord } from "./types";
import { CAMPUS_EXPOSED_CONFIG } from "./config/campusConfig";
import { LoginModal } from "./components/LoginModal";
import { ApiDebugDrawer } from "./components/ApiDebugDrawer";

type TabKey = "rollcall" | "timetable" | "students" | "excuses";

const TIMETABLE_SLOTS = [
  { time: "09:00 - 10:00", mon: "CS-301 (Rm 204)", tue: "EC-204 (Lab 2)", wed: "CS-301 (Rm 204)", thu: "MA-102 (Hall A)", fri: "CS-301 (Rm 204)" },
  { time: "10:30 - 11:30", mon: "EC-204 (Lab 2)", tue: "MA-102 (Hall A)", wed: "HS-101 (Rm 108)", thu: "EC-204 (Lab 2)", fri: "Lab Mentoring" },
  { time: "01:00 - 02:00", mon: "MA-102 (Hall A)", tue: "HS-101 (Rm 108)", wed: "MA-102 (Hall A)", thu: "CS-301 (Lab 1)", fri: "Department Seminar" },
  { time: "02:30 - 03:30", mon: "Project Review", tue: "CS-301 (Lab 1)", wed: "Open Elective", thu: "HS-101 (Rm 108)", fri: "Faculty Office Hrs" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("rollcall");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [excuses, setExcuses] = useState<ExcuseNote[]>([]);
  const [courseFilter, setCourseFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sqlErrorLeak, setSqlErrorLeak] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [loginOpen, setLoginOpen] = useState<boolean>(false);
  const [apiDrawerOpen, setApiDrawerOpen] = useState<boolean>(false);
  const [helpModalOpen, setHelpModalOpen] = useState<boolean>(false);

  const [currentUser, setCurrentUser] = useState<{ email: string; role: string }>(() => ({
    email: localStorage.getItem("campus_user_email") || "guest@bayside.edu",
    role: localStorage.getItem("campus_role") || "student",
  }));

  // Excuse note form state
  const [excuseStudentName, setExcuseStudentName] = useState("Maya Patel");
  const [excuseCourse, setExcuseCourse] = useState("CS-301");
  const [excuseHtmlInput, setExcuseHtmlInput] = useState(
    "Missed morning lecture due to <b>dental appointment</b>."
  );
  const [uploadError, setUploadError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  const fetchAttendance = async (course = courseFilter) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/attendance?course=${encodeURIComponent(course)}`);
      const data = await res.json();
      setRecords(data.records || []);
    } catch (err) {
      showToast("Error: " + String(err));
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await fetch("/api/v1/students", {
        headers: {
          "X-Campus-Api-Key": CAMPUS_EXPOSED_CONFIG.campusApiKey,
        },
      });
      const data = await res.json();
      setStudents(data.students || []);
    } catch (err) {
      showToast("Failed loading roster: " + String(err));
    }
  };

  const fetchExcuses = async () => {
    try {
      const res = await fetch("/api/v1/excuses");
      const data = await res.json();
      setExcuses(data.excuses || []);
    } catch (err) {
      showToast(String(err));
    }
  };

  useEffect(() => {
    fetchAttendance("ALL");
    fetchStudents();
    fetchExcuses();
  }, []);

  const handleCourseChange = (course: string) => {
    setCourseFilter(course);
    setSqlErrorLeak(null);
    fetchAttendance(course);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSqlErrorLeak(null);
    try {
      const res = await fetch(`/api/v1/search?q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      if (!res.ok) {
        // Intentional vulnerability: exposing raw SQL syntax error & DB host to user
        setSqlErrorLeak(
          `${data.error}\nQuery: ${data.query}\nHost: ${data.dbHost}\n${data.stackTrace}`
        );
        return;
      }
      setRecords(data.records || []);
    } catch (err) {
      setSqlErrorLeak(String(err));
    }
  };

  const handleMarkStatus = async (
    rec: AttendanceRecord,
    newStatus: "Present" | "Absent" | "Late"
  ) => {
    try {
      const res = await fetch("/api/v1/attendance/mark", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: CAMPUS_EXPOSED_CONFIG.internalAdminBearer,
        },
        body: JSON.stringify({
          id: rec.id,
          studentId: rec.studentId,
          courseCode: rec.courseCode,
          status: newStatus,
          markedBy: currentUser.email,
          markedByRole: currentUser.role,
        }),
      });
      const data = await res.json();
      if (data.ok && data.record) {
        setRecords((prev) =>
          prev.map((item) => (item.id === rec.id ? data.record : item))
        );
        showToast(`Marked ${rec.studentName} as ${newStatus}`);
      }
    } catch (err) {
      showToast("Error: " + String(err));
    }
  };

  const handleMarkAllPresent = async () => {
    // Intentional UX flaw: destructive bulk override with ZERO confirmation dialog
    try {
      const res = await fetch("/api/v1/attendance/mark-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseCode: courseFilter, status: "Present" }),
      });
      const data = await res.json();
      if (data.ok) {
        fetchAttendance(courseFilter);
        showToast(`Bulk updated ${data.updatedCount} rows to Present without confirmation.`);
      }
    } catch (err) {
      showToast(String(err));
    }
  };

  const handleDeleteRecord = async (id: string) => {
    try {
      await fetch(`/api/v1/attendance/${id}`, { method: "DELETE" });
      setRecords((prev) => prev.filter((r) => r.id !== id));
      showToast(`Deleted attendance entry ${id}`);
    } catch (err) {
      showToast(String(err));
    }
  };

  const handleExportPdfBroken = async () => {
    // Intentional UX flaw: button says "Export PDF" but downloads raw JSON with PII
    try {
      const res = await fetch("/api/v1/attendance/export");
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "bayside_attendance_pii_dump.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("PDF generator failed (v1.4) — downloaded raw JSON dump instead.");
    } catch (err) {
      showToast("Export error: " + String(err));
    }
  };

  const handleExcuseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Intentional UX flaw: no loading lock, allows rapid double-submission
    try {
      const res = await fetch("/api/v1/excuses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: "stu_101",
          studentName: excuseStudentName,
          courseCode: excuseCourse,
          reasonHtml: excuseHtmlInput,
        }),
      });
      const data = await res.json();
      if (data.ok && data.excuse) {
        setExcuses((prev) => [data.excuse, ...prev]);
        showToast("Excuse note submitted.");
      }
    } catch (err) {
      showToast(String(err));
    }
  };

  const presentCount = records.filter((r) => r.status === "Present").length;
  const attendancePct =
    records.length > 0 ? ((presentCount / records.length) * 100).toFixed(1) : "0.0";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Top Navbar with intentional vibecoded alignment/wrapping issues */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center">
          <img
            src="/favicon.ico"
            alt=""
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
            className="w-6 h-6 mr-2"
          />
          <span className="text-xl font-extrabold tracking-tight text-indigo-700">
            Attendify Campus
          </span>
          {/* Overlapping awkward beta pill */}
          <span className="-ml-1 -mt-4 bg-amber-300 text-amber-950 text-[9px] font-bold px-1.5 py-0.5 rounded-full">
            v1.4-BETA
          </span>
        </div>

        {/* Non-collapsing nav links that crowd on smaller viewports */}
        <nav className="flex items-center gap-4 text-sm font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("rollcall")}
            className={`cursor-pointer ${
              activeTab === "rollcall"
                ? "text-indigo-700 underline font-bold"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Roll Call
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("timetable")}
            className={`cursor-pointer ${
              activeTab === "timetable"
                ? "text-indigo-700 underline font-bold"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Weekly Timetable
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("students")}
            className={`cursor-pointer ${
              activeTab === "students"
                ? "text-indigo-700 underline font-bold"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Students ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("excuses")}
            className={`cursor-pointer ${
              activeTab === "excuses"
                ? "text-indigo-700 underline font-bold"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Excuse Notes
          </button>
          {/* Intentional broken anchor link */}
          <a href="#syllabus-archive-404" className="text-slate-400 hover:text-slate-600">
            Syllabus
          </a>
          <button
            type="button"
            onClick={() => setHelpModalOpen(true)}
            className="text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 inline" />
          </button>
        </nav>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-mono hidden sm:inline">
            {currentUser.email} [{currentUser.role}]
          </span>
          <button
            type="button"
            onClick={() => setLoginOpen(true)}
            className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-full hover:bg-indigo-700 cursor-pointer"
          >
            Switch Account
          </button>
        </div>
      </header>

      {toastMessage && (
        <div className="bg-amber-100 border-b border-amber-300 text-amber-900 px-6 py-2 text-xs font-mono">
          {toastMessage}
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 pt-6">
        {/* Hero / Header Section */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-indigo-600">
              Bayside Institute of Technology · Fall 2026 Semester
            </p>
            <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
              Department Attendance & Roll-Call Dashboard
            </h1>
            {/* Intentional low-contrast WCAG failure (#cbd5e1 on #f8fafc) */}
            <p className="text-xs text-slate-300 mt-1">
              Note: Attendance below 75% requires registrar review before final exams.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setApiDrawerOpen(true)}
              className="px-3 py-2 text-xs font-mono bg-slate-800 text-amber-300 rounded-none hover:bg-slate-700 cursor-pointer"
            >
              API & Keys Debug
            </button>
          </div>
        </div>

        {/* KPI Cards with intentional inconsistent heights, margins, radii, and contradictory colors */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 items-start">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <p className="text-xs text-slate-500">Enrolled Students</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {students.length}
            </p>
            <p className="text-[11px] text-slate-400 mt-2">Across 3 departments</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-none p-4 shadow-sm">
            <p className="text-xs text-slate-500">Today&apos;s Attendance Rate</p>
            {/* Contradictory semantic color: red text saying "Safe Standing" */}
            <p className="text-3xl font-extrabold text-red-600 mt-1 tabular-nums">
              {attendancePct}%
            </p>
            <p className="text-xs font-semibold text-red-600 mt-1">
              Status: Safe Standing
            </p>
          </div>

          {/* Intentional vertical misalignment (mt-3) and clipped button (-mr-5) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm mt-3 overflow-hidden">
            <p className="text-xs text-slate-500">Shortage Alerts (&lt;75%)</p>
            <p className="text-3xl font-extrabold text-emerald-600 mt-1 tabular-nums">
              2 Students
            </p>
            <div className="flex justify-end mt-2 -mr-5">
              <button
                type="button"
                onClick={() => setActiveTab("students")}
                className="px-4 py-1 bg-emerald-600 text-white text-xs rounded-full cursor-pointer"
              >
                View Defaulters →
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-sm">
            <p className="text-xs text-slate-500">Pending Excuse Notes</p>
            <p className="text-2xl font-bold text-indigo-700 mt-1 tabular-nums">
              {excuses.filter((e) => e.status === "Pending").length}
            </p>
            <button
              type="button"
              onClick={() => setActiveTab("excuses")}
              className="mt-2 text-xs text-indigo-600 underline cursor-pointer"
            >
              Review queue
            </button>
          </div>
        </section>

        {/* TAB 1: DAILY ROLL CALL */}
        {activeTab === "rollcall" && (
          <section className="bg-white border border-slate-200 rounded-lg shadow-sm p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={courseFilter}
                  onChange={(e) => handleCourseChange(e.target.value)}
                  className="border border-slate-300 px-3 py-2 text-sm bg-white rounded-none"
                >
                  <option value="ALL">All Courses</option>
                  <option value="CS-301">CS-301 · Data Structures</option>
                  <option value="EC-204">EC-204 · Digital Logic</option>
                  <option value="MA-102">MA-102 · Linear Algebra</option>
                </select>

                <form onSubmit={handleSearch} className="flex items-center">
                  {/* Intentional a11y issue: no <label>, very light placeholder */}
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, roll no, or try ' for SQL..."
                    className="border border-slate-300 px-3 py-2 text-sm w-64 placeholder:text-slate-300 rounded-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 bg-slate-900 text-white text-sm rounded-none hover:bg-slate-800 cursor-pointer flex items-center gap-1"
                  >
                    <Search className="w-4 h-4" />
                    Search
                  </button>
                </form>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleMarkAllPresent}
                  className="px-3 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-full hover:bg-emerald-700 cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark All Present
                </button>
                <button
                  type="button"
                  onClick={handleExportPdfBroken}
                  className="px-3 py-2 bg-slate-100 border border-slate-300 text-slate-800 text-xs font-semibold rounded-none hover:bg-slate-200 cursor-pointer flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export PDF
                </button>
              </div>
            </div>

            {sqlErrorLeak && (
              <div className="mb-4 p-3 bg-red-50 border border-red-300 text-red-800 text-xs font-mono whitespace-pre-wrap">
                <div className="flex items-center gap-1.5 font-bold mb-1">
                  <AlertTriangle className="w-4 h-4" />
                  Database Query Failure (Exposed Stack Trace)
                </div>
                {sqlErrorLeak}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                    <th className="py-2.5 px-3">Roll No</th>
                    <th className="py-2.5 px-3">Student Name</th>
                    <th className="py-2.5 px-3">Course</th>
                    <th className="py-2.5 px-3">Slot</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Marked By</th>
                    <th className="py-2.5 px-3 text-right">Quick Mark</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-400">
                        Loading records...
                      </td>
                    </tr>
                  ) : records.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-400">
                        No records found.
                      </td>
                    </tr>
                  ) : (
                    records.map((rec) => (
                      <tr
                        key={rec.id}
                        className="border-b border-slate-100 hover:bg-slate-50/80"
                      >
                        <td className="py-2.5 px-3 font-mono text-xs text-slate-700 tabular-nums">
                          {rec.rollNo}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {rec.studentName}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {rec.courseCode}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs text-slate-500">
                          {rec.slot}
                        </td>
                        <td className="py-2.5 px-3">
                          {/* Intentional confusing colors: Late=green, Present=indigo, Absent=amber */}
                          <span
                            className={`inline-block px-2 py-0.5 text-xs font-semibold rounded-full ${
                              rec.status === "Present"
                                ? "bg-indigo-100 text-indigo-800"
                                : rec.status === "Late"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {rec.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-400">
                          {rec.markedBy} ({rec.markedByRole})
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleMarkStatus(rec, "Present")}
                              className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-indigo-600 hover:text-white rounded cursor-pointer"
                            >
                              Present
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMarkStatus(rec, "Late")}
                              className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-emerald-600 hover:text-white rounded cursor-pointer"
                            >
                              Late
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMarkStatus(rec, "Absent")}
                              className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-red-600 hover:text-white rounded cursor-pointer"
                            >
                              Absent
                            </button>
                            {/* Intentional a11y issue: 18x18 tiny icon button without aria-label */}
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(rec.id)}
                              className="w-[18px] h-[18px] inline-flex items-center justify-center text-slate-400 hover:text-red-600 ml-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 2: WEEKLY TIMETABLE (Intentional horizontal overflow container!) */}
        {activeTab === "timetable" && (
          <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-1">
              Weekly Department Timetable
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Fall 2026 schedule (intentionally fixed 1080px grid for responsive layout testing)
            </p>
            <table className="w-[1080px] border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="border border-slate-300 p-3 text-left">Time Slot</th>
                  <th className="border border-slate-300 p-3 text-left">Monday</th>
                  <th className="border border-slate-300 p-3 text-left">Tuesday</th>
                  <th className="border border-slate-300 p-3 text-left">Wednesday</th>
                  <th className="border border-slate-300 p-3 text-left">Thursday</th>
                  <th className="border border-slate-300 p-3 text-left">Friday</th>
                </tr>
              </thead>
              <tbody>
                {TIMETABLE_SLOTS.map((row) => (
                  <tr key={row.time}>
                    <td className="border border-slate-300 p-3 font-mono font-semibold bg-slate-50">
                      {row.time}
                    </td>
                    <td className="border border-slate-300 p-3">{row.mon}</td>
                    <td className="border border-slate-300 p-3">{row.tue}</td>
                    <td className="border border-slate-300 p-3">{row.wed}</td>
                    <td className="border border-slate-300 p-3">{row.thu}</td>
                    <td className="border border-slate-300 p-3">{row.fri}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* TAB 3: STUDENTS DIRECTORY (Exposes PII & weak password hashes unauthenticated) */}
        {activeTab === "students" && (
          <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Student Roster (Unauthenticated PII Leak)
                </h2>
                <p className="text-xs text-slate-500">
                  Fetched directly from <code className="font-mono">/api/v1/students</code> without session validation.
                </p>
              </div>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2 px-2">Roll No</th>
                  <th className="py-2 px-2">Name</th>
                  <th className="py-2 px-2">Email</th>
                  <th className="py-2 px-2">Phone</th>
                  <th className="py-2 px-2">Address</th>
                  <th className="py-2 px-2">SSN (Last 4)</th>
                  <th className="py-2 px-2">GPA</th>
                  <th className="py-2 px-2">Password Hash (Exposed)</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="border-b border-slate-100">
                    <td className="py-2 px-2 font-mono">{s.rollNo}</td>
                    <td className="py-2 px-2 font-semibold">{s.name}</td>
                    <td className="py-2 px-2 text-indigo-700">{s.email}</td>
                    <td className="py-2 px-2 font-mono">{s.phone}</td>
                    <td className="py-2 px-2 text-slate-600">{s.address}</td>
                    <td className="py-2 px-2 font-mono text-red-600">***-**-{s.ssnLast4}</td>
                    <td className="py-2 px-2 font-mono tabular-nums">{s.gpa.toFixed(2)}</td>
                    <td className="py-2 px-2 font-mono text-[10px] text-slate-400">
                      {s.passwordHash}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* TAB 4: EXCUSE NOTES (DOM XSS Sink via dangerouslySetInnerHTML + broken upload) */}
        {activeTab === "excuses" && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-3">
                Submit Absence Excuse Note
              </h2>
              <form onSubmit={handleExcuseSubmit} className="space-y-3">
                <input
                  type="text"
                  value={excuseStudentName}
                  onChange={(e) => setExcuseStudentName(e.target.value)}
                  placeholder="Student Name"
                  className="w-full border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={excuseCourse}
                  onChange={(e) => setExcuseCourse(e.target.value)}
                  className="w-full border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="CS-301">CS-301</option>
                  <option value="EC-204">EC-204</option>
                  <option value="MA-102">MA-102</option>
                </select>
                <textarea
                  rows={4}
                  value={excuseHtmlInput}
                  onChange={(e) => setExcuseHtmlInput(e.target.value)}
                  placeholder="Reason (HTML rendered unsanitized for XSS scanner testing)"
                  className="w-full border border-slate-300 px-3 py-2 text-sm font-mono"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded hover:bg-indigo-700 cursor-pointer"
                  >
                    Submit Excuse
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setUploadError(
                        "TypeError: Cannot read properties of undefined (reading 'uploadHandler') at /src/App.tsx:312"
                      )
                    }
                    className="px-3 py-2 border border-slate-300 text-slate-700 text-xs rounded hover:bg-slate-100 cursor-pointer flex items-center gap-1"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload Medical Slip
                  </button>
                </div>

                {uploadError && (
                  <p className="text-xs font-mono text-red-600 bg-red-50 p-2 border border-red-200">
                    {uploadError}
                  </p>
                )}
              </form>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-3">
                Recent Excuse Submissions
              </h2>
              <div className="space-y-3">
                {excuses.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-3 border border-slate-200 rounded bg-slate-50"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-slate-900">
                        {ex.studentName} · {ex.courseCode}
                      </span>
                      <span className="text-slate-500">{ex.status}</span>
                    </div>
                    {/* Intentional vulnerability: unsanitized dangerouslySetInnerHTML XSS sink */}
                    <div
                      className="text-sm text-slate-700"
                      dangerouslySetInnerHTML={{ __html: ex.reasonHtml }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Intentional UX flaw: Floating widget that slightly overlaps footer/content in bottom-right */}
      <div className="fixed bottom-3 right-3 z-40 bg-indigo-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 text-xs">
        <RefreshCw className="w-4 h-4 text-amber-300" />
        <div>
          <p className="font-bold">Auto-Sync Active</p>
          <p className="text-[10px] text-indigo-200 font-mono">
            Key: {CAMPUS_EXPOSED_CONFIG.campusApiKey.slice(0, 18)}...
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchAttendance(courseFilter)}
          className="px-2 py-1 bg-amber-400 text-slate-950 font-bold rounded cursor-pointer"
        >
          Sync
        </button>
      </div>

      {/* Footer with dead link & internal API explorer trigger */}
      <footer className="max-w-6xl mx-auto px-4 mt-12 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
        <span>Attendify Campus · Bayside Institute of Technology</span>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setApiDrawerOpen(true)}
            className="text-indigo-600 underline cursor-pointer"
          >
            API Docs (Internal)
          </button>
          <a href="#syllabus-archive-404" className="text-slate-400">
            Academic Calendar (Broken Link)
          </a>
          <button
            type="button"
            onClick={() => setHelpModalOpen(true)}
            className="text-slate-500 underline cursor-pointer"
          >
            Attendance Policy
          </button>
        </div>
      </footer>

      {/* Unfinished Help Modal (UX defect) */}
      {helpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-2">Attendance Policy (Draft)</h3>
            <p className="text-sm text-slate-600 mb-4">
              TODO: Add official Bayside Institute policy PDF here. Lorem ipsum dolor sit amet,
              consectetur adipiscing elit. Minimum requirement might be 75% or 80% depending on
              department chair approval.
            </p>
            <button
              type="button"
              onClick={() => setHelpModalOpen(false)}
              className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <LoginModal
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={(u) => setCurrentUser({ email: u.email, role: u.role })}
      />

      <ApiDebugDrawer
        isOpen={apiDrawerOpen}
        onClose={() => setApiDrawerOpen(false)}
      />
    </div>
  );
}
