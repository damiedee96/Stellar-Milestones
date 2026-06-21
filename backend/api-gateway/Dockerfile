FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY backend/api-gateway/package*.json ./backend/api-gateway/
COPY shared/package*.json ./shared/
RUN npm install --workspaces
COPY . .
RUN npm run build --workspace=backend/api-gateway

FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/backend/api-gateway/dist ./dist
COPY --from=builder /app/backend/api-gateway/package*.json ./
RUN npm install --production
EXPOSE 4000
CMD ["node", "dist/index.js"]
