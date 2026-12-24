import { ID, Query, type Models } from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';
import { APPWRITE_COLLECTIONS, getAppwriteClients } from './config.ts';

/**
 * Generates the next sequential CADEFO Membership Number (e.g. CADEFO-000001)
 * using the `counters` collection in Appwrite.
 */
export async function nextMembershipNumberAppwrite(): Promise<string> {
  const { databases, databaseId } = getAppwriteClients();
  const docId = 'membership_number_seq';

  const current = await databases.getDocument<Models.DefaultDocument & { value: number }>({
    databaseId,
    collectionId: APPWRITE_COLLECTIONS.counters,
    documentId: docId,
  });

  const nextValue = Number(current.value || 0) + 1;
  await databases.updateDocument({
    databaseId,
    collectionId: APPWRITE_COLLECTIONS.counters,
    documentId: docId,
    data: { value: nextValue },
  });

  return `CADEFO-${String(nextValue).padStart(6, '0')}`;
}

export async function getSettingsMapAppwrite(): Promise<Record<string, string>> {
  const { databases, databaseId } = getAppwriteClients();
  const res = await databases.listDocuments<Models.DefaultDocument & { key: string; value: string }>(
    {
      databaseId,
      collectionId: APPWRITE_COLLECTIONS.settings,
      queries: [Query.limit(100)],
    },
  );
  const map: Record<string, string> = {};
  for (const doc of res.documents) {
    if (doc.key) map[doc.key] = doc.value;
  }
  return map;
}

export async function setSettingAppwrite(key: string, value: string): Promise<void> {
  const { databases, databaseId } = getAppwriteClients();
  const existing = await databases.listDocuments({
    databaseId,
    collectionId: APPWRITE_COLLECTIONS.settings,
    queries: [Query.equal('key', key), Query.limit(1)],
  });

  if (existing.documents[0]) {
    await databases.updateDocument({
      databaseId,
      collectionId: APPWRITE_COLLECTIONS.settings,
      documentId: existing.documents[0].$id,
      data: { value },
    });
    return;
  }

  await databases.createDocument({
    databaseId,
    collectionId: APPWRITE_COLLECTIONS.settings,
    documentId: ID.unique(),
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
  const { databases, databaseId } = getAppwriteClients();
  await databases.createDocument({
    databaseId,
    collectionId: APPWRITE_COLLECTIONS.auditLog,
    documentId: ID.unique(),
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
  const { databases, databaseId } = getAppwriteClients();
  const res = await databases.listDocuments<
    Models.DefaultDocument & { fullName: string; membershipNumber: string; status: string }
  >({
    databaseId,
    collectionId: APPWRITE_COLLECTIONS.members,
    queries: [
      Query.equal('membershipNumber', code),
      Query.equal('status', 'active'),
      Query.limit(1),
    ],
  });

  const found = res.documents[0];
  if (!found) return null;
  return {
    id: found.$id,
    membershipNumber: found.membershipNumber,
    firstName: found.fullName.split(/\s+/)[0] || found.fullName,
  };
}

export async function listPublishedPostsAppwrite(opts?: { category?: string; limit?: number }) {
  const { databases, databaseId } = getAppwriteClients();
  const queries = [
    Query.equal('status', 'published'),
    Query.orderDesc('publishedAt'),
    Query.limit(Math.min(Math.max(opts?.limit ?? 20, 1), 100)),
  ];
  if (opts?.category && opts.category !== 'All') {
    queries.push(Query.equal('category', opts.category));
  }

  const res = await databases.listDocuments({
    databaseId,
    collectionId: APPWRITE_COLLECTIONS.posts,
    queries,
  });
  return res.documents;
}

export async function getPostBySlugAppwrite(slug: string) {
  const { databases, databaseId } = getAppwriteClients();
  const res = await databases.listDocuments({
    databaseId,
    collectionId: APPWRITE_COLLECTIONS.posts,
    queries: [Query.equal('slug', slug), Query.equal('status', 'published'), Query.limit(1)],
  });
  return res.documents[0] || null;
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
