# Backend: the Express + EJS app. Static assets are served by the frontend (nginx) container.
FROM node:20-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

USER node
EXPOSE 3001

CMD ["node", "index.js"]
