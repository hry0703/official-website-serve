import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { RedisService } from '../redis/redis.service';
import { randomUUID } from 'crypto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly redisService: RedisService,
    private readonly config: ConfigService,
  ) {}

  async register(email: string, password: string, name?: string) {
    const user = await this.usersService.createUser(email, password, name);
    return { id: user.id, email: user.email, name: user.name };
  }

  async login(email: string, password: string) {
    const user = await this.usersService.validateUser(email, password);
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const payload = { sub: user.id, email: user.email };
    const accessToken = await this.jwtService.signAsync(payload);
    const refreshToken = await this.issueRefreshToken(user.id);
    return { accessToken, refreshToken };
  }

  private async issueRefreshToken(userId: number) {
    const token = randomUUID();
    const ttlSeconds = parseInt(
      this.config.get<string>('REFRESH_TTL') ?? '604800',
      10,
    );
    await this.redisService
      .getClient()
      .setex(this.refreshKey(token), ttlSeconds, String(userId));
    return token;
  }

  private refreshKey(token: string) {
    return `refresh:${token}`;
  }

  async refresh(refreshToken: string) {
    const userId = await this.redisService
      .getClient()
      .get(this.refreshKey(refreshToken));
    if (!userId) throw new UnauthorizedException('Invalid refresh token');
    const id = Number(userId);
    const user = await this.usersService.findById(id);
    if (!user) throw new UnauthorizedException('User not found');
    const accessToken = await this.jwtService.signAsync({
      sub: id,
      email: user.email,
    });
    return { accessToken };
  }

  async logout(refreshToken: string, accessToken?: string) {
    await this.redisService.getClient().del(this.refreshKey(refreshToken));
    if (accessToken) {
      // 将 accessToken 加入黑名单，TTL 设为与其剩余有效期接近（此处简化设为 1 小时）
      const ttl = 60 * 60;
      await this.redisService
        .getClient()
        .setex(`blacklist:access:${accessToken}`, ttl, '1');
    }
    return { success: true };
  }
}
