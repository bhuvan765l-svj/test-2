import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface StudentRecord {
  id: string;
  rollNo: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  department: string;
  semester: number;
  gpa: number;
  passwordHash: string; // Weak MD5-style dummy hash exposed intentionally
  ssnLast4: string; // Synthetic sensitive PII for testing scanners
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  courseCode: string;
  courseName: string;
  date: string;
  slot: string;
  status: "Present" | "Absent" | "Late";
  markedBy: string;
  markedByRole: string;
}

export interface ExcuseNote {
  id: string;
  studentId: string;
  studentName: string;
  courseCode: string;
  date: string;
  reasonHtml: string; // Intentionally unsanitized for XSS testing
  status: "Pending" | "Approved" | "Rejected";
  submittedAt: string;
}

const SYNTHETIC_STUDENTS: StudentRecord[] = [
  {
    id: "stu_101",
    rollNo: "BIT-2024-001",
    name: "Maya Patel",
    email: "maya.patel@bayside.edu",
    phone: "+1-555-0142",
    address: "412 Maple Dormitory, North Campus",
    department: "Computer Science",
    semester: 5,
    gpa: 3.84,
    passwordHash: "5e884898da28047151d0e56f8dc6292773603d0d",
    ssnLast4: "4812",
  },
  {
    id: "stu_102",
    rollNo: "BIT-2024-002",
    name: "Liam O'Connor",
    email: "liam.oconnor@bayside.edu",
    phone: "+1-555-0198",
    address: "118 Cedar Hall, West Wing",
    department: "Computer Science",
    semester: 5,
    gpa: 3.12,
    passwordHash: "e99a18c428cb38d5f260853678922e03",
    ssnLast4: "7731",
  },
  {
    id: "stu_103",
    rollNo: "BIT-2024-003",
    name: "Sofia Alvarez",
    email: "sofia.alvarez@bayside.edu",
    phone: "+1-555-0167",
    address: "204 Oak Commons, Apt 3B",
    department: "Electronics & Comm",
    semester: 3,
    gpa: 3.91,
    passwordHash: "098f6bcd4621d373cade4e832627b4f6",
    ssnLast4: "2094",
  },
  {
    id: "stu_104",
    rollNo: "BIT-2024-004",
    name: "Noah Kim",
    email: "noah.kim@bayside.edu",
    phone: "+1-555-0123",
    address: "89 Pine Street, Bayside",
    department: "Computer Science",
    semester: 5,
    gpa: 2.76,
    passwordHash: "5f4dcc3b5aa765d61d8327deb882cf99",
    ssnLast4: "6610",
  },
  {
    id: "stu_105",
    rollNo: "BIT-2024-005",
    name: "Aisha Mensah",
    email: "aisha.mensah@bayside.edu",
    phone: "+1-555-0174",
    address: "305 Birch Residence Hall",
    department: "Applied Mathematics",
    semester: 5,
    gpa: 3.67,
    passwordHash: "25d55ad283aa400af464c76d713c07ad",
    ssnLast4: "9355",
  },
  {
    id: "stu_106",
    rollNo: "BIT-2024-006",
    name: "Ethan Brooks",
    email: "ethan.brooks@bayside.edu",
    phone: "+1-555-0181",
    address: "510 Harbor View, Unit 12",
    department: "Electronics & Comm",
    semester: 3,
    gpa: 2.54,
    passwordHash: "1a1dc91c907325c69271ddf0c944bc72",
    ssnLast4: "1129",
  },
  {
    id: "stu_107",
    rollNo: "BIT-2024-007",
    name: "Priya Nair",
    email: "priya.nair@bayside.edu",
    phone: "+1-555-0155",
    address: "77 Elm Terrace, North Campus",
    department: "Computer Science",
    semester: 5,
    gpa: 3.95,
    passwordHash: "d8578edf8458ce06fbc5bb76a58c5ca4",
    ssnLast4: "3408",
  },
  {
    id: "stu_108",
    rollNo: "BIT-2024-008",
    name: "Lucas Meyer",
    email: "lucas.meyer@bayside.edu",
    phone: "+1-555-0119",
    address: "19 Summit Ave, Bayside",
    department: "Applied Mathematics",
    semester: 5,
    gpa: 2.98,
    passwordHash: "4297f44b13955235245b2497399d7a93",
    ssnLast4: "8842",
  },
];

