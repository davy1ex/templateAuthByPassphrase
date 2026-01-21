#!/bin/sh
set -e

if [ -z "$DATABASE_URL" ]; then
  echo "DATABASE_URL is required"
  exit 1
fi

npx prisma db push
npx prisma db seed

exec npx tsx server/index.ts
