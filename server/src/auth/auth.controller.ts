import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/error.schema';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { AuthService } from './auth.service';

class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsOptional()
  @IsString()
  name?: string;
}

class LoginDto {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  password: string;
}

class RefreshDto {
  @IsNotEmpty()
  refreshToken: string;
}

class LogoutDto {
  @IsNotEmpty()
  refreshToken: string;

  // 可选：携带当前使用中的 accessToken，帮助服务端加入黑名单
  @IsOptional()
  @IsString()
  accessToken?: string;
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: '注册新用户' })
  @ApiBody({
    schema: {
      properties: {
        email: { type: 'string' },
        password: { type: 'string', minLength: 6 },
        name: { type: 'string' },
      },
      required: ['email', 'password'],
    },
  })
  @ApiOkResponse({ description: '返回用户的基本信息' })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto.email, dto.password, dto.name);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '用户登录' })
  @ApiBody({
    schema: {
      properties: { email: { type: 'string' }, password: { type: 'string' } },
      required: ['email', 'password'],
    },
  })
  @ApiOkResponse({ description: '返回 accessToken 与 refreshToken' })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '使用 refreshToken 换取新的 accessToken' })
  @ApiBody({
    schema: {
      properties: { refreshToken: { type: 'string' } },
      required: ['refreshToken'],
    },
  })
  @ApiOkResponse({ description: '返回新的 accessToken' })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  async refresh(@Body() dto: RefreshDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '登出并使 refreshToken 失效' })
  @ApiBody({
    schema: {
      properties: {
        refreshToken: { type: 'string' },
        accessToken: { type: 'string' },
      },
      required: ['refreshToken'],
    },
  })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  async logout(@Body() dto: LogoutDto) {
    return this.authService.logout(dto.refreshToken, dto.accessToken);
  }
}
