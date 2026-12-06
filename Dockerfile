FROM node:22-alpine
WORKDIR /app


COPY package*.json ./
RUN npm ci --omit=dev

COPY . .


RUN mkdir -p uploads logs && chown -R node:node uploads logs
USER node

ENV SERVER_PORT=3000
EXPOSE 3000


HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]