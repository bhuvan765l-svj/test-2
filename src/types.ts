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
  passwordHash: string;
  ssnLast4: string;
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
  reasonHtml: string;
  status: "Pending" | "Approved" | "Rejected";
  submittedAt: string;
}
