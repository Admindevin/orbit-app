#!/bin/bash

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_step() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if gcloud is installed
check_gcloud() {
    if ! command -v gcloud &> /dev/null; then
        print_error "gcloud CLI is not installed. Please install Google Cloud SDK."
        exit 1
    fi
}

# Create Google Cloud project
create_project() {
    local project_id=$1
    local project_name=$2

    print_step "Creating Google Cloud project: $project_id"
    
    if gcloud projects describe $project_id &> /dev/null; then
        print_status "Project $project_id already exists"
    else
        gcloud projects create $project_id --name="$project_name"
        print_status "Project created successfully"
    fi

    gcloud config set project $project_id
}

# Enable required APIs
enable_apis() {
    local project_id=$1

    print_step "Enabling required Google Cloud APIs"

    APIs=(
        "container.googleapis.com"
        "sql-admin.googleapis.com"
        "redis.googleapis.com"
        "storage.googleapis.com"
        "pubsub.googleapis.com"
        "bigquery.googleapis.com"
        "iam.googleapis.com"
        "cloudresourcemanager.googleapis.com"
        "serviceusage.googleapis.com"
        "monitoring.googleapis.com"
        "logging.googleapis.com"
    )

    for api in "${APIs[@]}"; do
        if gcloud services list --enabled --filter="NAME:$api" | grep -q "$api"; then
            print_status "$api is already enabled"
        else
            gcloud services enable $api
            print_status "Enabled $api"
        fi
    done
}

# Create service account
create_service_account() {
    local project_id=$1
    local account_name=$2
    local account_email="$account_name@$project_id.iam.gserviceaccount.com"

    print_step "Creating service account: $account_name"

    if gcloud iam service-accounts describe $account_email &> /dev/null; then
        print_status "Service account $account_name already exists"
    else
        gcloud iam service-accounts create $account_name \
            --display-name="Orbit Deployer Service Account"
        print_status "Service account created successfully"
    fi

    # Assign roles
    roles=(
        "roles/editor"
        "roles/container.admin"
        "roles/cloudsql.admin"
        "roles/redis.admin"
        "roles/storage.admin"
        "roles/pubsub.admin"
        "roles/iam.serviceAccountUser"
    )

    for role in "${roles[@]}"; do
        gcloud projects add-iam-policy-binding $project_id \
            --member="serviceAccount:$account_email" \
            --role="$role"
    done

    print_status "Roles assigned to service account"

    # Create and download key
    mkdir -p .secrets
    gcloud iam service-accounts keys create .secrets/gcp-key.json \
        --iam-account=$account_email

    print_status "Service account key saved to .secrets/gcp-key.json"
}

# Setup Terraform backend
setup_terraform_backend() {
    local project_id=$1

    print_step "Setting up Terraform backend"

    # Create storage bucket for Terraform state
    bucket_name="$project_id-tf-state"

    if gsutil ls -b gs://$bucket_name &> /dev/null; then
        print_status "Terraform state bucket already exists"
    else
        gsutil mb -l us-central1 gs://$bucket_name
        gsutil versioning set on gs://$bucket_name
        print_status "Terraform state bucket created"
    fi

    # Create backend configuration
    cat > infra/terraform/backend.tf << EOF
terraform {
  backend "gcs" {
    bucket = "$bucket_name"
    prefix = "terraform/state"
  }
}
EOF

    print_status "Terraform backend configuration created"
}

# Main setup function
main() {
    if [ $# -lt 1 ]; then
        echo "Usage: $0 <project-id> [project-name]"
        exit 1
    fi

    local project_id=$1
    local project_name=${2:-"Orbit Application"}

    print_status "Starting GCP setup for Orbit application"

    check_gcloud

    # Authenticate
    print_step "Please authenticate with Google Cloud"
    gcloud auth login
    gcloud auth configure-docker

    create_project $project_id "$project_name"
    enable_apis $project_id
    create_service_account $project_id "orbit-deployer"
    setup_terraform_backend $project_id

    print_status ""
    print_status "GCP setup completed successfully!"
    print_status "Next steps:"
    print_status "1. Add GCP_SA_KEY secret to GitHub Actions"
    print_status "2. Run 'terraform init' in infra/terraform directory"
    print_status "3. Run 'terraform plan' to see infrastructure changes"
    print_status "4. Run 'terraform apply' to create infrastructure"
}

main "$@"