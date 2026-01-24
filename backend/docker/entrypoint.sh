#!/bin/sh
set -e

if [ -z "$DATABASE_URL" ]; then
  echo "DATABASE_URL is required"
  exit 1
fi

npx prisma db push --schema backend/prisma/schema.prisma
npx prisma generate --schema backend/prisma/schema.prisma
npx prisma db seed --schema backend/prisma/schema.prisma

exec node backend/dist/server/index.js
