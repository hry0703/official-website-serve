## 部署指南（NestJS + MySQL + Prisma + Redis）

本文档介绍三种常见部署方式：
- Docker Compose 一键部署（推荐）
- 纯 Docker（手动指定外部 MySQL/Redis）
- Systemd + Nginx（无需容器）

### 前置要求
- Node.js 22（仅非容器方式需要）
- Docker / docker compose（容器方式）
- MySQL 8.x、Redis 7.x
- 已准备域名与 DNS 解析（HTTPS 场景）

---

## 1) Docker Compose 部署（推荐）

仓库根目录已经提供 `docker-compose.yml`，包含 3 个服务：db、redis、server。

步骤：
```bash
cd /path/to/repo
docker compose up -d --build
```

默认端口：
- Server：`http://<host>:3000`
- MySQL：`<host>:3306`（账号 `app`/`app`，库 `company`）
- Redis：`<host>:6379`

数据库迁移：
```bash
docker compose exec server npx prisma migrate deploy
```

升级版本（拉取最新代码并重建镜像）：
```bash
git pull
docker compose build server
docker compose up -d server
docker compose exec server npx prisma migrate deploy
```

回滚（若有历史迁移策略）：
```bash
# 注意：Prisma 不直接支持自动 down 迁移，需在发布策略中保留回滚镜像
docker compose up -d --no-deps --build server:previous
```

日志查看：
```bash
docker compose logs -f server
```

---

## 2) 纯 Docker 运行

若你已有外部的 MySQL 与 Redis，可单独运行应用容器：
```bash
docker build -t company-server:latest ./server
docker run -d --name company-server \
  -e NODE_ENV=production \
  -e PORT=3000 \
  -e DATABASE_URL="mysql://USER:PASS@MYSQL_HOST:3306/company" \
  -e REDIS_URL="redis://REDIS_HOST:6379" \
  -e JWT_SECRET="your_secret" \
  -e JWT_EXPIRES_IN="3600s" \
  -p 3000:3000 \
  company-server:latest
```

首次启动后执行迁移：
```bash
docker exec -it company-server npx prisma migrate deploy
```

---

## 3) Systemd + Nginx（非容器）

适用于已有主机与运维标准，不使用容器。

### 3.1 安装与构建
```bash
# 安装 Node 22
nvm install 22 && nvm use 22

# 安装依赖并构建
cd /path/to/repo/server
npm ci
npx prisma generate
npm run build

# 启动（按环境）
NODE_ENV=staging node dist/main.js
NODE_ENV=production node dist/main.js
```

### 3.2 配置环境变量
复制 `.env.example` 为 `.env` 并填写实际值：
```bash
cp .env.example .env
```

多环境建议：
- 开发：`.env.development`、`.env.development.local`
- 预发/测试：`.env.staging`、`.env.staging.local`
- 生产：`.env.production`、`.env.production.local`
加载优先级：`.env.${NODE_ENV}.local` → `.env.${NODE_ENV}` → `.env.local` → `.env`

### 3.3 迁移数据库
```bash
npx prisma migrate deploy
```

### 3.4 Systemd 单元文件示例
`/etc/systemd/system/company-server.service`
```
[Unit]
Description=Company Server (NestJS)
After=network.target

[Service]
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=DATABASE_URL=mysql://user:password@127.0.0.1:3306/company
Environment=REDIS_URL=redis://127.0.0.1:6379
Environment=JWT_SECRET=change_me
Environment=JWT_EXPIRES_IN=3600s
WorkingDirectory=/opt/company/server
ExecStart=/usr/bin/node dist/main.js
Restart=on-failure
RestartSec=5
User=www-data
Group=www-data

[Install]
WantedBy=multi-user.target
```

启动与开机自启：
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now company-server
sudo systemctl status company-server -n 100
```

### 3.5 Nginx 反向代理与 HTTPS（Let’s Encrypt）
示例站点 `/etc/nginx/conf.d/company.conf`：
```
server {
    listen 80;
    server_name example.com;

    location / {
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_pass http://127.0.0.1:3000;
    }
}
```

签发证书（以 Certbot 为例）：
```bash
sudo certbot --nginx -d example.com
```

证书自动续期（每日）：
```bash
sudo crontab -e
0 3 * * * /usr/bin/certbot renew --quiet
```

---

## 4) 数据库迁移、备份与回滚建议
- 迁移执行：生产环境使用 `npx prisma migrate deploy`
- 备份：MySQL 使用 `mysqldump` 或云厂商备份；Redis 使用 RDB/AOF 或持久化服务
- 回滚：保持上一个已知可用镜像与代码版本；如需变更回退，建议使用前置影子表或手工回退脚本

---

## 5) 运行与健康检查
- 运行状况：`GET /health` 返回 `{ status: "ok" }`
- 应用日志：`docker compose logs -f server` 或 Systemd `journalctl -u company-server -f`
- 监控建议：使用 Nginx/ALB 健康检查 + 应用级指标（Prometheus/Grafana 可选）

### Swagger 文档
- 访问路径：`/docs`
- 反向代理下建议透传 `Authorization` 头，并根据需要开启基本认证保护 `/docs`（Nginx `auth_basic`）。

## 8) 安全与限流
- 已启用 Helmet 与 CORS（可根据域名收敛 CORS 的 `origin`）
- 全局异常过滤器提供统一错误结构，便于网关/前端处理
- 基于 Redis 的全局限流（默认 100 次/分钟/IP），可在 `RateLimitGuard` 中调整 points/duration
 - 也可通过环境变量配置：`RATE_POINTS`、`RATE_DURATION`

## 9) 常用命令（部署场景）
```bash
# 构建与运行（非容器）
cd server
npm ci && npm run build
NODE_ENV=production node dist/main.js

# 迁移
npx prisma migrate deploy

# Systemd
sudo systemctl daemon-reload
sudo systemctl enable --now company-server
sudo journalctl -u company-server -f

# Docker Compose（仓库根目录）
docker compose up -d --build
docker compose logs -f server
docker compose exec server npx prisma migrate deploy
docker compose down
```

## 7) CI/CD（GitHub Actions + Docker Hub）
工作流位于 `.github/workflows/ci.yml`，包含：
- Node 22 下的 Lint + Build
- 使用 buildx 构建镜像并（可选）推送到 Docker Hub

配置步骤：
1. 在 GitHub 仓库 Settings → Secrets and variables → Actions 中：
   - Variables: `DOCKERHUB_USERNAME`
   - Secrets: `DOCKERHUB_TOKEN`（Docker Hub 的 Access Token）
2. 推送到 `main` 分支后，自动构建并推送镜像 `DOCKERHUB_USERNAME/company-server:latest`

Nginx 保护 `/docs` 的示例：
```
server {
    listen 80;
    server_name example.com;

    location / {
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_pass http://127.0.0.1:3000;
    }

    location /docs/ {
        auth_basic "Restricted Docs";
        auth_basic_user_file /etc/nginx/.htpasswd; # 使用 htpasswd 生成

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_pass http://127.0.0.1:3000;
    }
}
```

生成 `.htpasswd`（以 Ubuntu 为例）：
```bash
sudo apt-get install apache2-utils -y
sudo htpasswd -cb /etc/nginx/.htpasswd admin strong_password
sudo nginx -t && sudo systemctl reload nginx
```

---

## 6) 安全与配置
- 确保更换 `JWT_SECRET` 为强随机值
- 限制 3000 端口仅内部可访问（对公网使用 Nginx/ALB 暴露 80/443）
- 数据库与 Redis 不建议直接暴露公网
- 使用防火墙与安全组限制来源 IP


