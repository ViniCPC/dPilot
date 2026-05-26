import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
} from 'class-validator';
import { ClinicIntegrationMode } from '../../../generated/prisma/enums';

export class CreateClinicDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsEnum(ClinicIntegrationMode)
  integrationMode!: ClinicIntegrationMode;

  @IsOptional()
  @IsUrl()
  apiUrl?: string;
}
