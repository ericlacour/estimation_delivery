# Image pour OpenShift (AD-8) : construit le site statique, puis le sert par nginx-unprivileged.
# Les fichiers appartiennent à root et sont en lecture seule ; nginx tourne sous un UID
# arbitraire du groupe 0, comme l'impose OpenShift.
# Depuis la racine du dépôt : docker build -f deploy/Dockerfile -t prevision-de-livraison .

FROM node:24-alpine AS build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist/prevision-de-livraison/browser /usr/share/nginx/html
EXPOSE 8080
