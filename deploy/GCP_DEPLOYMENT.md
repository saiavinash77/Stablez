# Stablez GCP Deployment Guide

This guide covers deploying Stablez to Google Cloud Platform (GCP) in a safe, production-ready way— **without sharing any account credentials!**

---

## Prerequisites
1. A Google Cloud Platform account
2. [Google Cloud SDK (gcloud CLI)](https://cloud.google.com/sdk/docs/install) installed locally
3. Docker installed locally (for building images)
4. A GitHub/GitLab repo for your code (optional, for CI/CD)

---

## Deployment Steps (Safe & Self-Service)

### 1. Set Up GCP Project
1. Go to [GCP Console](https://console.cloud.google.com/)
2. Create a new project (e.g., `stablez-prod`)
3. Enable the following APIs:
   - Cloud Run Admin API
   - Cloud SQL Admin API
   - Cloud Storage API
   - Cloud Build API
   - Secrets Manager API
4. Note your **Project ID** (you'll need this later!)

---

### 2. Set Up Cloud SQL (PostgreSQL)
1. Go to **Cloud SQL** in GCP Console
2. Create a new PostgreSQL instance
   - Instance ID: `stablez-db`
   - Password: Save this in a secure place!
   - Region: Choose a region close to you
   - Machine type: Start with `db-f1-micro` (low cost for testing)
3. Once created, create a database named `stablez_db`
4. Go to **Connections** > **Public IP** > **Add Network** and add `0.0.0.0/0` (for testing only— restrict this later!)
5. Note your **Connection Name** (e.g., `project:region:stablez-db`)

---

### 3. Set Up Cloud Storage (File Storage)
1. Go to **Cloud Storage** in GCP Console
2. Create a new bucket:
   - Name: `stablez-files-YOUR-PROJECT-ID` (must be globally unique!)
   - Region: Same as your Cloud SQL instance
   - Access control: Fine-grained
3. Note your bucket name!

---

### 4. Store Secrets in Secrets Manager
1. Go to **Secrets Manager** in GCP Console
2. Create the following secrets:
   - `stablez-db-url`: Full DB URL (e.g., `postgresql://user:password@//cloudsql/project:region:stablez-db/stablez_db`)
   - `stablez-secret-key`: A random JWT secret key (generate using `openssl rand -hex 32`)
   - `stablez-nvidia-api-key`: Your NVIDIA NIM API key
   - `stablez-deepgram-api-key`: Your Deepgram API key
   - `stablez-elevenlabs-api-key`: Your ElevenLabs API key
   - `stablez-gcs-bucket`: Your Cloud Storage bucket name

---

### 5. Build & Push Docker Images
First, authenticate Docker with GCP:
```bash
gcloud auth configure-docker
```

Then build and push images:
```bash
# Build backend
cd backend
docker build -t gcr.io/YOUR-PROJECT-ID/stablez-backend:latest .
docker push gcr.io/YOUR-PROJECT-ID/stablez-backend:latest

# Build frontend
cd ../frontend
docker build -t gcr.io/YOUR-PROJECT-ID/stablez-frontend:latest .
docker push gcr.io/YOUR-PROJECT-ID/stablez-frontend:latest
```

---

### 6. Deploy to Cloud Run

#### Deploy Backend
1. Go to **Cloud Run** in GCP Console
2. Create a new service:
   - Container image URL: `gcr.io/YOUR-PROJECT-ID/stablez-backend:latest`
   - Service name: `stablez-backend`
   - Region: Same as your DB
   - Authentication: Allow unauthenticated invocations (for testing; add auth later)
   - Container port: `8000`
   - Secrets: Mount all secrets from Secrets Manager as environment variables
3. Deploy!

#### Deploy Frontend
1. Create another Cloud Run service:
   - Container image URL: `gcr.io/YOUR-PROJECT-ID/stablez-frontend:latest`
   - Service name: `stablez-frontend`
   - Region: Same as above
   - Authentication: Allow unauthenticated invocations
   - Container port: `3000`
   - Environment variable: `NEXT_PUBLIC_API_URL` = Backend Cloud Run URL
2. Deploy!

---

### 7. Apply Database Migrations
1. From your local machine, connect to Cloud SQL:
   ```bash
   gcloud sql connect stablez-db --user=postgres
   ```
2. Apply migrations in order:
   ```bash
   psql -h localhost -p 5432 -U postgres -d stablez_db -f backend/migrations/002_interview_system_schema.sql
   psql -h localhost -p 5432 -U postgres -d stablez_db -f backend/migrations/003_onboarding_chat.sql
   psql -h localhost -p 5432 -U postgres -d stablez_db -f backend/migrations/004_job_campaigns.sql
   psql -h localhost -p 5432 -U postgres -d stablez_db -f backend/migrations/005_communities.sql
   psql -h localhost -p 5432 -U postgres -d stablez_db -f backend/migrations/006_add_profession_company_communities.sql
   ```

---

### 8. (Optional) Set Up CI/CD with Cloud Build
Create a `cloudbuild.yaml` file in project root to auto-deploy on push:
```yaml
steps:
  # Build backend
  - name: 'gcr.io/cloud-builders/docker'
    args: ['build', '-t', 'gcr.io/$PROJECT_ID/stablez-backend:$COMMIT_SHA', './backend']
  # Push backend
  - name: 'gcr.io/cloud-builders/docker'
    args: ['push', 'gcr.io/$PROJECT_ID/stablez-backend:$COMMIT_SHA']
  # Deploy backend to Cloud Run
  - name: 'gcr.io/cloud-builders/gcloud'
    args: ['run', 'deploy', 'stablez-backend', '--image', 'gcr.io/$PROJECT_ID/stablez-backend:$COMMIT_SHA', '--platform', 'managed', '--region', 'us-central1']
  # Build frontend
  - name: 'gcr.io/cloud-builders/docker'
    args: ['build', '-t', 'gcr.io/$PROJECT_ID/stablez-frontend:$COMMIT_SHA', './frontend']
  # Push frontend
  - name: 'gcr.io/cloud-builders/docker'
    args: ['push', 'gcr.io/$PROJECT_ID/stablez-frontend:$COMMIT_SHA']
  # Deploy frontend to Cloud Run
  - name: 'gcr.io/cloud-builders/gcloud'
    args: ['run', 'deploy', 'stablez-frontend', '--image', 'gcr.io/$PROJECT_ID/stablez-frontend:$COMMIT_SHA', '--platform', 'managed', '--region', 'us-central1']
images:
  - 'gcr.io/$PROJECT_ID/stablez-backend:$COMMIT_SHA'
  - 'gcr.io/$PROJECT_ID/stablez-frontend:$COMMIT_SHA'
```

---

## Security Best Practices (IMPORTANT!)
- **Never commit secrets to Git!** Use GCP Secrets Manager or environment variables
- **Restrict Cloud SQL access** to Cloud Run IPs only (don't leave it open to 0.0.0.0/0)
- **Use IAM roles** to limit permissions
- **Enable Cloud Audit Logs** to track access
- **Rotate secrets regularly**
