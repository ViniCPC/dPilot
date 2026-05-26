import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateClinicDto } from './dto/create-clinic.dto';
import { CreateSlotDto } from './dto/create-slot.dto';
import { ClinicsService } from './clinics.service';

@UseGuards(JwtAuthGuard)
@Controller('clinics')
export class ClinicsController {
  constructor(private readonly clinicsService: ClinicsService) {}

  @Post()
  create(@Body() dto: CreateClinicDto) {
    return this.clinicsService.create(dto);
  }

  @Get()
  findAll(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.clinicsService.findAll(req.user);
  }

  @Get(':id/slots')
  findSlots(@Param('id') id: string, @Query('date') date?: string) {
    return this.clinicsService.findSlots(id, date);
  }

  @Post(':id/slots')
  createSlot(@Param('id') id: string, @Body() dto: CreateSlotDto) {
    return this.clinicsService.createSlot(id, dto);
  }
}
