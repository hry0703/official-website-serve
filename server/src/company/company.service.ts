import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CompanyService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile() {
    return this.prisma.companyProfile.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1, name: 'Your Company', description: null },
    });
  }

  async updateProfile(name: string, description?: string | null) {
    return this.prisma.companyProfile.update({
      where: { id: 1 },
      data: { name, description },
    });
  }
}
