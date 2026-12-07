#!/bin/sh
set -eu

BACKEND_URL=${BACKEND_URL:-${VITE_API_BASE_URL:-http://stirling-pdf-backend:8001}}
BACKEND_URL=${BACKEND_URL%/}

case "$BACKEND_URL" in
  http://*|https://*) ;;
  *) echo "BACKEND_URL must be an http:// or https:// URL" >&2; exit 1 ;;
esac

sed -i "s|\${VITE_API_BASE_URL}|${BACKEND_URL}|g" /etc/nginx/nginx.conf

exec nginx -g "daemon off;"
