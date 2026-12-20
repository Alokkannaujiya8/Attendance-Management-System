export type AttendanceStatus = 'Present' | 'Absent' | 'HalfDay' | 'OnLeave';

export interface AttendanceRecordDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  attendanceDate: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  workingHours: number;
  status: AttendanceStatus;
  isLate: boolean;
  isEarlyDeparture: boolean;
  remarks: string | null;
}

export interface MonthlyAttendanceSummaryDto {
  employeeId: string;
  employeeName: string;
  year: number;
  month: number;
  presentDays: number;
  absentDays: number;
  halfDays: number;
  onLeaveDays: number;
  lateDays: number;
  totalWorkingHours: number;
  records: AttendanceRecordDto[];
}

export interface MarkAttendanceRequest {
  employeeId: string;
  attendanceDate: string;
  status: 1 | 2 | 3;
  checkInTime: string | null;
  checkOutTime: string | null;
  remarks: string | null;
}
