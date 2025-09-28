import {
  CanActivate,
  ExecutionContext,
  Injectable,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { RateLimiterRedis } from 'rate-limiter-flexible';
import { RedisService } from '../redis/redis.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class RateLimitGuard implements CanActivate {
  private limiter: RateLimiterRedis;

  constructor(
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {
    const points = parseInt(
      this.config.get<string>('RATE_POINTS') ?? '100',
      10,
    );
    const duration = parseInt(
      this.config.get<string>('RATE_DURATION') ?? '60',
      10,
    );
    this.limiter = new RateLimiterRedis({
      storeClient: this.redis.getClient() as any,
      keyPrefix: 'rate',
      points,
      duration,
      inMemoryBlockOnConsumed: 0,
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const ip =
      req.ip ||
      req.headers['x-forwarded-for'] ||
      req.connection.remoteAddress ||
      'unknown';
    try {
      await this.limiter.consume(String(ip));
      return true;
    } catch {
      throw new HttpException(
        'Too many requests',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
