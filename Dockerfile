FROM node:24.24.0-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS build
WORKDIR /app

ARG NEXT_PUBLIC_SITE_URL
RUN node -e 'const value = process.env.NEXT_PUBLIC_SITE_URL; \
  const url = URL.canParse(value) && new URL(value); \
  if (!url || !/^https?:$/.test(url.protocol) || url.origin !== value || \
      /(^|\.)localhost\.?$|^127\.|^\[::1\]$/.test(url.hostname)) { \
    console.error("NEXT_PUBLIC_SITE_URL is required. Use a public origin without a trailing slash, e.g. https://store.finalseries.app"); \
    process.exit(1); \
  }'

# Optional: a site whose accounts can sign in here. Empty turns sign-in off.
ARG NEXT_PUBLIC_ACCOUNT_URL=

COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY . .

# Next 16 defaults to CIRCLE_NODE_TOTAL minus one static generation workers.
# Limit both the Node heap per process and parallelism on the shared builder.
ENV NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS=--max-old-space-size=1536 \
    CIRCLE_NODE_TOTAL=2 \
    RAYON_NUM_THREADS=2
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.30.6-alpine-slim@sha256:5d8bb9437d74a600ec5dbf90c035451c724dc33eac8d3a71078f6f8612c345f6
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out/ /srv/www/
USER 101
RUN nginx -t
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
    CMD ["/usr/bin/wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/"]
