# Pishbin — Production Deployment

This document covers production deployment: environment variables, Docker, database migrations, CORS, health checks, and optional monitoring.

## Environment variables

### Backend (API)

| Variable | Description | Production |
|----------|-------------|------------|
| `DATABASE_URL` | PostgreSQL connection string | Use managed Postgres (e.g. Supabase, Railway, Neon). |
| `SECRET_KEY` | JWT signing key | Generate a long random string; never use the default. |
| `DEBUG` | Enable debug mode | Set to `false`. |
| `AUTO_CREATE_DB` | Create tables on startup | Set to `false`; use migrations instead. |
| `CORS_ORIGINS` | Allowed frontend origins | Comma-separated, e.g. `https://yourapp.vercel.app,https://www.yourapp.com`. |

Copy `backend/.env.example` to `backend/.env` and set values. In production, use your platform’s secret management (e.g. Vercel env, Railway variables).

### Frontend

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Backend API base URL, e.g. `https://api.yourapp.com/api/v1`. |

## Database migrations

Do **not** rely on `AUTO_CREATE_DB` in production. Use Alembic:

```bash
cd backend
# Set DATABASE_URL to production DB
alembic upgrade head
```

To create a new migration after model changes:

```bash
alembic revision --autogenerate -m "description"
alembic upgrade head
```

## Docker

The stack is `postgres` + `backend` (FastAPI) + `frontend` (Next.js standalone), with nginx added in production.

- **Development:** `docker compose up -d --build`
  `docker-compose.override.yml` is loaded automatically and adds host ports (`5433`, `8000`, `3000`), the `./backend:/app` source mount, and `--reload`.
- **Production:** explicit `-f` files disable the dev override:

  ```bash
  cp .env.example .env   # fill in SECRET_KEY, POSTGRES_PASSWORD, CORS_ORIGINS, NEXT_PUBLIC_API_URL
  docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
  ```

  This publishes only nginx on port 80, runs the backend with 2 workers, and applies migrations automatically.

### Build-time frontend variables

`NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_APP_ENV` are inlined into the browser bundle by Next.js. They are passed as Docker **build args**, not runtime environment variables — rebuild the frontend image after changing them:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml build frontend
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Migrations in containers

The backend entrypoint runs `alembic upgrade head` when `RUN_MIGRATIONS=true` (set in the production override) and then starts uvicorn. Development uses `AUTO_CREATE_DB=true` instead. To run migrations manually:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm backend alembic upgrade head
```

### Optional Prisma demo database

The frontend contains a demo route (`/api/prisma-mock`) backed by Prisma. Postgres creates a separate `pishbin_prisma` database on first initialization so its tables never collide with the FastAPI schema. Create the demo tables once with:

```bash
docker compose --profile prisma run --rm prisma-setup
```

The main application does not depend on this database.

### Health checks

- `postgres`: `pg_isready`
- `backend`: `GET /health`
- `frontend`: HTTP request to `/` from inside the container

nginx starts only after the backend and frontend report healthy.

### Image hygiene

`backend/.dockerignore` and `frontend/.dockerignore` keep virtualenvs, `node_modules`, `.next`, tests, and local env files out of the build context. Both images run as non-root users.

### Package registries during Docker builds

The backend image installs dependencies with `pip` and the frontend image runs
`npm ci`. Both builds try the official registry first and then fall back to a
public mirror automatically:

- pip: `https://pypi.org/simple`, then `https://mirror-pypi.runflare.com/simple`
- npm: `https://registry.npmjs.org`, then `https://mirror-npm.runflare.com`

This keeps `docker compose up -d --build` working on networks where `pypi.org`
is unreachable (common in Iran, behind restricted VPNs or proxies). Each index
is tried in order and the build moves to the next one as soon as an attempt
fails. npm packages are still verified against the integrity hashes in
`package-lock.json`; Python packages are verified over TLS by pip.

If `pip` fails with `No matching distribution found` even though
`requirements.txt` is valid, the container could not reach either index. Check
connectivity from the same base image:

```bash
docker run --rm python:3.11-slim \
  python -c "import urllib.request; print(urllib.request.urlopen('https://pypi.org/simple/fastapi/', timeout=15).status)"
```

To use your own mirror (or an internal one) instead of the built-in order, set
these in the root `.env` or export them before building:

```bash
PIP_INDEX_URL=https://your-trusted-mirror.example/simple   # tried first
PIP_FALLBACK_INDEX_URLS=https://your-trusted-mirror.example/simple   # replaces the built-in fallback
# Only needed when the mirror uses HTTP or a self-signed certificate:
PIP_TRUSTED_HOST=your-trusted-mirror.example

NPM_REGISTRY=https://registry.example.com
NPM_FALLBACK_REGISTRIES=https://registry.example.com
```

Then rebuild:

```bash
docker compose build backend
docker compose up -d
```

Setting `PIP_INDEX_URL` alone tries your mirror first and only falls back to the
public mirror if it fails. Setting `PIP_FALLBACK_INDEX_URLS` and
`NPM_FALLBACK_REGISTRIES` to the same internal registry avoids any public mirror.
Do not use an untrusted mirror: it can serve modified packages.

