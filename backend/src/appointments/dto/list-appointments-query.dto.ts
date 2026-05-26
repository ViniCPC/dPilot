import { IsEnum, IsOptional, IsString } from 'class-validator';
import { AppointmentStatus } from '../../../generated/prisma/enums';

export class ListAppointmentsQueryDto {
  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;

  @IsOptional()
  @IsString()
  employeeId?: string;
}
