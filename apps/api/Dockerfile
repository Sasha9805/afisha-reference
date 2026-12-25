# 1. Compile. This stage has TypeScript and the Nest CLI and is thrown away
FROM node:26-alpine AS build
WORKDIR /app
# first only the lists of packages: while they do not change, Docker takes the
# result of `npm ci` from its cache, and a change of the code costs seconds
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

# 2. Packages without devDependencies
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# 3. What goes to the server
FROM node:26-alpine
ENV NODE_ENV=production
# inside a container 127.0.0.1 is the container itself
ENV HOST=0.0.0.0
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
# the only folder where the application may write. `certs` is made here too: ADD would make it
# with the rights of the file, 644, and nobody but root could enter such a folder
RUN mkdir -p certs var/uploads && chown -R node:node var
# who signs the certificates of RDS in Frankfurt. Needed only with DB_SSL=true.
# --chmod: a file that comes by an address is readable for root only
ADD --chmod=644 https://truststore.pki.rds.amazonaws.com/eu-central-1/eu-central-1-bundle.pem ./certs/rds.pem
# Docker gives a new volume the owner of this folder by itself; Fargate does it only for a path
# that is named here, otherwise the folder belongs to root and we cannot write
VOLUME /app/var
USER node
# as this user: can we read it? If not, the build stops here, not the first task in the cloud
RUN grep -q CERTIFICATE certs/rds.pem
EXPOSE 3000
# which commit is inside: GET /health shows it. At the end of the file, because the value
# is new in every build, and a changed line spoils the cache of everything below it
ARG GIT_SHA=local
ENV GIT_SHA=$GIT_SHA
LABEL org.opencontainers.image.revision=$GIT_SHA
# not `npm start`: node itself must get SIGTERM
CMD ["node", "dist/main"]
