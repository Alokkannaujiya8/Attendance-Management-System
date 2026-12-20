export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';

export interface LeaveRequestDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  reviewedByUserId: string | null;
  reviewedAt: string | null;
  reviewRemarks: string | null;
  createdAt: string;
}

export interface ApplyLeaveRequest {
  leaveType: 1 | 2 | 3 | 4;
  startDate: string;
  endDate: string;
  reason: string;
}
