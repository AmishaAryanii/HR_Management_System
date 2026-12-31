#!/usr/bin/env bash
set -euo pipefail

APP_DIR=/var/www/HR_Management_System
APP_NAME=hrms-backend

[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh"

cd "$APP_DIR"
git pull --ff-only origin main

cd backend
npm ci --omit=dev

cd ../frontend
npm ci
npm run build -- --outDir dist-new
rm -rf dist-old
if [ -d dist ]; then mv dist dist-old; fi
mv dist-new dist

pm2 reload "$APP_NAME"