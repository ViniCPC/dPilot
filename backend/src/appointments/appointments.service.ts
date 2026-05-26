import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { Prisma } from '../../generated/prisma/client';
import { AppointmentStatus, UserRole } from '../../generated/prisma/enums';
import type { AuthenticatedUser } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { ListAppointmentsQueryDto } from './dto/list-appointments-query.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  findAll(query: ListAppointmentsQueryDto, requester: AuthenticatedUser) {
    const where: Prisma.AppointmentWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.employeeId) {
      where.employeeId = query.employeeId;
    }

    if (requester.role !== UserRole.SUPER_ADMIN) {
      if (!requester.companyId) return Promise.resolve([]);
      where.employee = { companyId: requester.companyId };
    }

    return this.prisma.appointment.findMany({
      where,
      include: { employee: true, clinic: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStatus(
    id: string,
    dto: UpdateAppointmentStatusDto,
    requester: AuthenticatedUser,
  ) {
    const existingAppointment = await this.prisma.appointment.findUnique({
      where: { id },
      select: {
        employee: {
          select: { companyId: true },
        },
      },
    });

    if (!existingAppointment) {
      throw new NotFoundException('Appointment not found');
    }

    if (
      requester.role !== UserRole.SUPER_ADMIN &&
      (!requester.companyId ||
        existingAppointment.employee.companyId !== requester.companyId)
    ) {
      throw new ForbiddenException('Access denied');
    }

    let appointment;
    try {
      appointment = await this.prisma.appointment.update({
        where: { id },
        data: { status: dto.status },
        include: { employee: true, clinic: true },
      });
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'P2025') {
        throw new NotFoundException('Appointment not found');
      }
      throw error;
    }

    if (dto.status === AppointmentStatus.CONFIRMED) {
      this.eventEmitter.emit('appointment.confirmed', appointment);
    }

    return appointment;
  }
}
