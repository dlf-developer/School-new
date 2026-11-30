#!/bin/bash
set -euo pipefail

SERVER_IP="148.135.136.129"
SERVER_USER="root"
SITE_NAME="dlf-school"
SITE_PORT="3012"
SERVER_PATH="/www/wwwroot/${SITE_NAME}"
NGINX_CONF="/www/server/panel/vhost/nginx/${SITE_NAME}.conf"

SSH_KEY=""
if [ -f "$HOME/.ssh/id_rsa" ]; then
  SSH_KEY="-i $HOME/.ssh/id_rsa"
elif [ -f "$HOME/.ssh/id_ed25519" ]; then
  SSH_KEY="-i $HOME/.ssh/id_ed25519"
elif [ -f "$HOME/.ssh/aaPanel.pem" ]; then
  SSH_KEY="-i $HOME/.ssh/aaPanel.pem"
fi

SSH_OPTS="-o BatchMode=yes -o StrictHostKeyChecking=no -o ServerAliveInterval=15 -o ServerAliveCountMax=10 -o IPQoS=throughput $SSH_KEY"

echo "[1/5] Building frontend production bundle..."
npm run build

echo "[2/5] Preparing remote directory and Nginx vhost on ${SERVER_IP}:${SITE_PORT}..."
ssh $SSH_OPTS "${SERVER_USER}@${SERVER_IP}" "mkdir -p '${SERVER_PATH}' /www/wwwlogs && cat > '${NGINX_CONF}'" <<EOF
server {
    listen ${SITE_PORT};
    listen [::]:${SITE_PORT};
    server_name _;

    root ${SERVER_PATH};
    index index.html index.htm;

    # SPA fallback so all client routes resolve cleanly
    location / {
        try_files \$uri \$uri/ /index.html;
    }

    # Long cache for hashed assets
    location /assets/ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # Moderate cache for static media and documents
    location ~* \.(jpg|jpeg|png|gif|ico|webp|svg|mp4|webm|pdf)$ {
        expires 7d;
        add_header Cache-Control "public, no-transform";
    }

    # Deny hidden files
    location ~ /\. {
        deny all;
    }

    access_log /www/wwwlogs/${SITE_NAME}.log;
    error_log /www/wwwlogs/${SITE_NAME}.error.log;
}
EOF

echo "[3/5] Syncing dist/ to ${SERVER_USER}@${SERVER_IP}:${SERVER_PATH}/..."
MAX_RETRIES=5
RETRY_COUNT=0
until rsync -a --partial --stats --delete -e "ssh $SSH_OPTS" dist/ "${SERVER_USER}@${SERVER_IP}:${SERVER_PATH}/"; do
  RETRY_COUNT=$((RETRY_COUNT + 1))
  if [ "$RETRY_COUNT" -ge "$MAX_RETRIES" ]; then
    echo "[ERROR] rsync failed after ${MAX_RETRIES} attempts."
    exit 1
  fi
  echo "[WARN] rsync interrupted (attempt ${RETRY_COUNT}/${MAX_RETRIES}), resuming in 5s..."
  sleep 5
done

echo "[4/5] Applying permissions, firewall rule, and reloading aaPanel Nginx..."
ssh $SSH_OPTS "${SERVER_USER}@${SERVER_IP}" "
  set -e
  chown -R www:www '${SERVER_PATH}'
  chmod -R 755 '${SERVER_PATH}'
  if command -v ufw >/dev/null 2>&1; then
    ufw allow ${SITE_PORT}/tcp >/dev/null 2>&1 || true
  fi
  /www/server/nginx/sbin/nginx -t -c /www/server/nginx/conf/nginx.conf
  /etc/init.d/nginx reload
"

echo "[5/5] Verifying live instance..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "http://${SERVER_IP}:${SITE_PORT}/" || true)
echo "[INFO] HTTP response code: ${HTTP_CODE}"
if [ "${HTTP_CODE}" != "200" ]; then
  echo "[ERROR] Expected HTTP 200 from http://${SERVER_IP}:${SITE_PORT}/, got ${HTTP_CODE}"
  exit 1
fi
echo "[DONE] Deployment complete. Live URL: http://${SERVER_IP}:${SITE_PORT}"
