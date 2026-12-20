import { AttendanceRecordDto } from './attendance.models';
import { HolidayDto } from './employee.models';

export interface AdminDashboardDto {
  date: string;
  totalEmployees: number;
  presentToday: number;
  absentToday: number;
  halfDayToday: number;
  onLeaveToday: number;
  lateToday: number;
  pendingLeaveRequests: number;
  attendancePercentage: number;
  upcomingHolidays: HolidayDto[];
}

export interface EmployeeDashboardDto {
  date: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  todayStatus: string;
  todayCheckIn: string | null;
  todayCheckOut: string | null;
  todayWorkingHours: number;
  monthPresentDays: number;
  monthHalfDays: number;
  monthAbsentDays: number;
  monthLateDays: number;
  monthTotalHours: number;
  pendingLeaveRequests: number;
  approvedLeavesThisYear: number;
  upcomingHolidays: HolidayDto[];
}

export interface AttendanceReportDto {
  title: string;
  fromDate: string;
  toDate: string;
  totalRecords: number;
  presentCount: number;
  absentCount: number;
  halfDayCount: number;
  onLeaveCount: number;
  lateCount: number;
  totalWorkingHours: number;
  records: AttendanceRecordDto[];
}
