#!/bin/bash

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${GREEN}Starting Orbit development environment...${NC}"

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "Docker is not running. Please start Docker and try again."
    exit 1
fi

# Load environment variables
if [ -f .env ]; then
    echo -e "${BLUE}Loading environment variables...${NC}"
    export $(cat .env | xargs)
fi

# Function to cleanup on exit
cleanup() {
    echo -e "${BLUE}Stopping development environment...${NC}"
    docker-compose -f infra/docker/docker-compose.yml down
    kill -- -$$ # Kill all child processes
}

trap cleanup EXIT

# Start Docker containers
echo -e "${BLUE}Starting Docker containers...${NC}"
docker-compose -f infra/docker/docker-compose.yml up -d

# Wait for databases to be ready
echo -e "${BLUE}Waiting for databases to be ready...${NC}"
until docker-compose -f infra/docker/docker-compose.yml exec db pg_isready -U user; do
    sleep 1
done

until docker-compose -f infra/docker/docker-compose.yml exec redis redis-cli ping | grep -q PONG; do
    sleep 1
done

# Install dependencies
echo -e "${BLUE}Installing dependencies...${NC}"
npm install

# Run database migrations
echo -e "${BLUE}Running database migrations...${NC}"
cd packages/backend
npm run migrate:up
cd ../..

# Start backend in development mode
echo -e "${BLUE}Starting backend development server...${NC}"
cd packages/backend
npm run dev &
BACKEND_PID=$!
cd ../..

# Start frontend in development mode
echo -e "${BLUE}Starting frontend development server...${NC}"
cd packages/frontend
npm run dev &
FRONTEND_PID=$!
cd ../..

echo -e "${GREEN}Development environment is ready!${NC}"
echo -e "${GREEN}Backend: http://localhost:3001${NC}"
echo -e "${GREEN}Frontend: http://localhost:3000${NC}"
echo -e "${GREEN}Database: postgresql://user:password@localhost:5432/orbit${NC}"
echo -e "${GREEN}Press Ctrl+C to stop the development environment${NC}"

# Wait for user interrupt
wait $BACKEND_PID $FRONTEND_PID