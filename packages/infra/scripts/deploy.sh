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

# Check if required commands are available
check_dependencies() {
    local deps=("docker" "kubectl" "gcloud" "terraform")
    for dep in "${deps[@]}"; do
        if ! command -v "$dep" &> /dev/null; then
            print_error "$dep is not installed. Please install it to continue."
            exit 1
        fi
    done
}

# Build and push Docker images
build_and_push_images() {
    local environment=$1
    local project_id=$2
    
    print_status "Building and pushing Docker images for $environment environment..."
    
    # Build backend image
    docker build -f infra/docker/backend.Dockerfile -t gcr.io/$project_id/backend:$environment packages/backend/
    docker push gcr.io/$project_id/backend:$environment
    
    # Build frontend image
    docker build -f infra/docker/frontend.Dockerfile -t gcr.io/$project_id/frontend:$environment packages/frontend/
    docker push gcr.io/$project_id/frontend:$environment
    
    # Build mobile image (if needed)
    # docker build -f infra/docker/mobile.Dockerfile -t gcr.io/$project_id/mobile:$environment packages/mobile/
    # docker push gcr.io/$project_id/mobile:$environment
}

# Deploy to Kubernetes
deploy_to_kubernetes() {
    local environment=$1
    local project_id=$2
    
    print_status "Deploying to Kubernetes cluster..."
    
    # Update kubeconfig
    gcloud container clusters get-credentials orbit-cluster --region us-central1 --project $project_id
    
    # Create namespace if it doesn't exist
    kubectl create namespace orbit --dry-run=client -o yaml | kubectl apply -f -
    
    # Apply Kubernetes manifests
    kubectl apply -f infra/k8s/backend-deployment.yaml
    kubectl apply -f infra/k8s/frontend-deployment.yaml
    kubectl apply -f infra/k8s/ingress.yaml
    
    # Update image tags for the specific environment
    kubectl set image deployment/orbit-backend backend=gcr.io/$project_id/backend:$environment -n orbit
    kubectl set image deployment/orbit-frontend frontend=gcr.io/$project_id/frontend:$environment -n orbit
    
    # Wait for rollout to complete
    kubectl rollout status deployment/orbit-backend -n orbit --timeout=300s
    kubectl rollout status deployment/orbit-frontend -n orbit --timeout=300s
    
    print_status "Deployment completed successfully!"
}

# Run database migrations
run_migrations() {
    local environment=$1
    
    print_status "Running database migrations..."
    
    # Get a pod name from the backend deployment
    local pod_name=$(kubectl get pods -n orbit -l app=orbit-backend -o jsonpath='{.items[0].metadata.name}')
    
    # Run migrations
    kubectl exec -n orbit $pod_name -- npm run migrate:up
    
    print_status "Migrations completed successfully!"
}

# Main deployment function
deploy() {
    local environment=$1
    local project_id=$2
    
    if [[ -z "$environment" || -z "$project_id" ]]; then
        print_error "Usage: $0 <environment> <project-id>"
        exit 1
    fi
    
    print_status "Starting deployment for $environment environment to project $project_id"
    
    check_dependencies
    
    # Authenticate with gcloud
    gcloud auth configure-docker
    
    build_and_push_images $environment $project_id
    deploy_to_kubernetes $environment $project_id
    run_migrations $environment
    
    print_status "Deployment completed successfully!"
    print_status "Application will be available at: https://orbit-app.com"
}

# Handle command line arguments
case "${1:-}" in
    "deploy")
        deploy "$2" "$3"
        ;;
    "rollback")
        # Rollback to previous deployment
        kubectl rollout undo deployment/orbit-backend -n orbit
        kubectl rollout undo deployment/orbit-frontend -n orbit
        print_status "Rollback completed successfully!"
        ;;
    "status")
        # Show deployment status
        kubectl get deployments -n orbit
        kubectl get pods -n orbit
        kubectl get services -n orbit
        ;;
    *)
        echo "Usage: $0 {deploy <env> <project-id>|rollback|status}"
        exit 1
        ;;
esac