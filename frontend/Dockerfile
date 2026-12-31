# Etap 1: zbudowanie strony.
FROM node:26.15.1-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Etap używany tylko przez usługę e2e: obraz z przeglądarką do testów.
# Wersja musi być taka sama jak @playwright/test w package.json.
FROM mcr.microsoft.com/playwright:v1.66.1-noble AS e2e
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
CMD ["npm", "test"]

# Etap końcowy: sam nginx i gotowe pliki, bez Node.js.
FROM nginx:1.30.9-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
