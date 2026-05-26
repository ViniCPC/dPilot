import { Module } from '@nestjs/common';
import { ClinicsModule } from '../clinics/clinics.module';
import { EmployeesModule } from '../employees/employees.module';
import { PrismaModule } from '../prisma/prisma.module';
import { AgentService } from './agent.service';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';

@Module({
  imports: [PrismaModule, EmployeesModule, ClinicsModule],
  controllers: [AppointmentsController],
  providers: [AppointmentsService, AgentService],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
