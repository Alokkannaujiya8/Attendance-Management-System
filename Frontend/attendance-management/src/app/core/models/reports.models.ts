import { AttendanceRecordDto } from './attendance.models';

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
