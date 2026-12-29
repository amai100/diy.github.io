# syntax=docker/dockerfile:1

# ---- 1. Build the 3D site (Vite + TypeScript) ----
FROM node:24-bookworm-slim AS site-build
WORKDIR /app
COPY site/package.json site/package-lock.json ./site/
RUN cd site && npm ci --no-audit --no-fund
COPY site ./site
RUN cd site && npm run build

# ---- 2. Runtime: Node + SQLite + uploads on a persistent volume ----
FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4188 \
    DATA_DIR=/app/server/data
WORKDIR /app
COPY server/package.json server/package-lock.json ./server/
RUN cd server && npm ci --omit=dev --no-audit --no-fund
COPY server ./server
COPY --from=site-build /app/site/dist ./site/dist
RUN mkdir -p /app/server/data/uploads
VOLUME ["/app/server/data"]
EXPOSE 4188
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4188)+'/api/site-content').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
WORKDIR /app/server
CMD ["node", "index.mjs"]
