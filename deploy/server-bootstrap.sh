#!/usr/bin/env bash
# One-time server bootstrap for PROJECT UNKNOWN on Ubuntu 24.04 (Lightsail/EC2).
#
#   ./deploy/server-bootstrap.sh
#
# Installs Docker + Compose, opens exactly the ports the platform and sandboxes
# need, adds swap on small instances, rotates container logs and enables
# unattended security updates. Run it as a sudo-capable user from the repo root.
set -euo pipefail

PORTS=(80 443 8080 2026 3000 4001 4002 4003)

echo "==> Installing Docker from the official repository"
if ! command -v docker >/dev/null 2>&1; then
  sudo apt-get update
  sudo apt-get install -y ca-certificates curl gnupg git ufw unattended-upgrades

  sudo install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
    | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  sudo chmod a+r /etc/apt/keyrings/docker.gpg

  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
    | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null

  sudo apt-get update
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io \
    docker-buildx-plugin docker-compose-plugin

  sudo usermod -aG docker "$USER"
fi

echo "==> Configuring the firewall (this resets existing ufw rules)"
sudo ufw --force reset >/dev/null
sudo ufw default deny incoming >/dev/null
sudo ufw default allow outgoing >/dev/null
sudo ufw allow 22/tcp >/dev/null
for port in "${PORTS[@]}"; do
  sudo ufw allow "${port}/tcp" >/dev/null
done
sudo ufw --force enable >/dev/null
sudo ufw status numbered

echo "==> Adding 2 GB swap (small instances only)"
if ! swapon --show | grep -q . \
  && [ "$(awk '/MemTotal/{print $2}' /proc/meminfo)" -lt 4000000 ]; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile >/dev/null
  sudo swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

echo "==> Limiting Docker log growth"
sudo mkdir -p /etc/docker
if [ ! -f /etc/docker/daemon.json ]; then
  printf '%s\n' \
    '{ "log-driver": "json-file", "log-opts": { "max-size": "10m", "max-file": "3" } }' \
    | sudo tee /etc/docker/daemon.json >/dev/null
  sudo systemctl restart docker
fi

echo
echo "Bootstrap complete."
echo "Log out and back in so the docker group applies, then:"
echo "  cd deploy && cp .env.example .env && \$EDITOR .env"
echo "  docker compose up -d --build"