### Base images, Docker Hub and the "no match for platform" error

Both Dockerfiles take the base image from a build argument, and the Compose
files pass it through from `.env`:

| Service | Argument | Default |
| --- | --- | --- |
| backend | `PYTHON_IMAGE` | `python:3.11-slim` |
| frontend (all stages) | `NODE_IMAGE` | `node:20-alpine` |
| postgres | `POSTGRES_IMAGE` | `postgres:15` |
| nginx (prod) | `NGINX_IMAGE` | `nginx:alpine` |

The frontend Dockerfile also no longer starts with `# syntax=docker/dockerfile:1`,
so BuildKit does not need to pull an extra BuildKit frontend image from Docker
Hub before building.

If pulling images is slow or blocked, first make sure your checkout is current
(the registry fallbacks and configurable base images live in the latest `main`):

```bash
git -c http.version=HTTP/1.1 pull            # workaround for SSL timeouts on some networks
git log --oneline -5                          # confirm the recent docker fixes are present
```

If `git pull` fails with `SSL connection timeout` or `unable to access`, do not
run `docker compose up --build` on the old checkout: the build files there may
predate the mirror fallbacks. Fix network/DNS/proxy access to GitHub first, or
pull through SSH, then rebuild.

`failed to resolve source metadata ... no match for platform in manifest: not
found` is usually not a Dockerfile bug. It means the registry/proxy answered the
manifest request with something that has no image for your platform (commonly a
proxy or ISP interception, a stale mirror, or an arm64/amd64 mismatch). Check it
in this order:

```bash
docker info --format '{{.OSType}}/{{.Architecture}}'   # what platform Docker asks for
docker pull python:3.11-slim                           # does the base image pull at all?
docker run --rm python:3.11-slim python -V             # does the pulled image start?
```

- If the pull itself fails, the problem is Docker Hub access. Switch DNS/VPN or
  point the arguments at a trusted mirror you have verified:

  ```bash
  PYTHON_IMAGE=your-trusted-registry.example/library/python:3.11-slim
  NODE_IMAGE=your-trusted-registry.example/library/node:20-alpine
  POSTGRES_IMAGE=your-trusted-registry.example/library/postgres:15
  ```

  Put these in `.env` (Compose reads it automatically) and run
  `docker compose pull postgres && docker compose up -d --build`. Well-known
  public mirrors such as `mirror.gcr.io/library/...` or regional mirrors also
  use the `/library/<name>` prefix; only use mirrors you trust.
- If your machine is Apple Silicon or another arm64 host and a mirror only has
  amd64 images, either use a mirror with multi-arch images or build for amd64:
  `DOCKER_DEFAULT_PLATFORM=linux/amd64 docker compose up -d --build`.
- If the pull works but the build still fails resolving metadata, restart Docker
  Desktop / the daemon (a broken BuildKit cache or proxy setting can keep
  returning the old error), then run `docker compose build --no-cache backend`.


## Health check

The API exposes a health endpoint for load balancers and monitoring:

- **GET** `/health` → `200` with `{"status":"healthy"}`.

Use this in Docker `healthcheck`, Kubernetes liveness/readiness, or your hosting provider’s health URL.

## CORS

Set `CORS_ORIGINS` to the exact origin(s) of your frontend (e.g. Vercel deployment URL). Multiple origins: comma-separated, no spaces, or as a JSON array depending on your env parsing.

## Frontend deployment (e.g. Vercel)

1. Connect the repo to Vercel.
2. Set **Root Directory** to `frontend`.
3. Set `NEXT_PUBLIC_API_URL` to your backend API base (e.g. `https://your-api.railway.app/api/v1`).
4. Deploy.

## Backend deployment (e.g. Railway, Render, Fly.io)

1. Set root to `backend` or point build to `backend/Dockerfile`.
2. Add a PostgreSQL service and set `DATABASE_URL`.
3. Set `SECRET_KEY` and `CORS_ORIGINS`.
4. Set start command to `uvicorn app.main:app --host 0.0.0.0 --port $PORT` (use `$PORT` if the platform provides it).
5. Run migrations in a release step or manually once.

## Logging and monitoring

- The backend uses Python `logging`; level is driven by `DEBUG`.
- For production, consider shipping logs to a provider (e.g. Datadog, Logtail, or your platform’s logging).
- Optional: add Prometheus metrics and a `/metrics` endpoint; then use Grafana or your provider’s dashboard.

## Checklist

- [ ] Strong `SECRET_KEY` set; `DEBUG=false`.
- [ ] Production `DATABASE_URL`; migrations run (`alembic upgrade head`, automatic via `RUN_MIGRATIONS=true`).
- [ ] `CORS_ORIGINS` set to frontend origin(s).
- [ ] Health check configured (`/health`).
- [ ] Frontend `NEXT_PUBLIC_API_URL` points to backend API and the image was rebuilt after changing it.
- [ ] `.env` is not committed; only `.env.example` is tracked.