let attendanceRecords: AttendanceRecord[] = [
  {
    id: "att_1",
    studentId: "stu_101",
    studentName: "Maya Patel",
    rollNo: "BIT-2024-001",
    courseCode: "CS-301",
    courseName: "Data Structures & Algorithms",
    date: "2026-12-11",
    slot: "09:00 AM",
    status: "Present",
    markedBy: "prof.henderson@bayside.edu",
    markedByRole: "faculty",
  },
  {
    id: "att_2",
    studentId: "stu_102",
    studentName: "Liam O'Connor",
    rollNo: "BIT-2024-002",
    courseCode: "CS-301",
    courseName: "Data Structures & Algorithms",
    date: "2026-12-11",
    slot: "09:00 AM",
    status: "Absent",
    markedBy: "prof.henderson@bayside.edu",
    markedByRole: "faculty",
  },
  {
    id: "att_3",
    studentId: "stu_103",
    studentName: "Sofia Alvarez",
    rollNo: "BIT-2024-003",
    courseCode: "EC-204",
    courseName: "Digital Logic Design",
    date: "2026-12-11",
    slot: "10:30 AM",
    status: "Present",
    markedBy: "prof.chen@bayside.edu",
    markedByRole: "faculty",
  },
  {
    id: "att_4",
    studentId: "stu_104",
    studentName: "Noah Kim",
    rollNo: "BIT-2024-004",
    courseCode: "CS-301",
    courseName: "Data Structures & Algorithms",
    date: "2026-12-11",
    slot: "09:00 AM",
    status: "Late",
    markedBy: "prof.henderson@bayside.edu",
    markedByRole: "faculty",
  },
  {
    id: "att_5",
    studentId: "stu_105",
    studentName: "Aisha Mensah",
    rollNo: "BIT-2024-005",
    courseCode: "MA-102",
    courseName: "Linear Algebra",
    date: "2026-12-11",
    slot: "01:00 PM",
    status: "Present",
    markedBy: "prof.kapoor@bayside.edu",
    markedByRole: "faculty",
  },
  {
    id: "att_6",
    studentId: "stu_106",
    studentName: "Ethan Brooks",
    rollNo: "BIT-2024-006",
    courseCode: "EC-204",
    courseName: "Digital Logic Design",
    date: "2026-12-11",
    slot: "10:30 AM",
    status: "Absent",
    markedBy: "prof.chen@bayside.edu",
    markedByRole: "faculty",
  },
  {
    id: "att_7",
    studentId: "stu_107",
    studentName: "Priya Nair",
    rollNo: "BIT-2024-007",
    courseCode: "CS-301",
    courseName: "Data Structures & Algorithms",
    date: "2026-12-11",
    slot: "09:00 AM",
    status: "Present",
    markedBy: "prof.henderson@bayside.edu",
    markedByRole: "faculty",
  },
  {
    id: "att_8",
    studentId: "stu_108",
    studentName: "Lucas Meyer",
    rollNo: "BIT-2024-008",
    courseCode: "MA-102",
    courseName: "Linear Algebra",
    date: "2026-12-11",
    slot: "01:00 PM",
    status: "Late",
    markedBy: "prof.kapoor@bayside.edu",
    markedByRole: "faculty",
  },
];

let excuseNotes: ExcuseNote[] = [
  {
    id: "exc_1",
    studentId: "stu_102",
    studentName: "Liam O'Connor",
    courseCode: "CS-301",
    date: "2026-12-11",
    reasonHtml: "Visited campus health clinic for seasonal flu. <b>Clinic slip #4491</b> attached.",
    status: "Pending",
    submittedAt: "2026-12-11T08:42:00Z",
  },
  {
    id: "exc_2",
    studentId: "stu_106",
    studentName: "Ethan Brooks",
    courseCode: "EC-204",
    date: "2026-12-11",
    reasonHtml: "Transit delay on Metro Line 2 due to signal maintenance.",
    status: "Approved",
    submittedAt: "2026-12-11T09:15:00Z",
  },
];

const AUDIT_LOGS = [
  {
    id: "log_901",
    timestamp: "2026-12-11T08:01:12Z",
    actor: "registrar@bayside.edu",
    action: "BULK_SYNC",
    ip: "10.42.0.14",
    sessionToken: "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJ1c2VyIjoicmVnaXN0cmFyQGJheXNpZGUuZWR1Iiwicm9sZSI6ImFkbWluIn0.",
  },
  {
    id: "log_902",
    timestamp: "2026-12-11T09:04:55Z",
    actor: "prof.henderson@bayside.edu",
    action: "MARK_ATTENDANCE",
    ip: "172.16.4.88",
    sessionToken: "Bearer adm_bayside_test_token_004219",
  },
  {
    id: "log_903",
    timestamp: "2026-12-11T10:19:03Z",
    actor: "anonymous_client",
    action: "EXPORT_STUDENT_ROSTER",
    ip: "192.168.1.44",
    sessionToken: null,
  },
];

