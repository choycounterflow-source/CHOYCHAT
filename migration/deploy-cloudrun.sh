#!/usr/bin/env bash
# ============================================================================
# Choy Chat — Firebase to Google Cloud (GCS Export + Cloud Run Deploy) Script
#
# Prerequisites:
#   - Google Cloud CLI (gcloud) installed & authenticated: gcloud auth login
#   - Billing enabled on TARGET_PROJECT_ID (for Cloud Run / Cloud SQL / GCS)
#
# Usage:
#   export SOURCE_FIREBASE_PROJECT="project-4e8c47f9-44e5-492a-8fb"
#   export SOURCE_FIRESTORE_DB="ai-studio-choychatsecretch-2a5a8203-e649-40fa-9d90-16d38c56019e"
#   export TARGET_GCP_PROJECT="your-google-cloud-project-id"
#   export GCP_REGION="asia-southeast1"
#   export SERVICE_NAME="choy-chat"
#   export DATABASE_URL="postgresql://user:pass@host:5432/choychat?sslmode=require"
#   bash migration/deploy-cloudrun.sh
# ============================================================================

set -euo pipefail

SOURCE_FIREBASE_PROJECT="${SOURCE_FIREBASE_PROJECT:-project-4e8c47f9-44e5-492a-8fb}"
SOURCE_FIRESTORE_DB="${SOURCE_FIRESTORE_DB:-ai-studio-choychatsecretch-2a5a8203-e649-40fa-9d90-16d38c56019e}"
TARGET_GCP_PROJECT="${TARGET_GCP_PROJECT:-$SOURCE_FIREBASE_PROJECT}"
GCP_REGION="${GCP_REGION:-asia-southeast1}"
SERVICE_NAME="${SERVICE_NAME:-choy-chat}"
EXPORT_BUCKET="${EXPORT_BUCKET:-gs://${TARGET_GCP_PROJECT}-firestore-backup}"

echo "=== Step 1: Set Active Google Cloud Project (${TARGET_GCP_PROJECT}) ==="
gcloud config set project "${TARGET_GCP_PROJECT}"

echo "=== Step 2: Enable Required Google Cloud APIs ==="
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  sqladmin.googleapis.com \
  firestore.googleapis.com \
  storage.googleapis.com

echo "=== Step 3: Export Firebase Firestore Snapshot to Google Cloud Storage ==="
if ! gcloud storage buckets describe "${EXPORT_BUCKET}" >/dev/null 2>&1; then
  gcloud storage buckets create "${EXPORT_BUCKET}" --location="${GCP_REGION}"
fi
EXPORT_PATH="${EXPORT_BUCKET}/export-$(date +%Y%m%d-%H%M%S)"
echo "Exporting Firestore (${SOURCE_FIRESTORE_DB}) -> ${EXPORT_PATH} ..."
gcloud firestore export "${EXPORT_PATH}" \
  --project="${SOURCE_FIREBASE_PROJECT}" \
  --database="${SOURCE_FIRESTORE_DB}" || echo "Skipped GCS export (check IAM/billing on source project)."

echo "=== Step 4: Migrate Firestore Records into Google Cloud SQL (if DATABASE_URL is set) ==="
if [[ -n "${DATABASE_URL:-}" ]]; then
  export GCP_ACCESS_TOKEN
  GCP_ACCESS_TOKEN="$(gcloud auth print-access-token)"
  node migration/migrate-firebase-to-gcp.mjs --from-firestore
else
  echo "DATABASE_URL not set; skipping automatic Cloud SQL data import."
fi

echo "=== Step 5: Build & Deploy Choy Chat Container to Google Cloud Run ==="
ENV_VARS="NODE_ENV=production,HOST=0.0.0.0,DISABLE_HMR=true"
if [[ -n "${DATABASE_URL:-}" ]]; then
  ENV_VARS="${ENV_VARS},DATABASE_URL=${DATABASE_URL}"
fi
if [[ -n "${GEMINI_API_KEY:-}" ]]; then
  ENV_VARS="${ENV_VARS},GEMINI_API_KEY=${GEMINI_API_KEY}"
fi

gcloud run deploy "${SERVICE_NAME}" \
  --source . \
  --region "${GCP_REGION}" \
  --port 7860 \
  --allow-unauthenticated \
  --memory 1Gi \
  --set-env-vars "${ENV_VARS}"

echo "=== Deployment Complete! ==="
gcloud run services describe "${SERVICE_NAME}" --region "${GCP_REGION}" --format="value(status.url)"
