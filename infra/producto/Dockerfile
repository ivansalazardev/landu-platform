# syntax=docker/dockerfile:1
# Imágenes del producto. Se construyen desde la raíz del repositorio:
#   docker build -f infra/producto/Dockerfile --target servicio -t landu-servicio .
#   docker build -f infra/producto/Dockerfile --target web --build-arg API_URL=… --build-arg SITE_URL=… -t landu-web .
FROM node:22-alpine AS base
# Más nuevo que el de package.json: aquel no sabe empaquetar si una dependencia se publicó con «catalog:».
RUN npm install -g pnpm@10.34.11 && pnpm config set --global manage-package-manager-versions false
WORKDIR /app

FROM base AS codigo
ENV TURBO_TELEMETRY_DISABLED=1 NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN pnpm install --frozen-lockfile --filter @landu/api... --filter @landu/site... --filter .

FROM codigo AS servicio-listo
RUN pnpm turbo build --filter=@landu/api && pnpm --filter @landu/api deploy --prod --legacy /listo

# Las direcciones quedan escritas en la web al construirla: otra dirección es otra imagen.
FROM codigo AS web-lista
ARG API_URL
ARG SITE_URL
ARG PUBLICADA=false
# Número al que escribe quien visita la web. Vacío, no sale el botón.
ARG WHATSAPP=
ENV NEXT_PUBLIC_API_URL=$API_URL NEXT_PUBLIC_SITE_URL=$SITE_URL NEXT_PUBLIC_WEB_PUBLICADA=$PUBLICADA
ENV NEXT_PUBLIC_WHATSAPP=$WHATSAPP
RUN test -n "$API_URL" && test -n "$SITE_URL"
RUN pnpm turbo build --filter=@landu/site && pnpm --filter @landu/site deploy --prod --legacy /lista \
  && cp -r apps/site/.next /lista/.next && rm -rf /lista/.next/cache

FROM node:22-alpine AS servicio
ENV NODE_ENV=production PORT=4000
WORKDIR /app
COPY --from=servicio-listo /listo ./
COPY supabase/migrations ./supabase/migrations
# Certificados públicos de las bases de datos de AWS. Solo se usan si `DATABASE_URL` lleva `sslrootcert=/app/rds.pem`.
ADD --chmod=444 https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem ./rds.pem
# Los volúmenes nuevos toman el dueño de esta carpeta. Se usa si `ARCHIVOS_DIR` es `/archivos`.
RUN mkdir /archivos && chown node:node /archivos
USER node
EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=5s --start-period=60s CMD wget -qO /dev/null http://127.0.0.1:4000/health
# Las migraciones se aplican antes de abrir: si fallan, la versión nueva no arranca.
CMD ["sh", "-c", "node node_modules/@landu/db/dist/cjs/migrate.js && exec node dist/main-retos.js"]

FROM node:22-alpine AS web
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=web-lista --chown=node:node /lista ./
USER node
EXPOSE 3100
HEALTHCHECK --interval=10s --timeout=5s --start-period=60s CMD wget -qO /dev/null http://127.0.0.1:3100/
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3100"]
