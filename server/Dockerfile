# syntax=docker/dockerfile:1

FROM node:22-slim AS build
WORKDIR /app

# 1) 安装依赖
COPY package*.json ./
RUN npm ci

# 2) 拷贝源代码与 Prisma schema 并生成客户端
COPY tsconfig*.json ./
COPY prisma ./prisma
COPY src ./src

# 生成 Prisma Client（不要求连接数据库，但需要一个可解析的 URL）
ENV DATABASE_URL="mysql://user:password@localhost:3306/company"
RUN npx prisma generate

# 3) 构建 Nest（输出到 dist）
RUN npm run build && npm prune --omit=dev

FROM node:22-slim AS production
WORKDIR /app
ENV NODE_ENV=production

# 仅复制运行所需文件
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY package*.json ./

EXPOSE 3000
CMD ["node", "dist/main.js"]


