#!/usr/bin/env bash
set -euo pipefail

# Single-command PropCRM server manager (EC2 / Linux with PM2 + Nginx)
# Usage:
#   ./deploy.sh              # Same as ./deploy.sh update
#   ./deploy.sh update       # git pull -> install -> prisma generate/push -> build -> restart -> health
#   ./deploy.sh build        # install -> prisma generate -> sequential build (no git pull)
#   ./deploy.sh restart      # restart PM2 apps + reload Nginx + health check
#   ./deploy.sh status       # show PM2 status + run health checks
#   ./deploy.sh seed         # run idempotent demo seed script
#   ./deploy.sh docker       # start Postgres, Redis, MinIO via docker-compose.yml

MODE="${1:-update}"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BRANCH="${DEPLOY_BRANCH:-$(git -C "$ROOT_DIR" rev-parse --abbrev-ref HEAD)}"
NODE_MEM_OPT="--max-old-space-size=${NODE_MAX_OLD_SPACE_SIZE:-2048}"

cd "$ROOT_DIR"

log() {
  echo ""
  echo "==> $1"
}

check_health() {
  log "Health check"
  if command -v pm2 >/dev/null 2>&1; then
    pm2 list
  fi
  echo "--- API (:4000) ---"
  curl -sf http://127.0.0.1:4000/api/v1/health && echo "" || echo "WARN: API health check failed"
  echo "--- Web (:3000) ---"
  curl -sI http://127.0.0.1:3000 | head -n 1 || echo "WARN: Web check failed"
  echo "--- CRM via Nginx (:8080) ---"
  curl -sI http://127.0.0.1:8080 | head -n 1 || echo "WARN: CRM check failed"
}

install_and_prisma() {
  log "Installing dependencies (pnpm)"
  pnpm install --frozen-lockfile

  log "Generating Prisma client"
  pnpm --filter @propcrm/api exec prisma generate
}

push_schema() {
  log "Pushing Prisma schema to PostgreSQL"
  pnpm --filter @propcrm/api exec prisma db push
}

build_all() {
  log "Building workspace packages sequentially (low-RAM safe)"
  NODE_OPTIONS="$NODE_MEM_OPT" pnpm --filter @propcrm/types build
  NODE_OPTIONS="$NODE_MEM_OPT" pnpm --filter @propcrm/ui build
  NODE_OPTIONS="$NODE_MEM_OPT" pnpm --filter @propcrm/api-client build
  NODE_OPTIONS="$NODE_MEM_OPT" pnpm --filter @propcrm/api build
  NODE_OPTIONS="$NODE_MEM_OPT" pnpm --filter @propcrm/crm build
  NODE_OPTIONS="$NODE_MEM_OPT" pnpm --filter @propcrm/web build
}

restart_services() {
  log "Restarting PM2 services"
  if ! command -v pm2 >/dev/null 2>&1; then
    echo "ERROR: pm2 is not installed." >&2
    exit 1
  fi

  if pm2 describe propcrm-api >/dev/null 2>&1; then
    pm2 restart propcrm-api --update-env
  else
    pm2 start "$ROOT_DIR/apps/api/dist/main.js" --name propcrm-api --cwd "$ROOT_DIR/apps/api"
  fi

  if pm2 describe propcrm-web >/dev/null 2>&1; then
    pm2 restart propcrm-web --update-env
  else
    pm2 start "$ROOT_DIR/apps/web/node_modules/.bin/next" --name propcrm-web --cwd "$ROOT_DIR/apps/web" -- start -p 3000 -H 127.0.0.1
  fi

  pm2 save

  if command -v nginx >/dev/null 2>&1; then
    log "Testing & reloading Nginx"
    sudo nginx -t
    sudo systemctl reload nginx
  fi
}

case "$MODE" in
  update)
    log "Pulling latest code from origin/$BRANCH"
    git pull origin "$BRANCH"
    install_and_prisma
    push_schema
    build_all
    restart_services
    check_health
    ;;
  build)
    install_and_prisma
    build_all
    ;;
  restart)
    restart_services
    check_health
    ;;
  status)
    check_health
    ;;
  seed)
    log "Seeding database"
    pnpm --filter @propcrm/api exec tsx prisma/seed.ts
    ;;
  docker)
    log "Starting Postgres, Redis & MinIO via Docker Compose"
    docker compose up -d
    docker compose ps
    ;;
  *)
    echo "Unknown command: $MODE"
    echo "Usage: ./deploy.sh [update|build|restart|status|seed|docker]"
    exit 1
    ;;
esac
