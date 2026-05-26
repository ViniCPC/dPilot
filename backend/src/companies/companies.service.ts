import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.service';
import { UserRole } from '../../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCompanyDto } from './dto/create-company.dto';

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateCompanyDto) {
    return this.prisma.company.create({
      data: dto,
    });
  }

  findAll(requester: AuthenticatedUser) {
    if (requester.role !== UserRole.SUPER_ADMIN) {
      if (!requester.companyId) return Promise.resolve([]);
      return this.prisma.company.findMany({
        where: { id: requester.companyId, active: true },
        orderBy: { createdAt: 'desc' },
      });
    }

    return this.prisma.company.findMany({
      where: { active: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const company = await this.prisma.company.findFirst({
      where: { id, active: true },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    return company;
  }
}
