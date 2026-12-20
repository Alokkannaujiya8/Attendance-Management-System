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
