#!/bin/bash
# Scaffold setup script
set -e

echo "Setting up Scaffold..."
npm install

echo ""
echo "Generating Prisma client..."
npx prisma generate

echo ""
echo "Running database migrations..."
npx prisma migrate deploy 2>/dev/null || npx prisma db push

echo ""
echo "Setup complete! Run 'npm run dev' to start."
echo "Then open http://localhost:3000 in your browser."
