# Appwrite Backend Setup Guide (CADEFO)

This project includes the Appwrite server SDK (`node-appwrite`), browser SDK (`appwrite`), a schema provisioning script, and repository helpers for all CADEFO collections and private storage buckets.

## 1. Create an Appwrite Project
1. Sign in to [Appwrite Cloud](https://cloud.appwrite.io) (or your self-hosted instance) and create a project named **CADEFO**.
2. Copy your **API Endpoint** (for example `https://fra.cloud.appwrite.io/v1`) and **Project ID** from **Settings**.
3. Under **Overview → Platforms**, add a **Web** platform with your Vercel domain (and `localhost` for local dev).

## 2. Create a Server API Key
1. Go to **Overview → Integrations → API keys → Create API key**.
2. Enable these scopes only (least privilege):
   - **Databases:** `databases.read`, `databases.write`, `collections.read`, `collections.write`, `attributes.read`, `attributes.write`, `indexes.read`, `indexes.write`, `documents.read`, `documents.write`
   - **Storage:** `buckets.read`, `buckets.write`, `files.read`, `files.write`
   - **Auth (optional):** `users.read`, `users.write`
3. Copy the API key and keep it strictly on the server (never prefix it with `VITE_`).

## 3. Configure Environment Variables
Add these to your local `.env` (or AI Studio **Secrets** panel) and **Vercel Project Settings → Environment Variables**:

```env
DATABASE_BACKEND=appwrite
APPWRITE_ENDPOINT=https://<region>.cloud.appwrite.io/v1
APPWRITE_PROJECT_ID=<your-project-id>
APPWRITE_API_KEY=<your-server-api-key>
APPWRITE_DATABASE_ID=cadefo_db
APPWRITE_CHAPLAIN_CVS_BUCKET_ID=chaplain_cvs
APPWRITE_CLAIM_DOCS_BUCKET_ID=insurance_claims
APPWRITE_EBOOK_BUCKET_ID=ebooks
SESSION_SECRET=<random-secret-at-least-16-chars>
ADMIN_APPWRITE_USER_ID=<appwrite-auth-user-id>

VITE_APPWRITE_ENDPOINT=https://<region>.cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=<your-project-id>
VITE_APPWRITE_DATABASE_ID=cadefo_db
```

Create the single administrator in **Appwrite → Auth → Users** with an email and password, then set `ADMIN_APPWRITE_USER_ID` to that user's ID. The admin signs in at `/adminlogin` using those Appwrite credentials. The server API key needs Auth `users.read`/`users.write` permissions to read the admin profile and delete the temporary Appwrite session created during login.

## 4. Provision Database, Collections & Private Buckets
Run the idempotent setup script once after configuring the variables above:

```bash
npm run appwrite:setup
```

This creates:
- Database: `cadefo_db`
- **14 Collections:** `counters`, `members`, `payments`, `fee_ledger`, `referral_rewards`, `settings`, `chaplain_applications`, `insurance_members`, `insurance_claims`, `posts`, `contact_messages`, `bookshop_waitlist`, `audit_log`, `email_outbox` (with unique/key indexes; public read enabled **only** on `posts`, all others locked to server API key)
- **3 Private Encrypted Buckets:** `chaplain_cvs` (PDF, 5 MB), `insurance_claims` (PDF/JPG/PNG, 5 MB), `ebooks` (PDF, 20 MB)
- Initial `membership_number_seq` counter (`0`) and default foundation settings
