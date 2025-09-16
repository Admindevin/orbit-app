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

# Backup database
backup_database() {
    local project_id=$1
    local instance_name=$2
    local backup_name="orbit-backup-$(date +%Y%m%d-%H%M%S)"
    
    print_status "Creating database backup: $backup_name"
    
    gcloud sql backups create --async \
        --instance=$instance_name \
        --description="Scheduled backup of Orbit database" \
        --project=$project_id
    
    print_status "Database backup initiated successfully"
}

# Backup Redis
backup_redis() {
    local project_id=$1
    local instance_name=$2
    
    print_status "Initiating Redis backup..."
    
    # For Memorystore Redis, backups are managed automatically
    # This would export data to Cloud Storage if needed
    print_warning "Redis backups are managed automatically by Google Cloud Memorystore"
}

# Backup file storage
backup_storage() {
    local bucket_name=$1
    local backup_folder="backups/$(date +%Y/%m/%d)"
    
    print_status "Backing up storage bucket: $bucket_name"
    
    # Create a snapshot of the bucket by copying to backup location
    gsutil -m rsync -r gs://$bucket_name/ gs://$bucket_name/$backup_folder/
    
    print_status "Storage backup completed successfully"
}

# Create a full backup
full_backup() {
    local project_id=$1
    local sql_instance=$2
    local redis_instance=$3
    local storage_bucket=$4
    
    if [[ -z "$project_id" || -z "$sql_instance" ]]; then
        print_error "Usage: $0 full <project-id> <sql-instance> [redis-instance] [storage-bucket]"
        exit 1
    fi
    
    print_status "Starting full backup procedure..."
    
    backup_database $project_id $sql_instance
    
    if [[ -n "$redis_instance" ]]; then
        backup_redis $project_id $redis_instance
    fi
    
    if [[ -n "$storage_bucket" ]]; then
        backup_storage $storage_bucket
    fi
    
    print_status "Full backup completed successfully!"
}

# Restore from backup
restore_backup() {
    local project_id=$1
    local sql_instance=$2
    local backup_id=$3
    
    if [[ -z "$project_id" || -z "$sql_instance" || -z "$backup_id" ]]; then
        print_error "Usage: $0 restore <project-id> <sql-instance> <backup-id>"
        exit 1
    fi
    
    print_status "Restoring database from backup: $backup_id"
    
    # First create a new instance from the backup
    local new_instance="${sql_instance}-restored-$(date +%Y%m%d)"
    
    gcloud sql instances create $new_instance \
        --source-instance=$sql_instance \
        --backup-id=$backup_id \
        --project=$project_id
    
    print_status "Restored instance created: $new_instance"
    print_warning "Remember to update your application to use the new instance"
}

# List available backups
list_backups() {
    local project_id=$1
    local sql_instance=$2
    
    if [[ -z "$project_id" || -z "$sql_instance" ]]; then
        print_error "Usage: $0 list <project-id> <sql-instance>"
        exit 1
    fi
    
    print_status "Available backups for instance: $sql_instance"
    
    gcloud sql backups list --instance=$sql_instance --project=$project_id
}

# Main backup function
main() {
    case "${1:-}" in
        "full")
            full_backup "$2" "$3" "$4" "$5"
            ;;
        "restore")
            restore_backup "$2" "$3" "$4"
            ;;
        "list")
            list_backups "$2" "$3"
            ;;
        *)
            echo "Usage: $0 {full <project-id> <sql-instance> [redis] [storage]|restore <project-id> <sql-instance> <backup-id>|list <project-id> <sql-instance>}"
            exit 1
            ;;
    esac
}

main "$@"