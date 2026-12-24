import { ID, Query, type Models } from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';
import { APPWRITE_COLLECTIONS, getAppwriteClients } from './config.ts';

/**
 * Generates the next sequential CADEFO Membership Number (e.g. CADEFO-000001)
 * using the `counters` table in Appwrite.
 */
export async function nextMembershipNumberAppwrite(): Promise<string> {
const { tablesDb, databaseId } = getAppwriteClients();
const rowId = 'membership-number-seq';

const current = await tablesDb.getRow<Models.DefaultRow & { value: number }>({
databaseId,
tableId: APPWRITE_COLLECTIONS.counters,
rowId,
});

const nextValue = Number(current.value || 0) + 1;
await tablesDb.updateRow({
databaseId,
tableId: APPWRITE_COLLECTIONS.counters,
rowId,
data: { value: nextValue },
});

return `CADEFO-${String(nextValue).padStart(6, '0')}`;
}

export async function getSettingsMapAppwrite(): Promise<Record<string, string>> {
const { tablesDb, databaseId } = getAppwriteClients();
const res = await tablesDb.listRows<Models.DefaultRow & { key: string; value: string }>({
databaseId,
tableId: APPWRITE_COLLECTIONS.settings,
queries: [Query.limit(100)],
});
const map: Record<string, string> = {};
for (const row of res.rows) {
if (row.key) map[row.key] = row.value;
}
return map;
}

export async function setSettingAppwrite(key: string, value: string): Promise<void> {
const { tablesDb, databaseId } = getAppwriteClients();
const existing = await tablesDb.listRows({
databaseId,
tableId: APPWRITE_COLLECTIONS.settings,
queries: [Query.equal('key', key), Query.limit(1)],
});

if (existing.rows[0]) {
await tablesDb.updateRow({
databaseId,
tableId: APPWRITE_COLLECTIONS.settings,
rowId: existing.rows[0].$id,
data: { value },
});
return;
}

await tablesDb.createRow({
databaseId,
tableId: APPWRITE_COLLECTIONS.settings,
rowId: ID.unique(),
data: { key, value },
});
}

export async function logAuditAppwrite(entry: {
actor: string;
action: string;
entity: string;
entityId?: string;
details?: string;
}): Promise<void> {
const { tablesDb, databaseId } = getAppwriteClients();
await tablesDb.createRow({
databaseId,
tableId: APPWRITE_COLLECTIONS.auditLog,
rowId: ID.unique(),
data: {
actor: entry.actor,
action: entry.action,
entity: entry.entity,
entityId: entry.entityId || null,
details: entry.details || null,
},
});
}

export async function validateReferrerAppwrite(code: string) {
const { tablesDb, databaseId } = getAppwriteClients();
const res = await tablesDb.listRows<
Models.DefaultRow & { fullName: string; membershipNumber: string; status: string }
>({
databaseId,
tableId: APPWRITE_COLLECTIONS.members,
queries: [
Query.equal('membershipNumber', code),
Query.equal('status', 'active'),
Query.limit(1),
],
});

const found = res.rows[0];
if (!found) return null;
return {
id: found.$id,
membershipNumber: found.membershipNumber,
firstName: found.fullName.split(/\s+/)[0] || found.fullName,
};
}

export async function listPublishedPostsAppwrite(opts?: { category?: string; limit?: number }) {
const { tablesDb, databaseId } = getAppwriteClients();
const queries = [
Query.equal('status', 'published'),
Query.orderDesc('publishedAt'),
Query.limit(Math.min(Math.max(opts?.limit ?? 20, 1), 100)),
];
if (opts?.category && opts.category !== 'All') {
queries.push(Query.equal('category', opts.category));
}

const res = await tablesDb.listRows({
databaseId,
tableId: APPWRITE_COLLECTIONS.posts,
queries,
});
return res.rows;
}

export async function getPostBySlugAppwrite(slug: string) {
const { tablesDb, databaseId } = getAppwriteClients();
const res = await tablesDb.listRows({
databaseId,
tableId: APPWRITE_COLLECTIONS.posts,
queries: [Query.equal('slug', slug), Query.equal('status', 'published'), Query.limit(1)],
});
return res.rows[0] || null;
}

export async function uploadBufferToAppwriteBucket(params: {
bucketId: string;
filename: string;
buffer: Buffer;
}) {
const { storage } = getAppwriteClients();
const inputFile = InputFile.fromBuffer(params.buffer, params.filename);
return storage.createFile({
bucketId: params.bucketId,
fileId: ID.unique(),
file: inputFile,
permissions: [],
});
}

export async function downloadBufferFromAppwriteBucket(params: {
bucketId: string;
fileId: string;
}): Promise<Buffer> {
const { storage } = getAppwriteClients();
const arrayBuffer = await storage.getFileDownload({
bucketId: params.bucketId,
fileId: params.fileId,
});
return Buffer.from(arrayBuffer);
}