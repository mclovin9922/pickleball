# Match server image. Build from the repo root:
#   docker build -f server/Dockerfile -t pickleball-showdown-server .
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY src ./src
COPY server ./server
ENV PORT=8787
EXPOSE 8787
CMD ["node", "server/match-server.js"]
