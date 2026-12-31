
# Etapa 1: construir o React
FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./

RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY . .

# URL utilizada pelo navegador para aceder ao backend
ARG VITE_API_URL=http://localhost:8004
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

# Etapa 2: executar o frontend
FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production

COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

EXPOSE 5173

CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5173"]
