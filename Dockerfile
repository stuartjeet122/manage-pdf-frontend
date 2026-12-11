
# check=skip=SecretsUsedInArgOrEnv

# syntax=docker/dockerfile:1

FROM node:25-alpine AS build

WORKDIR /app

COPY package.json ./
RUN npm install --no-audit --no-fund --registry=https://registry.npmjs.org/

COPY . ./
RUN npm run check && npm test -- --run && npm run build

FROM nginx:1.27-alpine AS runtime

COPY --from=build /app/dist/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/nginx.conf
COPY entrypoint.sh /entrypoint.sh

RUN sed -i 's/\r$//' /entrypoint.sh && chmod 0755 /entrypoint.sh

EXPOSE 80

ENV BACKEND_URL=http://stirling-pdf-backend:8001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://127.0.0.1/ || exit 1

ENTRYPOINT ["/entrypoint.sh"]
