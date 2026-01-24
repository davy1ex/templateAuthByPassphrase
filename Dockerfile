FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY backend/prisma ./backend/prisma
RUN npx prisma --schema backend/prisma/schema.prisma generate

FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV SERVE_CLIENT=true
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/frontend/dist ./frontend/dist
COPY --from=build /app/backend/dist ./backend/dist
COPY --from=build /app/backend/prisma ./backend/prisma
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/tsconfig.json ./tsconfig.json
COPY --from=build /app/backend/tsconfig.node.json ./backend/tsconfig.node.json
COPY --from=build /app/backend/tsconfig.server.json ./backend/tsconfig.server.json
COPY --from=build /app/backend/tsconfig.server.build.json ./backend/tsconfig.server.build.json
COPY --from=build /app/env.example ./env.example
COPY backend/docker/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
EXPOSE 5174
ENTRYPOINT ["/entrypoint.sh"]
