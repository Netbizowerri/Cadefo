import { eq, and, or, ilike, desc, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  members,
  payments,
  feeLedger,
  referralRewards,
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

function appwriteDocToPlain(doc: Models.Row): Record<string, unknown> {
  return { id: doc.$id, ...doc };
}

async function appwriteList<T extends Models.Row>(
  tableId: string,
  queries: unknown[] = [],
  limit = 100,
) {
  const { tablesDb, databaseId } = getAppwriteClients();
  const res = await tablesDb.listRows<T>({
    databaseId,
    tableId,
    queries: [...(queries as string[]), Query.limit(limit) as unknown as string],
  });
  return res.rows.map(appwriteDocToPlain);
}

async function appwriteGetOne<T extends Models.Row>(
  tableId: string,
  queries: unknown[],
) {
  const docs = await appwriteList<T>(tableId, queries, 1);
  return docs[0] ?? null;
}

async function appwriteCreate<T extends Models.Row>(
  tableId: string,
  data: Record<string, unknown>,
) {
  const { tablesDb, databaseId } = getAppwriteClients();
  const row = await tablesDb.createRow<T>({
    databaseId,
    tableId,
    rowId: ID.unique(),
    data: data as unknown as any,
  });
  return appwriteDocToPlain(row);
}

async function appwriteUpdate<T extends Models.Row>(
  tableId: string,
  rowId: string,
  data: Record<string, unknown>,
) {
  const { tablesDb, databaseId } = getAppwriteClients();
  const row = await tablesDb.updateRow<T>({
    databaseId,
    tableId,
    rowId,
    data: data as unknown as any,
  });
  return appwriteDocToPlain(row);
}

async function appwriteDelete(tableId: string, rowId: string) {
  const { tablesDb, databaseId } = getAppwriteClients();
  await tablesDb.deleteRow({ databaseId, tableId, rowId });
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
    const { tablesDb, databaseId } = getAppwriteClients();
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

    const res = await tablesDb.listRows<
    Models.DefaultRow & PostRow
  >({
    databaseId,
    tableId: APPWRITE_COLLECTIONS.posts,
    queries,
  });

    return {
      posts: res.rows.map(appwriteDocToPlain) as PostRow[],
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
    const { tablesDb, databaseId } = getAppwriteClients();
  // Fetch one extra so excluding the current post still yields up to 3 results.
  const res = await tablesDb.listRows<Models.DefaultRow & PostRow>({
    databaseId,
    tableId: APPWRITE_COLLECTIONS.posts,
    queries: [
      Query.equal('status', 'published'),
      Query.orderDesc('publishedAt'),
      Query.limit(4),
    ],
  });
    return res.rows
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
    const { tablesDb, databaseId } = getAppwriteClients();
  const queries: string[] = [Query.orderDesc('$createdAt')];
    const limit = Math.min(Math.max(opts?.limit ?? 50, 1), 100);
    const offset = Math.max(opts?.offset ?? 0, 0);
    queries.push(Query.limit(limit));
    if (offset > 0) {
      queries.push(Query.offset(offset));
    }

    const res = await tablesDb.listRows<
    Models.DefaultRow & PostRow
  >({
    databaseId,
    tableId: APPWRITE_COLLECTIONS.posts,
    queries,
  });

    return {
      posts: res.rows.map(appwriteDocToPlain) as PostRow[],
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
    const { tablesDb, databaseId } = getAppwriteClients();
  const row = await tablesDb.createRow({
    databaseId,
    tableId: APPWRITE_COLLECTIONS.posts,
    rowId: ID.unique(),
      data: data as unknown as any,
    });
    return appwriteDocToPlain(row) as unknown as PostRow;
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
    const { tablesDb, databaseId } = getAppwriteClients();
  const row = await tablesDb.updateRow({
    databaseId,
    tableId: APPWRITE_COLLECTIONS.posts,
    rowId: docId,
    data: data as unknown as any,
  });
  return appwriteDocToPlain(row) as unknown as PostRow;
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

// ═══════════════════════════════════════════════════════════════════════════════
// MEMBERS — unified (Appwrite when DATABASE_BACKEND=appwrite, Drizzle otherwise)
// ═══════════════════════════════════════════════════════════════════════════════

export async function getMemberByEmailUnified(email: string): Promise<MemberRow | null> {
  if (useAppwrite()) {
    const docs = await appwriteList<MemberRow & { email: string }>(APPWRITE_COLLECTIONS.members, [
      Query.equal('email', email),
    ], 1);
    return docs[0] ?? null;
  }
  const [row] = await db.select().from(members).where(eq(members.email, email)).limit(1);
  return row ?? null;
}

export async function getMemberByMembershipNumberUnified(membershipNumber: string, status?: string): Promise<MemberRow | null> {
  if (useAppwrite()) {
    const queries: unknown[] = [Query.equal('membershipNumber', membershipNumber)];
    if (status) queries.push(Query.equal('status', status));
    const docs = await appwriteList<MemberRow & { membershipNumber: string; status: string }>(APPWRITE_COLLECTIONS.members, queries, 1);
    return docs[0] ?? null;
  }
  const filters = [eq(members.membershipNumber, membershipNumber)];
  if (status) filters.push(eq(members.status, status));
  const [row] = await db.select().from(members).where(and(...filters)).limit(1);
  return row ?? null;
}

export async function createMemberUnified(data: Partial<typeof members.$inferInsert>): Promise<MemberRow> {
  if (useAppwrite()) {
    const doc = await appwriteCreate(APPWRITE_COLLECTIONS.members, data);
    return doc as unknown as MemberRow;
  }
  const [row] = await db.insert(members).values(data as typeof members.$inferInsert).returning();
  return row;
}

export async function updateMemberUnified(id: number | string, data: Partial<typeof members.$inferInsert>): Promise<MemberRow> {
  if (useAppwrite()) {
    const doc = await appwriteUpdate(APPWRITE_COLLECTIONS.members, String(id), data);
    return doc as unknown as MemberRow;
  }
  const numericId = Number(id);
  const [row] = await db.update(members).set(data).where(eq(members.id, numericId)).returning();
  return row;
}

export async function nextMembershipNumberUnified(): Promise<string> {
  if (useAppwrite()) {
    return nextMembershipNumberAppwrite();
  }
  const result = await db.execute(sql`SELECT nextval('membership_number_seq')::text AS nextval`);
  const nextVal = Number(result.rows[0]?.nextval || 1);
  return `CADEFO-${String(nextVal).padStart(6, '0')}`;
}

export async function createFeeLedgerUnified(data: Partial<typeof feeLedger.$inferInsert>): Promise<void> {
  if (useAppwrite()) {
    await appwriteCreate(APPWRITE_COLLECTIONS.feeLedger, data);
    return;
  }
  await db.insert(feeLedger).values(data as typeof feeLedger.$inferInsert);
}

export async function createPaymentUnified(data: Partial<typeof payments.$inferInsert>): Promise<void> {
  if (useAppwrite()) {
    await appwriteCreate(APPWRITE_COLLECTIONS.payments, data);
    return;
  }
  await db.insert(payments).values(data as typeof payments.$inferInsert);
}

// ═══════════════════════════════════════════════════════════════════════════════
// Appwrite data normalization (number IDs -> string, Date -> ISO, arrays -> JSON)
// ════════════════════════════════════════════════════════════════════════════════

const ID_FIELDS = new Set([
  'id', 'memberId', 'referrerMemberId', 'referredMemberId', 'sourcePaymentId',
]);

const DATE_FIELDS = new Set([
  'createdAt', 'updatedAt', 'joinedAt', 'expiresAt', 'paidAt', 'lockedUntil',
  'resetTokenExpiresAt', 'approvedAt', 'activatedAt', 'periodStart', 'periodEnd',
]);

function normalizeForAppwrite(data: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue;
    if (value === null) { result[key] = null; continue; }
    if (ID_FIELDS.has(key) && typeof value === 'number') {
      result[key] = String(value);
    } else if (DATE_FIELDS.has(key) && value instanceof Date) {
      result[key] = value.toISOString();
    } else if (Array.isArray(value)) {
      result[key] = JSON.stringify(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

function appwriteDocToRow<T>(doc: Models.Row): T {
  const plain = appwriteDocToPlain(doc) as Record<string, unknown>;
  for (const key of DATE_FIELDS) {
    if (typeof plain[key] === 'string') {
      plain[key] = new Date(plain[key]);
    }
  }
  if (typeof plain.documentsJson === 'string') {
    try { plain.documents = JSON.parse(plain.documentsJson); } catch { plain.documents = []; }
  }
  return plain as unknown as T;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MEMBERS — unified
// ═══════════════════════════════════════════════════════════════════════════════

export async function getMemberByIdUnified(id: string | number): Promise<MemberRow | null> {
  if (useAppwrite()) {
    const doc = await appwriteGetOne(APPWRITE_COLLECTIONS.members, [Query.equal('$id', String(id))]);
    return doc ? appwriteDocToRow<MemberRow>(doc) : null;
  }
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return null;
  const [row] = await db.select().from(members).where(eq(members.id, numericId)).limit(1);
  return row ?? null;
}

export async function listMembersUnified(opts?: {
  search?: string;
  status?: string;
  limit?: number;
  offset?: number;
}): Promise<MemberRow[]> {
  if (useAppwrite()) {
    const queries: unknown[] = [];
    if (opts?.status) queries.push(Query.equal('status', opts.status));
    if (opts?.search) {
      queries.push(Query.or([
        Query.contains('fullName', opts.search),
        Query.contains('email', opts.search),
        Query.contains('membershipNumber', opts.search),
      ]));
    }
    queries.push(Query.limit(opts?.limit ?? 100));
    if (opts?.offset) queries.push(Query.offset(opts.offset));
    queries.push(Query.orderDesc('$createdAt'));
    const docs = await appwriteList<MemberRow>(APPWRITE_COLLECTIONS.members, queries, opts?.limit ?? 100);
    return docs.map(d => appwriteDocToRow<MemberRow>(d));
  }
  const filters: unknown[] = [];
  if (opts?.status) filters.push(eq(members.status, opts.status));
  if (opts?.search) {
    filters.push(or(
      ilike(members.fullName, `%${opts.search}%`),
      ilike(members.email, `%${opts.search}%`),
      ilike(members.membershipNumber, `%${opts.search}%`),
    )!);
  }
  return db.select().from(members)
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(desc(members.createdAt))
    .limit(opts?.limit ?? 100)
    .offset(opts?.offset ?? 0);
}

// ═══════════════════════════════════════════════════════════════════════════════
// PAYMENTS — unified
// ═══════════════════════════════════════════════════════════════════════════════

export async function getPaymentByIdUnified(id: string | number): Promise<PaymentRow | null> {
  if (useAppwrite()) {
    const doc = await appwriteGetOne(APPWRITE_COLLECTIONS.payments, [Query.equal('$id', String(id))]);
    return doc ? appwriteDocToRow<PaymentRow>(doc) : null;
  }
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return null;
  const [row] = await db.select().from(payments).where(eq(payments.id, numericId)).limit(1);
  return row ?? null;
}

export async function getPaymentByReferenceUnified(gatewayReference: string): Promise<PaymentRow | null> {
  if (useAppwrite()) {
    const doc = await appwriteGetOne(APPWRITE_COLLECTIONS.payments, [Query.equal('gatewayReference', gatewayReference)]);
    return doc ? appwriteDocToRow<PaymentRow>(doc) : null;
  }
  const [row] = await db.select().from(payments).where(eq(payments.gatewayReference, gatewayReference)).limit(1);
  return row ?? null;
}

export async function listPaymentsUnified(opts?: {
  memberId?: string | number;
  status?: string;
  limit?: number;
}): Promise<PaymentRow[]> {
  if (useAppwrite()) {
    const queries: unknown[] = [];
    if (opts?.memberId) queries.push(Query.equal('memberId', String(opts.memberId)));
    if (opts?.status) queries.push(Query.equal('status', opts.status));
    queries.push(Query.limit(opts?.limit ?? 100));
    queries.push(Query.orderDesc('$createdAt'));
    const docs = await appwriteList<PaymentRow>(APPWRITE_COLLECTIONS.payments, queries, opts?.limit ?? 100);
    return docs.map(d => appwriteDocToRow<PaymentRow>(d));
  }
  const filters: unknown[] = [];
  if (opts?.memberId) filters.push(eq(payments.memberId, Number(opts.memberId)));
  if (opts?.status) filters.push(eq(payments.status, opts.status));
  return db.select().from(payments)
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(desc(payments.createdAt))
    .limit(opts?.limit ?? 100);
}

export async function updatePaymentUnified(id: string | number, data: Partial<typeof payments.$inferInsert>): Promise<PaymentRow> {
  if (useAppwrite()) {
    const doc = await appwriteUpdate(APPWRITE_COLLECTIONS.payments, String(id), normalizeForAppwrite(data));
    return appwriteDocToRow<PaymentRow>(doc);
  }
  const numericId = Number(id);
  const [row] = await db.update(payments).set(data).where(eq(payments.id, numericId)).returning();
  return row;
}

// ═══════════════════════════════════════════════════════════════════════════════
// FEE LEDGER — unified
// ═══════════════════════════════════════════════════════════════════════════════

export async function listFeeLedgerUnified(memberId: string | number): Promise<FeeLedgerRow[]> {
  if (useAppwrite()) {
    const docs = await appwriteList<FeeLedgerRow>(APPWRITE_COLLECTIONS.feeLedger, [
      Query.equal('memberId', String(memberId)),
      Query.orderDesc('$createdAt'),
    ], 100);
    return docs.map(d => appwriteDocToRow<FeeLedgerRow>(d));
  }
  return db.select().from(feeLedger)
    .where(eq(feeLedger.memberId, Number(memberId)))
    .orderBy(desc(feeLedger.createdAt));
}

export async function updateFeeLedgerUnified(id: string | number, data: Partial<typeof feeLedger.$inferInsert>): Promise<FeeLedgerRow> {
  if (useAppwrite()) {
    const doc = await appwriteUpdate(APPWRITE_COLLECTIONS.feeLedger, String(id), normalizeForAppwrite(data));
    return appwriteDocToRow<FeeLedgerRow>(doc);
  }
  const numericId = Number(id);
  const [row] = await db.update(feeLedger).set(data).where(eq(feeLedger.id, numericId)).returning();
  return row;
}

// ═══════════════════════════════════════════════════════════════════════════════
// REFERRAL REWARDS — unified
// ═══════════════════════════════════════════════════════════════════════════════

export async function createReferralRewardUnified(data: Partial<typeof referralRewards.$inferInsert>): Promise<ReferralRewardRow> {
  if (useAppwrite()) {
    const doc = await appwriteCreate(APPWRITE_COLLECTIONS.referralRewards, normalizeForAppwrite(data));
    return appwriteDocToRow<ReferralRewardRow>(doc);
  }
  const [row] = await db.insert(referralRewards).values(data as typeof referralRewards.$inferInsert).returning();
  return row;
}

export async function listReferralRewardsUnified(opts?: {
  referrerMemberId?: string | number;
  status?: string;
  limit?: number;
}): Promise<ReferralRewardRow[]> {
  if (useAppwrite()) {
    const queries: unknown[] = [];
    if (opts?.referrerMemberId) queries.push(Query.equal('referrerMemberId', String(opts.referrerMemberId)));
    if (opts?.status) queries.push(Query.equal('status', opts.status));
    queries.push(Query.limit(opts?.limit ?? 100));
    queries.push(Query.orderDesc('$createdAt'));
    const docs = await appwriteList<ReferralRewardRow>(APPWRITE_COLLECTIONS.referralRewards, queries, opts?.limit ?? 100);
    return docs.map(d => appwriteDocToRow<ReferralRewardRow>(d));
  }
  const filters: unknown[] = [];
  if (opts?.referrerMemberId) filters.push(eq(referralRewards.referrerMemberId, Number(opts.referrerMemberId)));
  if (opts?.status) filters.push(eq(referralRewards.status, opts.status));
  return db.select().from(referralRewards)
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(desc(referralRewards.createdAt))
    .limit(opts?.limit ?? 100);
}

export async function updateReferralRewardUnified(id: string | number, data: Partial<typeof referralRewards.$inferInsert>): Promise<ReferralRewardRow> {
  if (useAppwrite()) {
    const doc = await appwriteUpdate(APPWRITE_COLLECTIONS.referralRewards, String(id), normalizeForAppwrite(data));
    return appwriteDocToRow<ReferralRewardRow>(doc);
  }
  const numericId = Number(id);
  const [row] = await db.update(referralRewards).set(data).where(eq(referralRewards.id, numericId)).returning();
  return row;
}

// ═══════════════════════════════════════════════════════════════════════════════
// AUDIT LOG — unified
// ═══════════════════════════════════════════════════════════════════════════════

export async function listAuditLogUnified(limit = 50): Promise<AuditLogRow[]> {
  if (useAppwrite()) {
    const docs = await appwriteList<AuditLogRow>(APPWRITE_COLLECTIONS.auditLog, [
      Query.orderDesc('$createdAt'),
      Query.limit(limit),
    ], limit);
    return docs.map(d => appwriteDocToRow<AuditLogRow>(d));
  }
  return db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(limit);
}

// ═══════════════════════════════════════════════════════════════════════════════
// EMAIL OUTBOX — unified
// ═══════════════════════════════════════════════════════════════════════════════

export async function createEmailOutboxUnified(data: Partial<typeof emailOutbox.$inferInsert>): Promise<void> {
  if (useAppwrite()) {
    await appwriteCreate(APPWRITE_COLLECTIONS.emailOutbox, normalizeForAppwrite(data));
    return;
  }
  await db.insert(emailOutbox).values(data as typeof emailOutbox.$inferInsert);
}

export async function listEmailOutboxUnified(limit = 50): Promise<EmailOutboxRow[]> {
  if (useAppwrite()) {
    const docs = await appwriteList<EmailOutboxRow>(APPWRITE_COLLECTIONS.emailOutbox, [
      Query.orderDesc('$createdAt'),
      Query.limit(limit),
    ], limit);
    return docs.map(d => appwriteDocToRow<EmailOutboxRow>(d));
  }
  return db.select().from(emailOutbox).orderBy(desc(emailOutbox.createdAt)).limit(limit);
}

// ═══════════════════════════════════════════════════════════════════════════════
// CHAPLAIN APPLICATIONS — unified
// ═══════════════════════════════════════════════════════════════════════════════

export async function createChaplainApplicationUnified(data: Partial<typeof chaplainApplications.$inferInsert>): Promise<ChaplainApplicationRow> {
  if (useAppwrite()) {
    const doc = await appwriteCreate(APPWRITE_COLLECTIONS.chaplainApplications, normalizeForAppwrite(data));
    return appwriteDocToRow<ChaplainApplicationRow>(doc);
  }
  const [row] = await db.insert(chaplainApplications).values(data as typeof chaplainApplications.$inferInsert).returning();
  return row;
}

export async function listChaplainApplicationsUnified(): Promise<ChaplainApplicationRow[]> {
  if (useAppwrite()) {
    const docs = await appwriteList<ChaplainApplicationRow>(APPWRITE_COLLECTIONS.chaplainApplications, [
      Query.orderDesc('$createdAt'),
    ], 100);
    return docs.map(d => appwriteDocToRow<ChaplainApplicationRow>(d));
  }
  return db.select().from(chaplainApplications).orderBy(desc(chaplainApplications.createdAt));
}

export async function updateChaplainApplicationUnified(id: string | number, data: Partial<typeof chaplainApplications.$inferInsert>): Promise<ChaplainApplicationRow> {
  if (useAppwrite()) {
    const doc = await appwriteUpdate(APPWRITE_COLLECTIONS.chaplainApplications, String(id), normalizeForAppwrite(data));
    return appwriteDocToRow<ChaplainApplicationRow>(doc);
  }
  const numericId = Number(id);
  const [row] = await db.update(chaplainApplications).set(data).where(eq(chaplainApplications.id, numericId)).returning();
  return row;
}

// ═══════════════════════════════════════════════════════════════════════════════
// INSURANCE MEMBERS — unified
// ═══════════════════════════════════════════════════════════════════════════════

export async function getInsuranceMemberByMemberIdUnified(memberId: string | number): Promise<InsuranceMemberRow | null> {
  if (useAppwrite()) {
    const doc = await appwriteGetOne(APPWRITE_COLLECTIONS.insuranceMembers, [Query.equal('memberId', String(memberId))]);
    return doc ? appwriteDocToRow<InsuranceMemberRow>(doc) : null;
  }
  const [row] = await db.select().from(insuranceMembers).where(eq(insuranceMembers.memberId, Number(memberId))).limit(1);
  return row ?? null;
}

export async function createInsuranceMemberUnified(data: Partial<typeof insuranceMembers.$inferInsert>): Promise<InsuranceMemberRow> {
  if (useAppwrite()) {
    const doc = await appwriteCreate(APPWRITE_COLLECTIONS.insuranceMembers, normalizeForAppwrite(data));
    return appwriteDocToRow<InsuranceMemberRow>(doc);
  }
  const [row] = await db.insert(insuranceMembers).values(data as typeof insuranceMembers.$inferInsert).returning();
  return row;
}

export async function updateInsuranceMemberUnified(id: string | number, data: Partial<typeof insuranceMembers.$inferInsert>): Promise<InsuranceMemberRow> {
  if (useAppwrite()) {
    const doc = await appwriteUpdate(APPWRITE_COLLECTIONS.insuranceMembers, String(id), normalizeForAppwrite(data));
    return appwriteDocToRow<InsuranceMemberRow>(doc);
  }
  const numericId = Number(id);
  const [row] = await db.update(insuranceMembers).set(data).where(eq(insuranceMembers.id, numericId)).returning();
  return row;
}

// ═══════════════════════════════════════════════════════════════════════════════
// INSURANCE CLAIMS — unified
// ═══════════════════════════════════════════════════════════════════════════════

export async function createInsuranceClaimUnified(data: Partial<typeof insuranceClaims.$inferInsert>): Promise<InsuranceClaimRow> {
  if (useAppwrite()) {
    const doc = await appwriteCreate(APPWRITE_COLLECTIONS.insuranceClaims, normalizeForAppwrite(data));
    return appwriteDocToRow<InsuranceClaimRow>(doc);
  }
  const [row] = await db.insert(insuranceClaims).values(data as typeof insuranceClaims.$inferInsert).returning();
  return row;
}

export async function listInsuranceClaimsUnified(memberId?: string | number): Promise<InsuranceClaimRow[]> {
  if (useAppwrite()) {
    const queries: unknown[] = [];
    if (memberId !== undefined) queries.push(Query.equal('memberId', String(memberId)));
    queries.push(Query.orderDesc('$createdAt'));
    const docs = await appwriteList<InsuranceClaimRow>(APPWRITE_COLLECTIONS.insuranceClaims, queries, 100);
    return docs.map(d => appwriteDocToRow<InsuranceClaimRow>(d));
  }
  const filters = memberId !== undefined ? [eq(insuranceClaims.memberId, Number(memberId))] : [];
  return db.select().from(insuranceClaims)
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(desc(insuranceClaims.createdAt));
}

export async function updateInsuranceClaimUnified(id: string | number, data: Partial<typeof insuranceClaims.$inferInsert>): Promise<InsuranceClaimRow> {
  if (useAppwrite()) {
    const doc = await appwriteUpdate(APPWRITE_COLLECTIONS.insuranceClaims, String(id), normalizeForAppwrite(data));
    return appwriteDocToRow<InsuranceClaimRow>(doc);
  }
  const numericId = Number(id);
  const [row] = await db.update(insuranceClaims).set(data).where(eq(insuranceClaims.id, numericId)).returning();
  return row;
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONTACT MESSAGES — unified
// ═══════════════════════════════════════════════════════════════════════════════

export async function createContactMessageUnified(data: Partial<typeof contactMessages.$inferInsert>): Promise<ContactMessageRow> {
  if (useAppwrite()) {
    const doc = await appwriteCreate(APPWRITE_COLLECTIONS.contactMessages, normalizeForAppwrite(data));
    return appwriteDocToRow<ContactMessageRow>(doc);
  }
  const [row] = await db.insert(contactMessages).values(data as typeof contactMessages.$inferInsert).returning();
  return row;
}

export async function listContactMessagesUnified(): Promise<ContactMessageRow[]> {
  if (useAppwrite()) {
    const docs = await appwriteList<ContactMessageRow>(APPWRITE_COLLECTIONS.contactMessages, [
      Query.orderDesc('$createdAt'),
    ], 100);
    return docs.map(d => appwriteDocToRow<ContactMessageRow>(d));
  }
  return db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
}

export async function updateContactMessageStatusUnified(id: string | number, status: string): Promise<ContactMessageRow> {
  if (useAppwrite()) {
    const doc = await appwriteUpdate(APPWRITE_COLLECTIONS.contactMessages, String(id), { status });
    return appwriteDocToRow<ContactMessageRow>(doc);
  }
  const numericId = Number(id);
  const [row] = await db.update(contactMessages).set({ status }).where(eq(contactMessages.id, numericId)).returning();
  return row;
}

// ═══════════════════════════════════════════════════════════════════════════════
// BOOKSHOP WAITLIST — unified
// ═══════════════════════════════════════════════════════════════════════════════

export async function createBookshopWaitlistUnified(data: Partial<typeof bookshopWaitlist.$inferInsert>): Promise<void> {
  if (useAppwrite()) {
    await appwriteCreate(APPWRITE_COLLECTIONS.bookshopWaitlist, normalizeForAppwrite(data));
    return;
  }
  await db.insert(bookshopWaitlist).values(data as typeof bookshopWaitlist.$inferInsert)
    .onConflictDoNothing({ target: bookshopWaitlist.email });
}