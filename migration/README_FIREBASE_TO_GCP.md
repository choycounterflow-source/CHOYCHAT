# Firebase to Google Cloud Migration Package

Kini ang kumpletong migration files para ibalhin ang imong **Choy Chat** gikan sa **Firebase Firestore** ngadto sa **Google Cloud (Cloud SQL PostgreSQL + Cloud Run + Cloud Storage)**.

## Mga Files sulod sa `/migration/`
1. **`migration/cloud_sql_schema.sql`** — Kompleto nga PostgreSQL schema para sa Google Cloud SQL (tanang tables sa app: `app_users`, `app_posts`, `app_messages`, `app_ledger`, `app_knowledge`, `app_settings`, `app_announcements`, `app_user_dashboards`, ug uban pa).
2. **`migration/migrate-firebase-to-gcp.mjs`** — Node.js script nga mobasa sa imong Firebase Firestore collections (`cloud_accounts`, `settings`, `cloud_newsfeed_config`, `cloud_announcements`, `ledger`, `knowledge`, `posts`, `messages`) o gikan sa exported JSON backup file, ug i-import direkta ngadto sa Google Cloud SQL (`DATABASE_URL`).
3. **`migration/deploy-cloudrun.sh`** — One-command `gcloud` script para mag-export sa Firestore padulong sa Google Cloud Storage bucket, mo-import sa Cloud SQL, ug mo-deploy sa imong Docker container ngadto sa **Google Cloud Run**.

---

## Step-by-Step Giya sa Pag-migrate

### Option A: Direct Firestore → Google Cloud SQL + Cloud Run (Recommended)
1. Siguroha nga naka-install ang **Google Cloud CLI (`gcloud`)** ug naka-login ka:
   ```bash
   gcloud auth login
   ```
2. I-set ang imong Google Cloud Project ug PostgreSQL `DATABASE_URL` (gikan sa Cloud SQL):
   ```bash
   export TARGET_GCP_PROJECT="project-4e8c47f9-44e5-492a-8fb"
   export DATABASE_URL="postgresql://USER:PASSWORD@CLOUD_SQL_IP:5432/choychat?sslmode=require"
   ```
3. I-test una ang migration gamit ang `--dry-run` (walay mausab sa database):
   ```bash
   export GCP_ACCESS_TOKEN="$(gcloud auth print-access-token)"
   node migration/migrate-firebase-to-gcp.mjs --from-firestore --dry-run
   ```
4. Kung okay na ang counts, i-run ang tinuod nga migration + Cloud Run deploy:
   ```bash
   bash migration/deploy-cloudrun.sh
   ```

### Option B: JSON Backup Export → Google Cloud SQL (Kung walay direct Firestore IAM token)
1. Sa Choy Chat **Security Studio**, i-export ang imong JSON backup file (pananglitan `choychat-backup.json`).
2. I-run ang schema ug importer sa imong Cloud SQL database:
   ```bash
   export DATABASE_URL="postgresql://USER:PASSWORD@CLOUD_SQL_IP:5432/choychat?sslmode=require"
   psql "$DATABASE_URL" -f migration/cloud_sql_schema.sql
   node migration/migrate-firebase-to-gcp.mjs --from-json ./choychat-backup.json
   ```

### Pahinumdom sa Firebase Auth Human sa Deploy
Inig human og deploy sa Google Cloud Run, kopyaha ang bag-ong `.run.app` URL ug idugang kini sa:
**Firebase Console → Authentication → Settings → Authorized domains** aron padayon nga mogana ang Google Sign-In.
