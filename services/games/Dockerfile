FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json bun.lock ./
COPY packages/money ./packages/money
COPY packages/auth ./packages/auth
COPY packages/messaging ./packages/messaging
COPY packages/websocket ./packages/websocket
COPY packages/provably-fair ./packages/provably-fair
COPY packages/telemetry ./packages/telemetry
COPY frontend ./frontend
COPY services/games ./services/games

RUN bun install

WORKDIR /app/services/games

EXPOSE 4001

CMD ["bun", "run", "start:docker"]
