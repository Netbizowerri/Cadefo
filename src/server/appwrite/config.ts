import { Client, Databases, Storage, Users } from 'node-appwrite';

export const APPWRITE_COLLECTIONS = {
  counters: 'counters',
  members: 'members',
  payments: 'payments',
  feeLedger: 'fee_ledger',
  referralRewards: 'referral_rewards',
  settings: 'settings',
  chaplainApplications: 'chaplain_applications',
  insuranceMembers: 'insurance_members',
  insuranceClaims: 'insurance_claims',
  posts: 'posts',
  contactMessages: 'contact_messages',
  bookshopWaitlist: 'bookshop_waitlist',
  auditLog: 'audit_log',
  emailOutbox: 'email_outbox',
} as const;

export function getAppwriteEnv() {
  const endpoint = (process.env['APPWRITE_ENDPOINT'] || '').trim();
  const projectId = (process.env['APPWRITE_PROJECT_ID'] || '').trim();
  const apiKey = (process.env['APPWRITE_API_KEY'] || '').trim();
  const databaseId = (process.env['APPWRITE_DATABASE_ID'] || 'cadefo_db').trim();
  const chaplainCvsBucketId = (
    process.env['APPWRITE_CHAPLAIN_CVS_BUCKET_ID'] || 'chaplain_cvs'
  ).trim();
  const claimDocsBucketId = (
    process.env['APPWRITE_CLAIM_DOCS_BUCKET_ID'] || 'insurance_claims'
  ).trim();
  const ebookBucketId = (process.env['APPWRITE_EBOOK_BUCKET_ID'] || 'ebooks').trim();

  return {
    endpoint,
    projectId,
    apiKey,
    databaseId,
    buckets: {
      chaplainCvs: chaplainCvsBucketId,
      claimDocs: claimDocsBucketId,
      ebooks: ebookBucketId,
    },
  };
}

export function isAppwriteConfigured(): boolean {
  const { endpoint, projectId, apiKey } = getAppwriteEnv();
  return Boolean(endpoint && projectId && apiKey);
}

export function isCloudSqlConfigured(): boolean {
  const host = (process.env['SQL_HOST'] || '').trim();
  const user = (process.env['SQL_USER'] || '').trim();
  const database = (process.env['SQL_DB_NAME'] || '').trim();
  return Boolean(host && user && database);
}

export function getActiveBackend(): 'appwrite' | 'cloudsql' {
  const preferred = (process.env['DATABASE_BACKEND'] || '').trim().toLowerCase();
  if (preferred === 'appwrite') {
    // Keep Appwrite selected even if incomplete so callers fail with a clear
    // "Appwrite is not configured" message instead of attempting Cloud SQL.
    return 'appwrite';
  }
  if (preferred === 'cloudsql') {
    return 'cloudsql';
  }
  if (isAppwriteConfigured()) {
    return 'appwrite';
  }
  return isCloudSqlConfigured() ? 'cloudsql' : 'appwrite';
}

export interface AppwriteServerClients {
  client: Client;
  databases: Databases;
  storage: Storage;
  users: Users;
  databaseId: string;
  buckets: {
    chaplainCvs: string;
    claimDocs: string;
    ebooks: string;
  };
}

let cachedClients: AppwriteServerClients | null = null;
let cachedKeySignature = '';

/**
 * Returns memoized server-side Appwrite SDK clients configured via environment variables.
 * Never call from browser/client code — requires server-side APPWRITE_API_KEY.
 */
export function getAppwriteClients(): AppwriteServerClients {
  const env = getAppwriteEnv();
  if (!env.endpoint || !env.projectId || !env.apiKey) {
    throw new Error(
      'Appwrite is not configured. Set APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, and APPWRITE_API_KEY in your environment.',
    );
  }

  const signature = `${env.endpoint}|${env.projectId}|${env.databaseId}|${env.buckets.chaplainCvs}|${env.buckets.claimDocs}|${env.buckets.ebooks}`;
  if (cachedClients && cachedKeySignature === signature) {
    return cachedClients;
  }

  const client = new Client()
    .setEndpoint(env.endpoint)
    .setProject(env.projectId)
    .setKey(env.apiKey);

  cachedClients = {
    client,
    databases: new Databases(client),
    storage: new Storage(client),
    users: new Users(client),
    databaseId: env.databaseId,
    buckets: env.buckets,
  };
  cachedKeySignature = signature;

  return cachedClients;
}
