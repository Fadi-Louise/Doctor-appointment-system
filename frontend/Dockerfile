# Frontend: build the React app, then nginx serves the React build under /app/,
# proxying every other request to the backend
FROM node:20-alpine AS web-build
WORKDIR /build
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=web-build /build/dist/ /usr/share/nginx/html/app/

EXPOSE 80
