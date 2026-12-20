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
