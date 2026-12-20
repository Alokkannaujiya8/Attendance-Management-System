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
