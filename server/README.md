## 企业官网后端（NestJS + MySQL + Prisma + Redis）

本项目是企业官网后端示例，提供用户注册/登录与公司介绍接口。

### 技术栈
- NestJS 11（TypeScript）
- MySQL + Prisma ORM
- JWT 认证（Passport）
- Redis（可用于会话、缓存、限流扩展）
- class-validator 全局校验

### 目录结构（关键部分）
```
src/
  auth/
    auth.controller.ts
    auth.module.ts
    auth.service.ts
    jwt.strategy.ts
  company/
    company.controller.ts
    company.module.ts
    company.service.ts
  prisma/
    prisma.module.ts
    prisma.service.ts
  redis/
    redis.module.ts
    redis.service.ts
  users/
    users.module.ts
    users.service.ts
  app.module.ts
  main.ts
prisma/
  schema.prisma
```

### 一、创建与初始化（已完成的步骤回放）
1) 使用 Nest CLI 创建项目
```bash
npx @nestjs/cli new server --package-manager npm --skip-git --strict
```

2) 安装依赖
```bash
cd server
npm i @nestjs/config @nestjs/jwt @nestjs/passport passport passport-jwt bcrypt prisma @prisma/client ioredis class-validator class-transformer
npm i -D @types/bcrypt @types/passport-jwt
```

3) 初始化 Prisma（MySQL）
```bash
npx prisma init --datasource-provider mysql
```

4) 建模（`prisma/schema.prisma`）
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model User {
  id           Int      @id @default(autoincrement())
  email        String   @unique @db.VarChar(255)
  passwordHash String   @db.VarChar(255)
  name         String?  @db.VarChar(255)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}

model CompanyProfile {
  id          Int      @id @default(1)
  name        String   @db.VarChar(255)
  description String?  @db.Text
  updatedAt   DateTime @updatedAt
  @@map("company_profile")
}
```

5) 生成 Prisma Client 与迁移
```bash
npx prisma generate
npx prisma migrate dev --name init
```

### 二、环境变量与配置
复制示例环境变量并按需修改：
```bash
cp .env.example .env
# 多环境示例：
cp .env.development.example .env.development
cp .env.staging.example .env.staging
cp .env.production.example .env.production
```

`.env.example` 内容：
```bash
NODE_ENV=development
PORT=3000

# MySQL（请替换 user/password/company 为你的配置）
DATABASE_URL="mysql://user:password@localhost:3306/company"

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=change_me
JWT_EXPIRES_IN=3600s

# Refresh Token TTL（秒）
REFRESH_TTL=604800

# 限流配置（可选）
RATE_POINTS=100
RATE_DURATION=60
```

全局配置加载：`app.module.ts` 使用 `ConfigModule.forRoot({ isGlobal: true })`。全局校验在 `main.ts` 启用 `ValidationPipe`。

多环境加载顺序（前者优先）：
1) `.env.${NODE_ENV}.local`
2) `.env.${NODE_ENV}`
3) `.env.local`
4) `.env`
默认 `NODE_ENV=development`。

### 常用命令（速查）
```bash
# 依赖安装
npm ci

# 生成 Prisma Client / 迁移
npx prisma generate
npx prisma migrate dev --name init         # 开发环境创建迁移并执行
npx prisma migrate deploy                  # 生产/容器中应用迁移

# 开发/构建/运行
npm run start:dev                          # 热重载开发
npm run build                              # 构建到 dist
npm run start:prod                         # 以 dist/main.js 运行

# 多环境（示例）
npm run start:dev:env                      # NODE_ENV=development
npm run start:staging                      # NODE_ENV=staging（需先 build）
npm run start:prod:env                     # NODE_ENV=production（需先 build）

# 多环境 .env 快速复制（二选一）
make -C server env-dev | env-staging | env-prod
cd server && npm run env:copy -- development|staging|production

# Docker（在仓库根目录）
docker compose up -d --build               # 启动 MySQL/Redis/Server
docker compose logs -f server              # 查看服务日志
docker compose exec server npx prisma migrate deploy
docker compose down                        # 停止并移除容器

# 测试（如需）
npm run test
npm run test:e2e
```

### 三、运行与脚本
```bash
# 开发模式
npm run start:dev

# 按环境启动
npm run start:dev:env   # NODE_ENV=development
npm run start:staging   # NODE_ENV=staging（需已构建）
npm run start:prod:env  # NODE_ENV=production（需已构建）

# 构建
npm run build

