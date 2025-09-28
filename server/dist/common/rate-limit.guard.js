"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimitGuard = void 0;
const common_1 = require("@nestjs/common");
const rate_limiter_flexible_1 = require("rate-limiter-flexible");
const redis_service_1 = require("../redis/redis.service");
const config_1 = require("@nestjs/config");
let RateLimitGuard = class RateLimitGuard {
    redis;
    config;
    limiter;
    constructor(redis, config) {
        this.redis = redis;
        this.config = config;
        const points = parseInt(this.config.get('RATE_POINTS') ?? '100', 10);
        const duration = parseInt(this.config.get('RATE_DURATION') ?? '60', 10);
        this.limiter = new rate_limiter_flexible_1.RateLimiterRedis({
            storeClient: this.redis.getClient(),
            keyPrefix: 'rate',
            points,
            duration,
            inMemoryBlockOnConsumed: 0,
        });
    }
    async canActivate(context) {
        const req = context.switchToHttp().getRequest();
        const ip = req.ip ||
            req.headers['x-forwarded-for'] ||
            req.connection.remoteAddress ||
            'unknown';
        try {
            await this.limiter.consume(String(ip));
            return true;
        }
        catch {
            throw new common_1.HttpException('Too many requests', common_1.HttpStatus.TOO_MANY_REQUESTS);
        }
    }
};
exports.RateLimitGuard = RateLimitGuard;
exports.RateLimitGuard = RateLimitGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [redis_service_1.RedisService,
        config_1.ConfigService])
], RateLimitGuard);
//# sourceMappingURL=rate-limit.guard.js.map