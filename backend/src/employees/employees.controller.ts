import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { PaginationDto } from './dto/pagination.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { EmployeesService } from './employees.service';

@UseGuards(JwtAuthGuard)
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Post()
  create(
    @Body() dto: CreateEmployeeDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    return this.employeesService.create(dto, req.user);
  }

  @Get()
  findAll(
    @Req() req: Request & { user: AuthenticatedUser },
    @Query() pagination: PaginationDto,
  ) {
    return this.employeesService.findAll(req.user, pagination);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    return this.employeesService.update(id, dto, req.user);
  }

  @Get(':id/appointments')
  findAppointments(@Param('id') id: string) {
    return this.employeesService.findAppointments(id);
  }
}
