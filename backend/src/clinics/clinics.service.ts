import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { UserRole } from '../../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedUser } from '../auth/auth.service';
import { CreateClinicDto } from './dto/create-clinic.dto';
import { CreateSlotDto } from './dto/create-slot.dto';

@Injectable()
export class ClinicsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateClinicDto) {
    return this.prisma.clinic.create({
      data: dto,
    });
  }

  findAll(requester: AuthenticatedUser) {
    if (requester.role === UserRole.SUPER_ADMIN) {
      return this.prisma.clinic.findMany({ where: { active: true } });
    }
    if (!requester.companyId) return Promise.resolve([]);
    return this.prisma.clinic.findMany({
      where: {
        active: true,
        companies: { some: { companyId: requester.companyId } },
      },
    });
  }

  findSlots(clinicId: string, date?: string) {
    const where: Prisma.AvailabilitySlotWhereInput = {
      clinicId,
      available: true,
    };

    if (date) {
      const startsAt = new Date(date);

      if (Number.isNaN(startsAt.getTime())) {
        throw new BadRequestException('Invalid date');
      }

      const endsAt = new Date(startsAt);
      endsAt.setUTCDate(endsAt.getUTCDate() + 1);

      where.startsAt = {
        gte: startsAt,
        lt: endsAt,
      };
    }

    return this.prisma.availabilitySlot.findMany({
      where,
      orderBy: { startsAt: 'asc' },
    });
  }

  async createSlot(clinicId: string, dto: CreateSlotDto) {
    const clinic = await this.prisma.clinic.findUnique({
      where: { id: clinicId },
    });

    if (!clinic) {
      throw new NotFoundException('Clinic not found');
    }

    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);

    if (startsAt >= endsAt) {
      throw new BadRequestException('endsAt must be after startsAt');
    }

    return this.prisma.availabilitySlot.create({
      data: {
        clinicId,
        startsAt,
        endsAt,
      },
    });
  }
}
