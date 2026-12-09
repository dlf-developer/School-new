#!/bin/bash
set -euo pipefail

SERVER_IP="148.135.136.129"
SERVER_USER="root"
PROJECT_NAME="dlf_school"
SERVER_PATH="/www/wwwroot/dlf-school"
DIST_PATH="${SERVER_PATH}/dist"
SITE_PORT="3012"

SSH_KEY=""
if [ -f "$HOME/.ssh/id_rsa" ]; then
  SSH_KEY="-i $HOME/.ssh/id_rsa"
elif [ -f "$HOME/.ssh/id_ed25519" ]; then
  SSH_KEY="-i $HOME/.ssh/id_ed25519"
elif [ -f "$HOME/.ssh/aaPanel.pem" ]; then
  SSH_KEY="-i $HOME/.ssh/aaPanel.pem"
fi

SSH_OPTS="-o BatchMode=yes -o StrictHostKeyChecking=no -o ServerAliveInterval=15 -o ServerAliveCountMax=10 -o IPQoS=throughput $SSH_KEY"

echo "[1/4] Building frontend production bundle..."
npm run build

echo "[2/4] Syncing dist/ to ${SERVER_USER}@${SERVER_IP}:${DIST_PATH}/..."
ssh $SSH_OPTS "${SERVER_USER}@${SERVER_IP}" "mkdir -p '${DIST_PATH}'"
MAX_RETRIES=5
RETRY_COUNT=0
until rsync -a --partial --stats --delete -e "ssh $SSH_OPTS" dist/ "${SERVER_USER}@${SERVER_IP}:${DIST_PATH}/"; do
  RETRY_COUNT=$((RETRY_COUNT + 1))
  if [ "$RETRY_COUNT" -ge "$MAX_RETRIES" ]; then
    echo "[ERROR] rsync failed after ${MAX_RETRIES} attempts."
    exit 1
  fi
  echo "[WARN] rsync interrupted (attempt ${RETRY_COUNT}/${MAX_RETRIES}), resuming in 5s..."
  sleep 5
done

echo "[3/4] Applying permissions and ensuring aaPanel Node service is running..."
ssh $SSH_OPTS "${SERVER_USER}@${SERVER_IP}" "
  set -e
  chown -R www:www '${DIST_PATH}'
  chmod -R 755 '${DIST_PATH}'
  PROJECT_NAME='${PROJECT_NAME}' /www/server/panel/pyenv/bin/python - <<'PYEOF'
import sys, os
sys.path.insert(0, '/www/server/panel/class')
sys.path.insert(0, '/www/server/panel/class_v2')
import public
from projectModelV2.nodejsModel import main as NodeModel

nm = NodeModel()
nm.start_project(public.to_dict_obj({'project_name': os.environ['PROJECT_NAME']}))
PYEOF
"

echo "[4/4] Verifying live instance..."
HTTP_CODE="000"
for attempt in 1 2 3 4 5 6 7 8 9 10; do
  HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "http://${SERVER_IP}:${SITE_PORT}/" || true)
  if [ "${HTTP_CODE}" = "200" ]; then
    break
  fi
  sleep 1
done
echo "[INFO] HTTP response code: ${HTTP_CODE}"
if [ "${HTTP_CODE}" != "200" ]; then
  echo "[ERROR] Expected HTTP 200 from http://${SERVER_IP}:${SITE_PORT}/, got ${HTTP_CODE}"
  exit 1
fi
echo "[DONE] Deployment complete. Live URL: http://${SERVER_IP}:${SITE_PORT}"
