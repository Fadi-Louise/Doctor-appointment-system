# Backend: the Express + EJS app. Static assets are served by the frontend (nginx) container.
FROM node:20-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

# Upload folders are created at runtime; the node user must be able to write them
RUN mkdir -p uploads && chown node:node uploads

USER node
EXPOSE 3001

CMD ["node", "index.js"]
