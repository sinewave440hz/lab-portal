FROM node:20-bullseye-slim AS web-build
WORKDIR /web
COPY web/package.json web/package-lock.json* ./
RUN npm install
COPY web ./
ARG VITE_API_BASE
ENV VITE_API_BASE=$VITE_API_BASE
RUN npm run build

FROM node:20-bullseye-slim
WORKDIR /app
COPY server/package.json server/package-lock.json* ./
RUN npm install --production

COPY server ./
COPY --from=web-build /web/dist /app/public
EXPOSE 4000
CMD ["node", "index.js"]
