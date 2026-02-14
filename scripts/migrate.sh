#!/bin/bash

# Run Prisma migrations
echo "Running Prisma migrations..."
npx prisma migrate dev --name event_ticketing_update
npx prisma generate

echo "Database schema updated successfully!"
