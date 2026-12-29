FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund \
  && npm cache clean --force \
  && mkdir /data && touch /data/.init && chown -R node:node /data
COPY src/ ./src/
COPY tools/demo.mjs tools/report.mjs tools/model.mjs ./tools/
COPY vocabulary.json ./
COPY skill/it-IT.json ./skill/
RUN node tools/model.mjs --check
USER node
ENV NODE_ENV=production DB_PATH=/data/echorelay.sqlite
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
  CMD ["node","-e","fetch('http://127.0.0.1:8080/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "src/server.mjs"]
