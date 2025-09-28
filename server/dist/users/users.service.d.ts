import { PrismaService } from '../prisma/prisma.service';
export declare class UsersService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findByEmail(email: string): Promise<{
        id: number;
        email: string;
        passwordHash: string;
        name: string | null;
        createdAt: Date;
        updatedAt: Date;
    } | null>;
    findById(id: number): Promise<{
        id: number;
        email: string;
        passwordHash: string;
        name: string | null;
        createdAt: Date;
        updatedAt: Date;
    } | null>;
    createUser(email: string, password: string, name?: string): Promise<{
        id: number;
        email: string;
        passwordHash: string;
        name: string | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    validateUser(email: string, password: string): Promise<{
        id: number;
        email: string;
        passwordHash: string;
        name: string | null;
        createdAt: Date;
        updatedAt: Date;
    } | null>;
}
