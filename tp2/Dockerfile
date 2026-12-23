# Dockerfile sécurisé — Backend Caisse Sociale Femmes Espoir (TP2)
FROM node:20-alpine

WORKDIR /app

# Installation des dépendances de production uniquement
COPY backend/package*.json ./
RUN npm ci --omit=dev && chown -R node:node /app

COPY --chown=node:node backend/src ./src

ENV NODE_ENV=production
ENV PORT=3001

# Exécution strictement non-root (principe du moindre privilège)
USER node

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3001/api/health || exit 1

CMD ["node", "src/server.js"]
