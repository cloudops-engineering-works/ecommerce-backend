# ecommerce-backend

The [Vendure](https://vendure.io) 3.8 backend of the shop: the Shop and Admin
GraphQL APIs, the admin dashboard, and a worker for background jobs, on
PostgreSQL. It was split out of the `@vendure/create` monorepo; the
storefront lives in the `ecommerce-frontend` repository.

This repository builds one Docker image and hands its tag to the GitOps
repository. It never deploys to the cluster itself: Argo CD picks up the
change from the GitOps repository.

## One image, three commands

| Command | What it is | Port |
|---|---|---|
| `node dist/index.js` (the default) | The server: `/shop-api`, `/admin-api`, `/dashboard`, `/assets`, `/health` | 3000 |
| `node dist/index-worker.js` | The worker: runs the job queue (search index, emails, collection updates, scheduled tasks) | 3020, health only |
| `node dist/migration-runner.js` | Runs pending database migrations, then exits | none |

In Kubernetes these are a server Deployment, a worker Deployment and a
migration Job, all from the same image.

## How a change reaches the cluster

| Git branch          | GitHub Environment |
|---------------------|--------------------|
| `develop`, `staging` | Staging            |
| `main`, `prod`       | Production         |

On every push to one of these branches, `.github/workflows/ci-cd.yml`:

1. **Verifies** the code: type check, and a full build (dashboard and server).
2. **Picks the environment** from the branch name (table above).
3. **Checks the environment settings** and stops early if one is missing.
4. **Builds and pushes** the image to GHCR, tagged `<TAG_PREFIX>-<short commit SHA>`.
5. **Updates the GitOps repository**: sets `image.tag` in the environment's
   values file and pushes, retrying if the frontend pipeline pushed at the same time.

Pull requests into these branches run only step 1. Deploys to the same
environment run one at a time, so an older run cannot overwrite a newer tag.

### GitHub Environment settings

Both environments use the **same names** with different values.

| Name                 | Type     | Example (Staging) |
|----------------------|----------|-------------------|
| `REGISTRY`           | variable | `ghcr.io` |
| `IMAGE_NAME`         | variable | `cloudops-engineering-works/ecommerce-backend` (lowercase) |
| `TAG_PREFIX`         | variable | `stg` |
| `GITOPS_REPO`        | variable | `cloudops-engineering-works/<gitops-repo>` |
| `GITOPS_VALUES_FILE` | variable | path of this app's values file for the environment |
| `GITOPS_TOKEN`       | secret   | token with write access to the GitOps repository |

The image needs no build-time settings: everything below is read when the
container starts.

## Runtime settings

| Variable | Required | Notes |
|---|---|---|
| `APP_ENV` | no | `dev` only for local development. Anything else (or unset) is a deployed environment |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME` | yes | |
| `DB_PASSWORD` | yes | From a Kubernetes Secret |
| `DB_SCHEMA` | no | Defaults to `public` |
| `COOKIE_SECRET` | yes | From a Secret. The same value on every pod, so sessions work whichever pod answers |
| `SUPERADMIN_USERNAME`, `SUPERADMIN_PASSWORD` | yes | From a Secret. The admin account is created with these when no user of that name exists; changing the password here later does not change an existing account |
| `STOREFRONT_URL` | yes | Public storefront URL, used in email links |
| `ASSET_URL_PREFIX` | yes | Public URL of `/assets/`, ending in `/`, e.g. `https://staging.shop.example.com/assets/`. Without it, image URLs use the address a request came in on, such as the internal Service address |
| `CORS_ORIGINS` | no | Only for browsers calling the API from another origin. The storefront calls it from its server and the dashboard is on the same origin, so neither needs it |
| `WORKER_HEALTH_PORT` | no | Defaults to `3020` |
| `PORT` | no | Defaults to `3000` |

When `APP_ENV` is not `dev`, the server, worker and migration runner **refuse to
start** if a required setting is missing, still has the example value
`change-me`, or `ASSET_URL_PREFIX` does not end in `/`. The log says which.
The migration runner only needs the `DB_*` settings.

## Migrations

Schema changes are versioned files in `src/migrations` (`synchronize` is off).

- **Deployed**: they run once per deploy, in a Job running
  `node dist/migration-runner.js` before the new server pods start (an
  Argo CD PreSync hook). Exit code 0 means everything is applied; 1 means a
  migration failed or the database was unreachable, and the rollout stops.
  The server does not run migrations itself: pods that start together would
  race on the same migration.
- **Locally** (`APP_ENV=dev`): the server runs pending migrations when it starts.
- **New migration** after changing entities or custom fields:
  `npx vendure migrate --generate <name>`

## The worker

Vendure does background work through a job queue, and only the worker runs
those jobs. Without a running worker, new and changed products never reach
the storefront's search, emails are never sent, and collections are not
updated: the jobs wait in the database.

The worker has no API. It answers `GET /health` on port 3020 for probes.

## Uploaded images

Product images are stored in `/app/static/assets`. Deployed, a persistent
volume must be mounted there, or images are lost when a pod restarts and are
not shared between server pods. The container runs as the `node` user
(uid 1000), so the volume must be writable by it (`fsGroup: 1000`).

## Health endpoints

| Endpoint | Notes |
|---|---|
| Server `GET /health` (port 3000) | Answers `{"status":"ok"}`. It does not check the database (it has not since Vendure 3.6), so it suits both liveness and readiness probes: a database outage does not restart server pods |
| Worker `GET /health` (port 3020) | Same, for the worker |

On `SIGTERM` both shut down cleanly in a few seconds. If startup fails (for
example, the database stays unreachable after about 30 seconds of retries),
the process exits with code 1.

## Local development

Requires Node.js 24 and Docker.

```bash
cp .env.example .env          # then set your own passwords
docker compose up -d          # Postgres on localhost:6543, using the DB_* values in .env
npm ci
npm run dev                   # server, worker and dashboard
```

The APIs are at `http://localhost:3000/shop-api` and `http://localhost:3000/admin-api`.
Log in to the dashboard with `SUPERADMIN_USERNAME` and `SUPERADMIN_PASSWORD`.

Checks that CI runs:

```bash
npx tsc --noEmit -p tsconfig.json
npm run build
```

### Run the production image locally

With Postgres from `docker compose` running, and a `prod.env` file holding the
runtime settings above (with `APP_ENV` not `dev`, and `DB_HOST=host.docker.internal`):

```bash
docker build -t ecommerce-backend .
docker run --rm --env-file prod.env --add-host=host.docker.internal:host-gateway \
  ecommerce-backend node dist/migration-runner.js
docker run --rm -p 3000:3000 --env-file prod.env --add-host=host.docker.internal:host-gateway \
  ecommerce-backend
```
