FROM node:22-alpine AS builder

WORKDIR /app/frontend
COPY frontend/ ./
RUN node tools/build.mjs

FROM nginx:1.27-alpine AS runtime

COPY infra/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/frontend/index.html /usr/share/nginx/html/index.html
COPY --from=builder /app/frontend/auth.html /usr/share/nginx/html/auth.html
COPY --from=builder /app/frontend/scripts/auth-client.js /usr/share/nginx/html/auth-client.js
COPY --from=builder /app/frontend/scripts/auth-page.js /usr/share/nginx/html/auth-page.js

EXPOSE 80
