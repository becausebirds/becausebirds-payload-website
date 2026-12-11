FROM node:22-slim AS base

ARG PAYLOAD_SECRET
ARG DATABASE_URL
ARG NEXT_PUBLIC_SERVER_URL

ENV PAYLOAD_SECRET=$PAYLOAD_SECRET
ENV DATABASE_URL=$DATABASE_URL
ENV NEXT_PUBLIC_SERVER_URL=$NEXT_PUBLIC_SERVER_URL

RUN npm install -g pnpm@10
WORKDIR /home/node/app

FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM deps AS builder
COPY . .
RUN pnpm build

FROM base AS runner
ENV NODE_ENV=production

COPY package.json pnpm-lock.yaml ./
# Full install: the Payload CLI needs dev tooling (e.g. tsx) to load the TS config
RUN pnpm install --frozen-lockfile

COPY --from=builder /home/node/app/.next ./.next
COPY --from=builder /home/node/app/public ./public
COPY --from=builder /home/node/app/src ./src
COPY --from=builder /home/node/app/tsconfig.json ./
COPY --from=builder /home/node/app/next.config.* ./
COPY --from=builder /home/node/app/next-env.d.ts ./

RUN pnpm exec playwright install chromium \
    && npx playwright install-deps chromium

EXPOSE 3000
CMD ["pnpm", "start"]
