FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
COPY turbo.json ./
COPY apps/web/package*.json ./apps/web/
COPY packages/shared/package*.json ./packages/shared/

RUN npm install

# Copy source code
COPY apps/web ./apps/web
COPY packages/shared ./packages/shared

# Build the application
RUN npm run build --workspace=@gate-tracker/web

EXPOSE 3000

CMD ["npm", "run", "start", "--workspace=@gate-tracker/web"]