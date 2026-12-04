FROM oven/bun:1-alpine AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY src ./src
RUN bun run build

FROM oven/bun:1-alpine
WORKDIR /app
COPY --from=build /app/dist ./dist
RUN adduser -D devmate
ENV HOME=/home/devmate
USER devmate
ENTRYPOINT ["bun", "/app/dist/index.js"]
