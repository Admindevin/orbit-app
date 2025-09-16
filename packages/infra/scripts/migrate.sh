#!/bin/bash

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Run migrations
run_migrations() {
    local environment=$1
    local direction=${2:-up}
    
    print_status "Running database migrations ($direction) for $environment environment..."
    
    if [[ "$environment" == "local" ]]; then
        # Run migrations locally
        cd packages/backend
        npm run migrate:$direction
        cd - > /dev/null
    else
        # Run migrations in Kubernetes
        local pod_name=$(kubectl get pods -n orbit -l app=orbit-backend -o jsonpath='{.items[0].metadata.name}')
        
        if [[ -z "$pod_name" ]]; then
            print_error "No backend pods found in orbit namespace"
            exit 1
        fi
        
        kubectl exec -n orbit $pod_name -- npm run migrate:$direction
    fi
    
    print_status "Migrations completed successfully!"
}

# Create a new migration
create_migration() {
    local name=$1
    
    if [[ -z "$name" ]]; then
        print_error "Usage: $0 create <migration-name>"
        exit 1
    fi
    
    print_status "Creating new migration: $name"
    
    cd packages/backend
    npm run migrate:create -- $name
    cd - > /dev/null
    
    print_status "Migration file created successfully!"
}

# Check migration status
check_status() {
    local environment=$1
    
    print_status "Checking migration status for $environment environment..."
    
    if [[ "$environment" == "local" ]]; then
        cd packages/backend
        npm run migrate:status
        cd - > /dev/null
    else
        local pod_name=$(kubectl get pods -n orbit -l app=orbit-backend -o jsonpath='{.items[0].metadata.name}')
        kubectl exec -n orbit $pod_name -- npm run migrate:status
    fi
}

# Main migration function
main() {
    case "${1:-}" in
        "up")
            run_migrations "${2:-prod}" "up"
            ;;
        "down")
            run_migrations "${2:-prod}" "down"
            ;;
        "create")
            create_migration "$2"
            ;;
        "status")
            check_status "${2:-prod}"
            ;;
        *)
            echo "Usage: $0 {up [env]|down [env]|create <name>|status [env]}"
            echo "Environments: local, dev, staging, prod (default: prod)"
            exit 1
            ;;
    esac
}

main "$@"