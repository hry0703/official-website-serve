import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CompanyService } from './company.service';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/error.schema';

class UpdateCompanyDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  description?: string | null;
}

@ApiTags('Company')
@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Get('profile')
  @ApiOperation({ summary: '获取公司信息' })
  @ApiOkResponse({ description: '返回公司资料' })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  async getProfile() {
    return this.companyService.getProfile();
  }

  @UseGuards(AuthGuard('jwt'))
  @Put('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: '更新公司信息（需 JWT）' })
  @ApiBody({
    schema: {
      properties: { name: { type: 'string' }, description: { type: 'string' } },
      required: ['name'],
    },
  })
  @ApiOkResponse({ description: '返回更新后的公司资料' })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  async updateProfile(@Body() dto: UpdateCompanyDto) {
    return this.companyService.updateProfile(dto.name, dto.description);
  }
}
