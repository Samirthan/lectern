# Lectern backend for Google Cloud Run (also runs anywhere Docker runs).
FROM node:22-slim

ENV NODE_ENV=production \
    TRUST_PROXY=1

WORKDIR /app

# Install only production dependencies first so this layer is cached.
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# Run as the unprivileged "node" user that ships with the image.
USER node

# Cloud Run sets PORT (8080). The server reads it.
EXPOSE 8080
CMD ["node", "server.js"]
