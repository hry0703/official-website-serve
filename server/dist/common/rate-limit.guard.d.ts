import { CanActivate, ExecutionContext } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { ConfigService } from '@nestjs/config';
export declare class RateLimitGuard implements CanActivate {
    private readonly redis;
    private readonly config;
    private limiter;
    constructor(redis: RedisService, config: ConfigService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