# 生产启动
npm run start:prod
```

### 四、Docker 一键启动
确保已安装 Docker 与 docker-compose：
```bash
# 首次启动（会构建镜像并启动 MySQL/Redis/Server）
docker compose up -d --build

# 查看日志
docker compose logs -f server

# 停止
docker compose down
```

默认服务：
- MySQL: `localhost:3306`，账号 `app`/`app`，库名 `company`
- Redis: `localhost:6379`
- Server: `http://localhost:3000`

容器内环境变量来自 `docker-compose.yml`：
```yaml
DATABASE_URL: mysql://app:app@db:3306/company
REDIS_URL: redis://redis:6379
JWT_SECRET: change_me
```

首次启动后，如需生成/应用数据库迁移：
```bash
docker compose exec server npx prisma migrate deploy
```

### 五、健康检查与 Swagger 文档
- 健康检查：`GET /health` 返回 `{ status: "ok" }`
- Swagger 文档：启动后访问 `http://localhost:3000/docs`

Swagger 使用 JWT：
1) 先调用 `POST /auth/login` 获取 `accessToken`
2) 打开 `/docs` 右上角 `Authorize`，在弹窗中填写：
```
Bearer <accessToken>
```
3) 之后调用受保护接口（如 `PUT /company/profile`）即可携带授权头

### 六、认证扩展：刷新与登出
- `POST /auth/login` → 返回 `{ accessToken, refreshToken }`
- `POST /auth/refresh` 请求体 `{ refreshToken }` → 返回新的 `{ accessToken }`
- `POST /auth/logout` 请求体 `{ refreshToken }` → 删除对应刷新令牌

刷新令牌存储在 Redis，默认有效期 7 天（可在代码中调整）。

### 七、CI/CD（Docker 镜像构建）
- **安全与限流**
  - 已接入 Helmet（安全头）与 CORS（允许跨域、携带凭证）
  - 全局异常过滤器：统一错误响应结构
  - 全局限流：基于 Redis 的 `RateLimitGuard`，默认 100 次/分钟/IP（`src/common/rate-limit.guard.ts`）

- 已提供 GitHub Actions：`.github/workflows/ci.yml`
- 在仓库设置中配置：
  - `Variables`: `DOCKERHUB_USERNAME`
  - `Secrets`: `DOCKERHUB_TOKEN`
- 推送到 `main` 分支后，将自动构建并推送镜像 `DOCKERHUB_USERNAME/company-server:latest`

### 四、API 说明
- 认证
  - POST `/auth/register`  请求体：`{ email, password, name? }`
  - POST `/auth/login`     请求体：`{ email, password }` → 返回 `{ accessToken }`

- 公司信息
  - GET `/company/profile`  获取公司介绍（无鉴权，首次会自动初始化）
  - PUT `/company/profile`  需 `Authorization: Bearer <token>`，请求体：`{ name, description? }`

### 五、模块说明（简述）
- `prisma`: `PrismaService` 负责数据库连接，模块导出供其他模块使用。
- `redis`: `RedisService` 通过 `REDIS_URL` 初始化 `ioredis` 客户端，已导出。
- `users`: `UsersService` 提供 `findByEmail`、`createUser`、`validateUser`（bcrypt 比对）。
- `auth`: `AuthService` 实现注册与登录，`JwtStrategy` 负责解析与校验 JWT；`AuthController` 提供 `/auth/register`、`/auth/login`。
- `company`: `CompanyService` 提供公司介绍 `getProfile`（upsert 初始化）与 `updateProfile`；`CompanyController` 暴露对应接口，更新接口受 `AuthGuard('jwt')` 保护。

### 六、常见问题（FAQ）
- Prisma 连接报错（P1000）
  - 确保 `.env` 中的 `DATABASE_URL` 账号、密码、库名正确，数据库已存在且可访问。
- Node 版本不兼容
  - 需要 Node >= 20（推荐 22）。使用 `nvm use 22` 或安装对应版本。
- 密钥管理
  - `JWT_SECRET` 必须改为安全值，生产环境建议通过密钥管理服务注入。

### 七、下一步可选扩展
- 刷新令牌（Refresh Token）与登出
- 角色权限（RBAC）
- 速率限制、IP 白名单
- 文件上传与对象存储（S3/OSS）
- Swagger 文档（`@nestjs/swagger`）

---
如需我继续为此项目接入 Swagger、编写 e2e 测试或 Docker 化，请告知你的环境与偏好。

 
