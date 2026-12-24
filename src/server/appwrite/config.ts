import { createHash } from 'node:crypto';
import { Client, TablesDB, Storage, Users } from 'node-appwrite';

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
  tablesDb: TablesDB;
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

const TRANSIENT_NETWORK_CODES = new Set([
'ENOTFOUND',
'EAI_AGAIN',
'ECONNRESET',
'ECONNREFUSED',
'ETIMEDOUT',
'EPIPERESET',
]);

function isTransientNetworkError(err: unknown): boolean {
if (!err || typeof err !== 'object') return false;
const cause = (err as { cause?: unknown }).cause;
const code = (cause && typeof cause === 'object' ? (cause as { code?: unknown }).code : undefined);
if (typeof code === 'string' && TRANSIENT_NETWORK_CODES.has(code)) return true;
// Undici surfaces DNS blips as "fetch failed" without a usable message otherwise.
const message = (err as { message?: unknown }).message;
return typeof message === 'string' && /fetch failed|socket hang up/i.test(message);
}

/**
 * Retries Appwrite SDK calls on transient DNS/socket failures so a single
 * resolver hiccup does not surface as a 500 to the browser.
 */
function withRetry<TArgs extends unknown[], TResult>(
fn: (...args: TArgs) => Promise<TResult>,
retries = 3,
): (...args: TArgs) => Promise<TResult> {
return async (...args: TArgs) => {
let lastError: unknown;
for (let attempt = 0; attempt <= retries; attempt++) {
try {
return await fn(...args);
} catch (err) {
if (!isTransientNetworkError(err) || attempt === retries) throw err;
lastError = err;
await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
}
}
throw lastError;
};
}

function withServiceRetry<TService extends object>(service: TService): TService {
return new Proxy(service, {
get(target, property, receiver) {
const value = Reflect.get(target, property, receiver);
if (typeof value !== 'function') return value;
return withRetry(value.bind(target) as (...args: unknown[]) => Promise<unknown>);
},
});
}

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

  // Include a non-reversible digest of the API key so rotating credentials invalidates the cache.
const signature = `${env.endpoint}|${env.projectId}|${env.databaseId}|${env.buckets.chaplainCvs}|${env.buckets.claimDocs}|${env.buckets.ebooks}|${createHash('sha256').update(env.apiKey).digest('hex')}`;
  if (cachedClients && cachedKeySignature === signature) {
    return cachedClients;
  }

  const client = new Client()
    .setEndpoint(env.endpoint)
    .setProject(env.projectId)
    .setKey(env.apiKey);

  cachedClients = {
  client,
  tablesDb: withServiceRetry(new TablesDB(client)),
  storage: withServiceRetry(new Storage(client)),
  users: withServiceRetry(new Users(client)),
  databaseId: env.databaseId,
  buckets: env.buckets,
};
  cachedKeySignature = signature;

  return cachedClients;
}
