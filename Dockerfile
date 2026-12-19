FROM node:24-alpine

# Set working directory inside the container
WORKDIR /app

# Copy dependency manifests first so Docker caches this layer
# unless package.json or package-lock.json changes
COPY --chown=node:node package.json package-lock.json ./

# Install production dependencies only (excludes ESLint/devDependencies)
RUN npm ci --omit=dev

# Copy application source code
COPY --chown=node:node src ./src

# Default production runtime configuration
ENV NODE_ENV=production \
    PORT=3000

# Document the port the container listens on
EXPOSE 3000

# Drop root privileges and run as the built-in non-root node user
USER node

# Native Node.js health check (avoids installing curl in Alpine)
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Start the HTTP server directly so Node receives SIGTERM cleanly
CMD ["node", "src/server.js"]
