# Production image: Vite build + nginx (SPA + /api proxy at runtime).
FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL=/api/v1
ARG VITE_PRIVACY_POLICY_URL=https://whibe.com/privacy
ARG VITE_TERMS_URL=https://whibe.com/terms
# Analytics (GTM). Empty GTM ID → build skips analytics. See docs/ANALYTICS.md.
ARG VITE_ENABLE_ANALYTICS=false
ARG VITE_GTM_ID=
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_PRIVACY_POLICY_URL=${VITE_PRIVACY_POLICY_URL}
ENV VITE_TERMS_URL=${VITE_TERMS_URL}
ENV VITE_ENABLE_ANALYTICS=${VITE_ENABLE_ANALYTICS}
ENV VITE_GTM_ID=${VITE_GTM_ID}

RUN npm run build

FROM nginx:1.27-alpine

ARG GIT_SHA=dev
ARG IMAGE_SOURCE=

LABEL org.opencontainers.image.revision="${GIT_SHA}"
LABEL org.opencontainers.image.source="${IMAGE_SOURCE}"

ENV CONNECT_UPSTREAM=host.docker.internal:3000

COPY docker/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

RUN printf '{"status":"ok","sha":"%s"}\n' "${GIT_SHA}" > /usr/share/nginx/html/health \
 && printf '{"sha":"%s"}\n' "${GIT_SHA}" > /usr/share/nginx/html/version.json

EXPOSE 80