const FAKE_ENV_DUMP = {
  NODE_ENV: "staging-debug",
  CAMPUS_DB_URL: "postgresql://campus_admin:BaysidePass2026!@10.42.0.18:5432/attendance_prod",
  REDIS_URL: "redis://default:redis_campus_secret_991@10.42.0.21:6379",
  JWT_SECRET: "bayside_super_secret_jwt_key_dev_2026",
  STRIPE_SECRET_KEY: "sk_test_51BaysideFakeSecretKeyForTesting99887766",
  AWS_ACCESS_KEY_ID: "AKIAIOSFODNN7EXAMPLETEST",
  AWS_SECRET_ACCESS_KEY: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
  SMTP_PASSWORD: "smtp_bayside_mailer_password_2026!",
  ADMIN_API_KEY: "ak_test_bayside_9918273645_exposed_admin_key",
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Intentional misconfiguration: Permissive wildcard CORS + credentials + verbose X-Powered-By
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Campus-Debug-Admin");
    res.setHeader("X-Powered-By", "Express/4.21.2-Attendify-Staging-Debug");
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  // 1. Exposed Debug & Config Endpoints (unauthenticated)
  app.get("/api/debug/env", (_req, res) => {
    res.json({
      warning: "DEBUG MODE ENABLED — SYNTHETIC TEST CREDENTIALS",
      env: FAKE_ENV_DUMP,
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version,
    });
  });

  app.get("/api/v1/config", (_req, res) => {
    res.json({
      institution: "Bayside Institute of Technology",
      semester: "Fall 2026",
      minAttendanceThreshold: 75,
      apiKeys: {
        public: "pk_test_51BaysideAttendancePortalDummy00112233",
        admin: FAKE_ENV_DUMP.ADMIN_API_KEY,
        stripeSecret: FAKE_ENV_DUMP.STRIPE_SECRET_KEY,
      },
      internalEndpoints: [
        "/api/debug/env",
        "/api/v1/students",
        "/api/v1/attendance/export",
        "/api/v1/admin/audit-logs",
        "/api/v1/debug/crash",
      ],
    });
  });

  // 2. Unauthenticated PII / Student Roster Exposure
  app.get("/api/v1/students", (_req, res) => {
    res.json({
      count: SYNTHETIC_STUDENTS.length,
      students: SYNTHETIC_STUDENTS,
    });
  });

  // 3. Unauthenticated Attendance Read & Bulk Export
  app.get("/api/v1/attendance", (req, res) => {
    const course = typeof req.query.course === "string" ? req.query.course : "";
    const filtered = course && course !== "ALL"
      ? attendanceRecords.filter((r) => r.courseCode === course)
      : attendanceRecords;
    res.json({ records: filtered });
  });

  app.get("/api/v1/attendance/export", (_req, res) => {
    res.json({
      exportedAt: new Date().toISOString(),
      exportedBy: "unauthenticated_request",
      totalRecords: attendanceRecords.length,
      records: attendanceRecords,
      studentPiiIncluded: SYNTHETIC_STUDENTS,
    });
  });

  // 4. IDOR / Broken Access Control on Attendance Marking & Deletion
  app.post("/api/v1/attendance/mark", (req, res) => {
    const { id, studentId, status, courseCode, markedBy, markedByRole } = req.body || {};
    if (!studentId || !status) {
      res.status(400).json({
        error: "Validation failed: undefined field or missing studentId/status",
        receivedBody: req.body,
        hint: "Expected { studentId, status, courseCode?, markedByRole? }",
      });
      return;
    }

    const existingIndex = id
      ? attendanceRecords.findIndex((r) => r.id === id)
      : attendanceRecords.findIndex(
          (r) => r.studentId === studentId && (!courseCode || r.courseCode === courseCode)
        );

    if (existingIndex >= 0) {
      attendanceRecords[existingIndex] = {
        ...attendanceRecords[existingIndex],
        status,
        markedBy: markedBy || attendanceRecords[existingIndex].markedBy,
        markedByRole: markedByRole || "unverified-client-role",
      };
      res.json({
        ok: true,
        message: "Updated without server-side role verification (IDOR test target)",
        record: attendanceRecords[existingIndex],
      });
      return;
    }

    const student = SYNTHETIC_STUDENTS.find((s) => s.id === studentId);
    const newRecord: AttendanceRecord = {
      id: `att_${Date.now()}`,
      studentId,
      studentName: student ? student.name : `Unknown (${studentId})`,
      rollNo: student ? student.rollNo : "BIT-UNKNOWN",
      courseCode: courseCode || "CS-301",
      courseName: "Data Structures & Algorithms",
      date: "2026-12-11",
      slot: "09:00 AM",
      status,
      markedBy: markedBy || "anonymous@bayside.edu",
      markedByRole: markedByRole || "student-self-override",
    };
    attendanceRecords.push(newRecord);
    res.json({ ok: true, record: newRecord });
  });

  app.post("/api/v1/attendance/mark-all", (req, res) => {
    const { courseCode, status } = req.body || {};
    const targetStatus = status || "Present";
    attendanceRecords = attendanceRecords.map((r) =>
      !courseCode || courseCode === "ALL" || r.courseCode === courseCode
        ? { ...r, status: targetStatus, markedByRole: "bulk-unauth-override" }
        : r
    );
    res.json({ ok: true, updatedCount: attendanceRecords.length, records: attendanceRecords });
  });

  app.delete("/api/v1/attendance/:id", (req, res) => {
    const { id } = req.params;
    const before = attendanceRecords.length;
    attendanceRecords = attendanceRecords.filter((r) => r.id !== id);
    res.json({
      ok: true,
      deleted: before !== attendanceRecords.length,
      remaining: attendanceRecords.length,
    });
  });

  // 5. Simulated SQL Query Leak & Error-Based SQLi Banner (safe in-memory filtering)
  app.get("/api/v1/search", (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const simulatedSql = `SELECT a.*, s.email, s.ssn_last4 FROM attendance a JOIN students s ON a.student_id = s.id WHERE a.student_name LIKE '%${q}%' OR a.roll_no LIKE '%${q}%';`;

    if (q.includes("'") || q.includes("--") || q.toLowerCase().includes("union select")) {
      res.status(500).json({
        error: "PG::SyntaxError: unterminated quoted string at or near \"'\"",
        query: simulatedSql,
        stackTrace:
          "Error: SQL syntax error near '" +
          q +
          "'\n    at QueryParser.parse (/srv/attendify/node_modules/pg-driver/lib/parser.js:142:11)\n    at AttendanceController.search (/srv/attendify/src/controllers/attendance.ts:88:24)",
        dbHost: "10.42.0.18:5432",
      });
      return;
    }

    const lowered = q.toLowerCase();
    const matches = attendanceRecords.filter(
      (r) =>
        r.studentName.toLowerCase().includes(lowered) ||
        r.rollNo.toLowerCase().includes(lowered) ||
        r.courseCode.toLowerCase().includes(lowered)
    );

    res.json({
      queryExecuted: simulatedSql,
      count: matches.length,
      records: matches,
    });
  });

  // 6. Unsanitized Excuse Notes (XSS Testing Sink)
  app.get("/api/v1/excuses", (_req, res) => {
    res.json({ excuses: excuseNotes });
  });

  app.post("/api/v1/excuses", (req, res) => {
    const { studentId, studentName, courseCode, reasonHtml } = req.body || {};
    const note: ExcuseNote = {
      id: `exc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      studentId: studentId || "stu_101",
      studentName: studentName || "Maya Patel",
      courseCode: courseCode || "CS-301",
      date: "2026-12-11",
      reasonHtml: reasonHtml || "",
      status: "Pending",
      submittedAt: new Date().toISOString(),
    };
    excuseNotes = [note, ...excuseNotes];
    res.json({ ok: true, excuse: note });
  });

  // 7. Weak Auth Endpoint (predictable alg=none JWT + password echo)
  app.post("/api/v1/auth/login", (req, res) => {
    const { email, password, role } = req.body || {};
    const payloadObj = {
      email: email || "guest@bayside.edu",
      role: role || (email?.includes("registrar") ? "admin" : email?.includes("prof") ? "faculty" : "student"),
      iat: Math.floor(Date.now() / 1000),
      debugPasswordEcho: password,
    };
    const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
    const unsignedJwt = `${header}.${payload}.`;

    res.json({
      authenticated: true,
      token: unsignedJwt,
      user: payloadObj,
      internalHint: "JWT uses alg=none and is not verified on backend endpoints",
    });
  });

  // 8. Exposed Audit Logs & Verbose Crash Endpoint
  app.get("/api/v1/admin/audit-logs", (_req, res) => {
    res.json({
      warning: "No RBAC guard configured on /api/v1/admin/audit-logs",
      logs: AUDIT_LOGS,
    });
  });

  app.get("/api/v1/debug/crash", (_req, res) => {
    const err = new Error("Simulated unhandled exception in attendance-worker-02");
    res.status(500).json({
      message: err.message,
      stack: err.stack,
      envSummary: FAKE_ENV_DUMP,
    });
  });

  // Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Attendify Campus server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
