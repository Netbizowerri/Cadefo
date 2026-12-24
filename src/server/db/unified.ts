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
export type PostInsert = typeof posts.$inferInsert;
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
  await db
    .insert(settings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value, updatedAt: new Date() },
    });
}

export async function logAuditUnified(entry: {
  actor: string;
  action: string;
  entity: string;
  entityId?: string;
  details?: string;
}): Promise<void> {
  if (useAppwrite()) {
    await logAuditAppwrite(entry);
    return;
  }
  await db.insert(auditLog).values({
    actor: entry.actor,
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId ?? null,
    details: entry.details ?? null,
  });
}

// ═════════════════════════════════════════════════════════════════════════════
// PUBLIC POSTS — unified (Appwrite when DATABASE_BACKEND=appwrite, Drizzle otherwise)
// ═════════════════════════════════════════════════════════════════════════════

export interface PostsPage {
  posts: PostRow[];
  total: number;
}

export async function getPublishedPostsUnified(opts?: {
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<PostsPage> {
  if (useAppwrite()) {
    const { databases, databaseId } = getAppwriteClients();
    const queries: string[] = [
      Query.equal('status', 'published'),
      Query.orderDesc('publishedAt'),
    ];
    if (opts?.category && opts.category !== 'All') {
      queries.push(Query.equal('category', opts.category));
    }
    if (opts?.search) {
      queries.push(
        Query.or([
          Query.contains('title', opts.search),
          Query.contains('excerpt', opts.search),
        ]),
      );
    }
    const limit = Math.min(Math.max(opts?.limit ?? 20, 1), 100);
    const offset = Math.max(opts?.offset ?? 0, 0);
    queries.push(Query.limit(limit));
    if (offset > 0) {
      queries.push(Query.offset(offset));
    }

    const res = await databases.listDocuments<
      Models.DefaultDocument & PostRow
    >({
      databaseId,
      collectionId: APPWRITE_COLLECTIONS.posts,
      queries,
    });

    return {
      posts: res.documents.map(appwriteDocToPlain) as PostRow[],
      total: res.total,
    };
  }

  const filters = [eq(posts.status, 'published')];
  if (opts?.category && opts.category !== 'All') {
    filters.push(eq(posts.category, opts.category));
  }
  if (opts?.search) {
    filters.push(
      or(
        ilike(posts.title, `%${opts.search}%`),
        ilike(posts.excerpt, `%${opts.search}%`),
      )!,
    );
  }

  const [postsRows, countResult] = await Promise.all([
    db
      .select()
      .from(posts)
      .where(and(...filters))
      .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
      .limit(opts?.limit ?? 20)
      .offset(opts?.offset ?? 0),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(posts)
      .where(and(...filters)),
  ]);

  return {
    posts: postsRows,
    total: countResult[0]?.count ?? 0,
  };
}

export async function getPostBySlugUnified(slug: string): Promise<PostRow | null> {
  if (useAppwrite()) {
    const doc = await getPostBySlugAppwrite(slug);
    return doc ? (appwriteDocToPlain(doc) as unknown as PostRow) : null;
  }
  const [row] = await db
    .select()
    .from(posts)
    .where(and(eq(posts.slug, slug), eq(posts.status, 'published')))
    .limit(1);
  return row ?? null;
}

export async function getRelatedPostsUnified(
  slug: string,
  currentId: string | number,
): Promise<PostRow[]> {
  if (useAppwrite()) {
    const { databases, databaseId } = getAppwriteClients();
    // Fetch one extra so excluding the current post still yields up to 3 results.
    const res = await databases.listDocuments<Models.DefaultDocument & PostRow>({
      databaseId,
      collectionId: APPWRITE_COLLECTIONS.posts,
      queries: [
        Query.equal('status', 'published'),
        Query.orderDesc('publishedAt'),
        Query.limit(4),
      ],
    });
    return res.documents
      .map(appwriteDocToPlain)
      .filter((p) => String(p.id) !== String(currentId))
      .slice(0, 3) as unknown as PostRow[];
  }
  const [current] = await db
    .select()
    .from(posts)
    .where(eq(posts.slug, slug))
    .limit(1);
  if (!current) return [];
  return db
    .select()
    .from(posts)
    .where(and(eq(posts.status, 'published'), sql`${posts.id} <> ${current.id}`))
    .orderBy(desc(posts.publishedAt))
    .limit(3);
}

// ═════════════════════════════════════════════════════════════════════════════
// ADMIN POSTS — unified (Appwrite when DATABASE_BACKEND=appwrite, Drizzle otherwise)
// ══════════════════════════════════════════════════════════════════════════════

export async function getAllPostsUnified(opts?: {
  limit?: number;
  offset?: number;
}): Promise<PostsPage> {
  if (useAppwrite()) {
    const { databases, databaseId } = getAppwriteClients();
    const queries: string[] = [Query.orderDesc('$createdAt')];
    const limit = Math.min(Math.max(opts?.limit ?? 50, 1), 100);
    const offset = Math.max(opts?.offset ?? 0, 0);
    queries.push(Query.limit(limit));
    if (offset > 0) {
      queries.push(Query.offset(offset));
    }

    const res = await databases.listDocuments<
      Models.DefaultDocument & PostRow
    >({
      databaseId,
      collectionId: APPWRITE_COLLECTIONS.posts,
      queries,
    });

    return {
      posts: res.documents.map(appwriteDocToPlain) as PostRow[],
      total: res.total,
    };
  }

  const [postsRows, countResult] = await Promise.all([
    db
      .select()
      .from(posts)
      .orderBy(desc(posts.createdAt))
      .limit(opts?.limit ?? 50)
      .offset(opts?.offset ?? 0),
    db.select({ count: sql<number>`count(*)::int` }).from(posts),
  ]);

  return {
    posts: postsRows,
    total: countResult[0]?.count ?? 0,
  };
}

export async function createPostUnified(data: Partial<PostInsert>): Promise<PostRow> {
  if (useAppwrite()) {
    const { databases, databaseId } = getAppwriteClients();
    const doc = await databases.createDocument({
      databaseId,
      collectionId: APPWRITE_COLLECTIONS.posts,
      documentId: ID.unique(),
      data: data as unknown as any,
    });
    return appwriteDocToPlain(doc) as unknown as PostRow;
  }
  const [row] = await db.insert(posts).values(data as PostInsert).returning();
  return row;
}

export async function updatePostUnified(
  id: string | number,
  data: Partial<PostInsert>,
): Promise<PostRow | null> {
  if (useAppwrite()) {
    const existing = await appwriteGetOne(APPWRITE_COLLECTIONS.posts, [
      Query.equal('$id', String(id)),
    ]);
    if (!existing) return null;
    const docId = (existing as unknown as { $id?: string }).$id || String(id);
    const { databases, databaseId } = getAppwriteClients();
    const doc = await databases.updateDocument({
      databaseId,
      collectionId: APPWRITE_COLLECTIONS.posts,
      documentId: docId,
      data: data as unknown as any,
    });
    return appwriteDocToPlain(doc) as unknown as PostRow;
  }
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return null;
  const [row] = await db
    .update(posts)
    .set(data)
    .where(eq(posts.id, numericId))
    .returning();
  return row ?? null;
}

export async function deletePostUnified(id: string | number): Promise<void> {
  if (useAppwrite()) {
    const existing = await appwriteGetOne(APPWRITE_COLLECTIONS.posts, [
      Query.equal('$id', String(id)),
    ]);
    if (!existing) return;
    const docId = (existing as unknown as { $id?: string }).$id || String(id);
    await appwriteDelete(APPWRITE_COLLECTIONS.posts, docId);
    return;
  }
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return;
  await db.delete(posts).where(eq(posts.id, numericId));
}