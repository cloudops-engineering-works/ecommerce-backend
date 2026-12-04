# ---- build stage ----
FROM node:24-slim AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- runtime stage ----
FROM node:24-slim AS runtime

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY static ./static
RUN mkdir -p static/assets && chown -R node:node static

USER node
# 3000: the server (the default command)
# 3020: the worker's health endpoint, when the image runs node dist/index-worker.js
EXPOSE 3000 3020
CMD ["node", "dist/index.js"]