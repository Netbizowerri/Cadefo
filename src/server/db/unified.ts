import { eq, and, or, ilike, desc, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  members,
  payments,
  feeLedger,
  referralRewards,
  adminUsers,
  auditLog,
  emailOutbox,
  chaplainApplications,
  insuranceMembers,
  insuranceClaims,
  posts,
  contactMessages,
  bookshopWaitlist,
  settings,
} from '../../db/schema.ts';
import {
  getActiveBackend,
  getAppwriteClients,
  APPWRITE_COLLECTIONS,
} from '../appwrite/config.ts';
import {
  nextMembershipNumberAppwrite,
  getSettingsMapAppwrite,
  setSettingAppwrite,
  logAuditAppwrite,
  validateReferrerAppwrite,
  listPublishedPostsAppwrite,
  getPostBySlugAppwrite,
  uploadBufferToAppwriteBucket,
  downloadBufferFromAppwriteBucket,
} from '../appwrite/repository.ts';
import { ID, Query } from 'node-appwrite';
import type { Models } from 'node-appwrite';

export type MemberRow = typeof members.$inferSelect;
export type PaymentRow = typeof payments.$inferSelect;
export type FeeLedgerRow = typeof feeLedger.$inferSelect;
export type ReferralRewardRow = typeof referralRewards.$inferSelect;
export type AdminUserRow = typeof adminUsers.$inferSelect;
export type AuditLogRow = typeof auditLog.$inferSelect;
export type EmailOutboxRow = typeof emailOutbox.$inferSelect;
export type ChaplainApplicationRow = typeof chaplainApplications.$inferSelect;
export type InsuranceMemberRow = typeof insuranceMembers.$inferSelect;
export type InsuranceClaimRow = typeof insuranceClaims.$inferSelect;
export type PostRow = typeof posts.$inferSelect;
export type ContactMessageRow = typeof contactMessages.$inferSelect;
export type BookshopWaitlistRow = typeof bookshopWaitlist.$inferSelect;
export type SettingsRow = typeof settings.$inferSelect;

export function useAppwrite(): boolean {
  return getActiveBackend() === 'appwrite';
}

function appwriteDocToPlain(doc: Models.Document): Record<string, unknown> {
  return { id: doc.$id, ...doc };
}

async function appwriteList<T extends Models.Document>(
  collectionId: string,
  queries: unknown[] = [],
  limit = 100,
) {
  const { databases, databaseId } = getAppwriteClients();
  const res = await databases.listDocuments<T>({
    databaseId,
    collectionId,
    queries: [...(queries as string[]), Query.limit(limit) as unknown as string],
  });
  return res.documents.map(appwriteDocToPlain);
}

async function appwriteGetOne<T extends Models.Document>(
  collectionId: string,
  queries: unknown[],
) {
  const docs = await appwriteList<T>(collectionId, queries, 1);
  return docs[0] ?? null;
}

async function appwriteCreate<T extends Models.Document>(
  collectionId: string,
  data: Record<string, unknown>,
) {
  const { databases, databaseId } = getAppwriteClients();
  const doc = await databases.createDocument<T>({
    databaseId,
    collectionId,
    documentId: ID.unique(),
    data: data as unknown as any,
  });
  return appwriteDocToPlain(doc);
}

async function appwriteUpdate<T extends Models.Document>(
  collectionId: string,
  documentId: string,
  data: Record<string, unknown>,
) {
  const { databases, databaseId } = getAppwriteClients();
  const doc = await databases.updateDocument<T>({
    databaseId,
    collectionId,
    documentId,
    data: data as unknown as any,
  });
  return appwriteDocToPlain(doc);
}

async function appwriteDelete(collectionId: string, documentId: string) {
  const { databases, databaseId } = getAppwriteClients();
  await databases.deleteDocument({ databaseId, collectionId, documentId });
}

// ═════════════════════════════════════════════════════════════════════════════
// SETTINGS — unified (Appwrite when DATABASE_BACKEND=appwrite, Drizzle otherwise)
// ═════════════════════════════════════════════════════════════════════════════

export async function getSettingsMapUnified(): Promise<Record<string, string>> {
  if (useAppwrite()) {
    return getSettingsMapAppwrite();
  }
  const rows = await db.select().from(settings);
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

export async function setSettingUnified(key: string, value: string): Promise<void> {
  if (useAppwrite()) {
    await setSettingAppwrite(key, value);
    return;
  }
  await db.insert(settings).values({ key, value }).onConflictDoNothing({ target: settings.key });
}

// ═════════════════════════════════════════════════════════════════════════════
// PUBLIC POSTS — unified (Appwrite when DATABASE_BACKEND=appwrite, Drizzle otherwise)
// ═════════════════════════════════════════════════════════════════════════════

export async function getPublishedPostsUnified(opts?: {
  category?: string;
  limit?: number;
  offset?: number;
}): Promise<PostRow[]> {
  if (useAppwrite()) {
    return (await listPublishedPostsAppwrite({
      category: opts?.category,
      limit: opts?.limit,
    })) as unknown as PostRow[];
  }
  const filters = [eq(posts.status, 'published')];
  if (opts?.category && opts.category !== 'All') {
    filters.push(eq(posts.category, opts.category));
  }
  return db
    .select()
    .from(posts)
    .where(and(...filters))
    .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
    .limit(opts?.limit ?? 20)
    .offset(opts?.offset ?? 0);
}

export async function getPostBySlugUnified(slug: string): Promise<PostRow | null> {
  if (useAppwrite()) {
    return (await getPostBySlugAppwrite(slug)) as unknown as PostRow | null;
  }
  const [row] = await db
    .select()
    .from(posts)
    .where(and(eq(posts.slug, slug), eq(posts.status, 'published')))
    .limit(1);
  return row ?? null;
}