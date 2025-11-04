# Simple single-stage build + run for Next.js
FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci

# App source
COPY . .

# Ensure Prisma client is generated before Next build
RUN npx prisma generate

# Build Next.js app
RUN npm run build

EXPOSE 3000

# Sync schema to DB on container start, then run the server
CMD ["sh", "-c", "npx prisma db push && npm run start"]