import { eq, and, or, ilike, desc, sql, type SQL } from 'drizzle-orm';
import { db } from './index.ts';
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
} from '../db/schema.ts';
import {
  getActiveBackend,
  getAppwriteClients,
  APPWRITE_COLLECTIONS,
} from '../server/appwrite/config.ts';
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
} from '../server/appwrite/repository.ts';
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
    queries: [...queries, Query.limit(limit)],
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
    data,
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
    data,
  });
  return appwriteDocToPlain(doc);
}

async function appwriteDelete(collectionId: string, documentId: string) {
  const { databases, databaseId } = getAppwriteClients();
  await databases.deleteDocument({ databaseId, collectionId, documentId });
}