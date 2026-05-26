import { IsDateString } from 'class-validator';

export class CreateSlotDto {
  @IsDateString()
  startsAt!: string;

  @IsDateString()
  endsAt!: string;
}
