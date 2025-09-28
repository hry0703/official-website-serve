import { PrismaService } from '../prisma/prisma.service';
export declare class CompanyService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getProfile(): Promise<{
        id: number;
        name: string;
        updatedAt: Date;
        description: string | null;
    }>;
    updateProfile(name: string, description?: string | null): Promise<{
        id: number;
        name: string;
        updatedAt: Date;
        description: string | null;
    }>;
}
