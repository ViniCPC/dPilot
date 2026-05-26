import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type { Employee } from '../../generated/prisma/client';
import { AppointmentStatus } from '../../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);

  constructor(private readonly prisma: PrismaService) {}

  @OnEvent('employee.onboarded')
  async handleEmployeeOnboarded(employee: Employee) {
    try {
      const appointment = await this.prisma.appointment.create({
        data: {
          employeeId: employee.id,
          status: AppointmentStatus.PENDING,
        },
      });

      this.logger.log(
        `employee.onboarded received for employee ${employee.id}; appointment ${appointment.id} created`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to start onboarding appointment flow for employee ${employee.id}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
