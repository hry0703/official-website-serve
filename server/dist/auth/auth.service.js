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
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const users_service_1 = require("../users/users.service");
const redis_service_1 = require("../redis/redis.service");
const crypto_1 = require("crypto");
const config_1 = require("@nestjs/config");
let AuthService = class AuthService {
    usersService;
    jwtService;
    redisService;
    config;
    constructor(usersService, jwtService, redisService, config) {
        this.usersService = usersService;
        this.jwtService = jwtService;
        this.redisService = redisService;
        this.config = config;
    }
    async register(email, password, name) {
        const user = await this.usersService.createUser(email, password, name);
        return { id: user.id, email: user.email, name: user.name };
    }
    async login(email, password) {
        const user = await this.usersService.validateUser(email, password);
        if (!user)
            throw new common_1.UnauthorizedException('Invalid credentials');
        const payload = { sub: user.id, email: user.email };
        const accessToken = await this.jwtService.signAsync(payload);
        const refreshToken = await this.issueRefreshToken(user.id);
        return { accessToken, refreshToken };
    }
    async issueRefreshToken(userId) {
        const token = (0, crypto_1.randomUUID)();
        const ttlSeconds = parseInt(this.config.get('REFRESH_TTL') ?? '604800', 10);
        await this.redisService
            .getClient()
            .setex(this.refreshKey(token), ttlSeconds, String(userId));
        return token;
    }
    refreshKey(token) {
        return `refresh:${token}`;
    }
    async refresh(refreshToken) {
        const userId = await this.redisService
            .getClient()
            .get(this.refreshKey(refreshToken));
        if (!userId)
            throw new common_1.UnauthorizedException('Invalid refresh token');
        const id = Number(userId);
        const user = await this.usersService.findById(id);
        if (!user)
            throw new common_1.UnauthorizedException('User not found');
        const accessToken = await this.jwtService.signAsync({
            sub: id,
            email: user.email,
        });
        return { accessToken };
    }
    async logout(refreshToken, accessToken) {
        await this.redisService.getClient().del(this.refreshKey(refreshToken));
        if (accessToken) {
            const ttl = 60 * 60;
            await this.redisService
                .getClient()
                .setex(`blacklist:access:${accessToken}`, ttl, '1');
        }
        return { success: true };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [users_service_1.UsersService,
        jwt_1.JwtService,
        redis_service_1.RedisService,
        config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map