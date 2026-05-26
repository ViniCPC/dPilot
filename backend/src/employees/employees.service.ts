import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EmployeeStatus, UserRole } from '../../generated/prisma/enums';
import type { AuthenticatedUser } from '../auth/auth.service';
import { CompaniesService } from '../companies/companies.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { PaginationDto } from './dto/pagination.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly companiesService: CompaniesService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreateEmployeeDto, requester: AuthenticatedUser) {
    const companyId =
      requester.role === UserRole.SUPER_ADMIN
        ? dto.companyId
        : requester.companyId;

    if (!companyId) {
      throw new ForbiddenException('User is not associated with a company');
    }

    await this.companiesService.findOne(companyId);

    const status = dto.status ?? EmployeeStatus.ONBOARDING;
    const employee = await this.prisma.employee.create({
      data: {
        name: dto.name,
        phone: dto.phone,
        role: dto.role,
        email: dto.email,
        department: dto.department,
        companyId,
        status,
      },
    });

    if (status === EmployeeStatus.ONBOARDING) {
      this.eventEmitter.emit('employee.onboarded', employee);
    }

    return employee;
  }

  findAll(requester: AuthenticatedUser, pagination: PaginationDto) {
    const skip = (pagination.page - 1) * pagination.limit;
    const take = pagination.limit;

    if (requester.role === UserRole.SUPER_ADMIN) {
      return this.prisma.employee.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      });
    }
    if (!requester.companyId) return Promise.resolve([]);
    return this.prisma.employee.findMany({
      where: { companyId: requester.companyId },
      skip,
      take,
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(
    id: string,
    dto: UpdateEmployeeDto,
    requester: AuthenticatedUser,
  ) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      select: { companyId: true },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (
      requester.role !== UserRole.SUPER_ADMIN &&
      (!requester.companyId || employee.companyId !== requester.companyId)
    ) {
      throw new ForbiddenException('Access denied');
    }

    const companyId =
      requester.role === UserRole.SUPER_ADMIN && dto.companyId
        ? dto.companyId
        : employee.companyId;

    if (dto.companyId) {
      await this.companiesService.findOne(companyId);
    }

    return this.prisma.employee.update({
      where: { id },
      data: {
        name: dto.name,
        phone: dto.phone,
        role: dto.role,
        email: dto.email,
        department: dto.department,
        status: dto.status,
        companyId,
      },
    });
  }

  findAppointments(employeeId: string) {
    return this.prisma.appointment.findMany({
      where: { employeeId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
