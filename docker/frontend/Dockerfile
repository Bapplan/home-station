# ─────────────────────────────────────────────
# Frontend dev image — Node 22-alpine with Vite hot-reload behind compose.
# Deps are installed in their own layer for fast rebuilds on source changes.
# ─────────────────────────────────────────────
FROM node:22-alpine

WORKDIR /app

# ─────────────────────────────────────────────
# Dependency layer — copy manifests only so this layer is cached unless
# package.json / package-lock.json change.
# ─────────────────────────────────────────────
COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps

# ─────────────────────────────────────────────
# Application source — copied after deps for optimal layer caching.
# ─────────────────────────────────────────────
COPY . .

EXPOSE 5173

# --host exposes the Vite dev server on all interfaces so compose port-mapping works.
CMD ["npm", "run", "dev", "--", "--host"]
