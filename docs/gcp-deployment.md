
**docs/gcp-deployment.md**
```markdown
# GCP Deployment Guide

## Prerequisites
- Google Cloud account with billing enabled
- gcloud CLI installed and configured
- kubectl installed
- Docker installed

## Setup Steps

### 1. Project Setup
```bash
# Create a new project
gcloud projects create orbit-app --name="Orbit Application"

# Set the project as default
gcloud config set project orbit-app

# Enable required APIs
gcloud services enable \
  container.googleapis.com \
  sql-admin.googleapis.com \
  redis.googleapis.com \
  storage.googleapis.com \
  pubsub.googleapis.com \
  bigquery.googleapis.com