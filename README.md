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

Deploy `docker-compose.yml` as a Portainer stack. Set `BACKEND_URL` to the public backend URL or reachable backend hostname:

```text
BACKEND_URL=https://pdf-api.example.com
```

Portainer publishes the frontend on host port `8088`. The container exposes an HTTP health check at `/`.
By default, Compose connects to port `8001` on the Docker host via `host.docker.internal`. The backend must listen on an address reachable from the container, not only on the host's loopback interface. Set `BACKEND_URL` in the stack environment if the backend is elsewhere.

## Source structure

- `src/app`: application shell
- `src/router`: route definitions
- `src/features`: feature workflows
- `src/components`: reusable UI components
- `src/services`: API, storage, jobs, and browser persistence
- `src/styles`: theme and global styles
