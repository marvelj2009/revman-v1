# Production Dockerfile
FROM node:22-alpine as build

WORKDIR /app

COPY package*.json ./

# Install all dependencies (including dev dependencies needed for build)
RUN npm install
# RUN npm ci dev


COPY . .
# COPY . .

# Build the application
RUN npm run build

# Production stage
FROM nginx:stable-alpine

# Copy built application with correct ownership
COPY --chown=nginx:nginx --from=build /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY ./default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]