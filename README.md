# Account-Free Stirling PDF Frontend

Production frontend with no login, signup, account, team, billing, OAuth, or PDF-signing UI.

## Local development

```sh
npm ci
npm run dev
```

The development server runs at `http://127.0.0.1:5173` and proxies `/api` to `http://localhost:8001`.

## Quality checks

```sh
npm run check
npm test
npm run build
```

Generated directories (`node_modules/`, `dist/`, coverage output, and TypeScript build metadata) must not be committed.

## Docker

Build and run from this directory:

```sh
docker build -t stirling-pdf-account-free-frontend:latest .
docker run --rm -p 8088:80 \
  -e BACKEND_URL=https://api.example.com \
  stirling-pdf-account-free-frontend:latest
```

Open `http://localhost:8088`.

## Docker Compose / Portainer

Deploy `docker-compose.yml` as a Portainer stack. Set `BACKEND_URL` to the public backend URL or reachable backend hostname:

```text
BACKEND_URL=https://pdf-api.example.com
```

Portainer publishes the frontend on host port `8088`. The container exposes an HTTP health check at `/`.
When the backend runs on the Docker host at port 8001, configure `BACKEND_URL=http://host.docker.internal:8001` (and make that host name resolvable in the container).

## Source structure

- `src/app`: application shell
- `src/router`: route definitions
- `src/features`: feature workflows
- `src/components`: reusable UI components
- `src/services`: API, storage, jobs, and browser persistence
- `src/styles`: theme and global styles
