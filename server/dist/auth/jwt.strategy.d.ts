import { Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../redis/redis.service';
import { Request } from 'express';
declare const JwtStrategy_base: new (...args: [opt: import("passport-jwt").StrategyOptionsWithRequest] | [opt: import("passport-jwt").StrategyOptionsWithoutRequest]) => Strategy & {
    validate(...args: any[]): unknown;
};
export declare class JwtStrategy extends JwtStrategy_base {
    private readonly redis;
    constructor(config: ConfigService, redis: RedisService);
    validate(req: Request, payload: {
        sub: number;
        email: string;
    }): Promise<{
        userId: number;
        email: string;
    }>;
}
export {};
