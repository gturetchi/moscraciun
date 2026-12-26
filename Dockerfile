FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
# Only has to exist here; the server reads the real address when it starts.
RUN DATABASE_URL=postgres://build npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
# The build contains every dependency; migrations run when the server starts.
COPY --from=build /app/build ./build
COPY --from=build /app/package.json ./
COPY drizzle ./drizzle
USER node
EXPOSE 3000
CMD ["node", "build"]
