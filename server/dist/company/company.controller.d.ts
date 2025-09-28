import { CompanyService } from './company.service';
declare class UpdateCompanyDto {
    name: string;
    description?: string | null;
}
export declare class CompanyController {
    private readonly companyService;
    constructor(companyService: CompanyService);
    getProfile(): Promise<{
        id: number;
        name: string;
        updatedAt: Date;
        description: string | null;
    }>;
    updateProfile(dto: UpdateCompanyDto): Promise<{
        id: number;
        name: string;
        updatedAt: Date;
        description: string | null;
    }>;
}
export {};
