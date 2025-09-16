FROM node:18-alpine

WORKDIR /app

# Install Expo CLI globally
RUN npm install -g expo-cli

# Copy package files
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

# Install pods for iOS (if needed)
# RUN expo prebuild

EXPOSE 19000 19001 19002

CMD ["expo", "start", "--tunnel"]