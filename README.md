# PDF Manager

Production frontend with no login, signup, account, team, billing, OAuth, or PDF-signing UI.

## Local development

```sh
npm ci
npm run dev
```

The development server runs at `http://127.0.0.1:5173` and proxies `/api` to `http://localhost:8001`.

## Using PDF Manager

- Batch processing applies the same operation and options to each PDF, with individual previews and retries.
- Compare PDFs checks extracted text locally, page by page; it does not detect image or formatting changes.
- Flipbook maker turns PDFs and JPG, PNG, or WebP images into an interactive offline HTML file or ZIP (extract and open `index.html`), or a CBZ for comic readers. Files stay in the browser. The limit is 50 pages and 40 MB of input, with an additional limit on generated image data; output pages are images, so text and links are not selectable. Convert other document formats to PDF first.
- ZIP results allow previewing supported, unencrypted entries up to 20 MB each. Office results use a server-generated PDF when available, with a text-only fallback for supported Office formats.
- Enable dark mode in Settings. Cancelling an accepted asynchronous job requests cancellation from the server; a cancelled upload or synchronous operation may still be processed there.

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

Both the backend and frontend stacks declare the shared `manage-pdf-internal` network identically, so whichever stack is deployed first creates it and the other reuses it. Run `docker compose up -d --build` in each directory, in any order. Docker assigns an available host port to each stack. Run `docker compose port frontend 80` in the frontend directory to find its port and open `http://<host>:<port>`. Run `docker compose port backend 8001` in the backend directory to find the backend port. The frontend connects to `stirling-pdf-backend:8001` on the shared network, regardless of the assigned host ports. Ports may change when containers are recreated. The frontend container exposes an HTTP health check at `/`.

Both Compose files build their images locally rather than pulling those image names from Docker Hub. For Portainer, use a standalone Docker environment that supports Git builds and make each repository's Dockerfile and build context available, and do not force an image pull. If Portainer cannot access the build context, build and deploy with Docker Compose on the Docker host instead, or publish prebuilt images to a registry. If the backend is elsewhere, set `BACKEND_URL` in the frontend stack environment to its reachable origin, for example `https://pdf-api.example.com`. The network definition must stay identical in both Compose files.

## Source structure

- `src/app`: application shell
- `src/router`: route definitions
- `src/features`: feature workflows
- `src/components`: reusable UI components
- `src/services`: API, storage, jobs, and browser persistence
- `src/styles`: theme and global styles
