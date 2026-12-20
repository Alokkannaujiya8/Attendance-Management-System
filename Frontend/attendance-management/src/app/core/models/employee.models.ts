export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface ShiftDto {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  isActive: boolean;
  createdAt: string;
}

export interface SaveShiftRequest {
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  isActive?: boolean;
}

export interface HolidayDto {
  id: string;
  name: string;
  holidayDate: string;
  description: string;
  isOptional: boolean;
}

export interface CreateHolidayRequest {
  name: string;
  holidayDate: string;
  description: string;
  isOptional: boolean;
}

export interface EmployeeDto {
  id: string;
  userId: string | null;
  shiftId: string | null;
  shiftName: string | null;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  dateOfJoining: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
}

export interface CreateEmployeeRequest {
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  dateOfJoining: string;
  shiftId: string | null;
  initialPassword?: string | null;
  loginRole?: 'Admin' | 'HR' | 'Employee' | null;
}

export interface UpdateEmployeeRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  dateOfJoining: string;
  shiftId: string | null;
  isActive: boolean;
}
