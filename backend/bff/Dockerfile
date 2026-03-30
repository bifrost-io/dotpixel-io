FROM node:20-alpine

WORKDIR /app

COPY package.json ./
COPY package-lock.json ./

# Install runtime dependencies (bff uses ESM + redis).
RUN npm ci --omit=dev

COPY server.js ./

ENV NODE_ENV=production

EXPOSE 8090

CMD ["npm", "run", "start"]
