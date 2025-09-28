import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { RedisService } from '../redis/redis.service';
import { ConfigService } from '@nestjs/config';
export declare class AuthService {
    private readonly usersService;
    private readonly jwtService;
    private readonly redisService;
    private readonly config;
    constructor(usersService: UsersService, jwtService: JwtService, redisService: RedisService, config: ConfigService);
    register(email: string, password: string, name?: string): Promise<{
        id: number;
        email: string;
        name: string | null;
    }>;
    login(email: string, password: string): Promise<{
        accessToken: string;
        refreshToken: `${string}-${string}-${string}-${string}-${string}`;
    }>;
    private issueRefreshToken;
    private refreshKey;
    refresh(refreshToken: string): Promise<{
        accessToken: string;
    }>;
    logout(refreshToken: string, accessToken?: string): Promise<{
        success: boolean;
    }>;
}
