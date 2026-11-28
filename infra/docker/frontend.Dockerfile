FROM node:22-alpine AS builder

WORKDIR /app/frontend
COPY frontend/ ./
RUN node tools/build.mjs

FROM nginx:1.27-alpine AS runtime

COPY infra/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/frontend/index.html /usr/share/nginx/html/index.html

EXPOSE 80
