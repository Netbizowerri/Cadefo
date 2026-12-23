import 'dotenv/config';
import {
  Compression,
  DatabasesIndexType,
  Permission,
  Role,
  type Databases,
} from 'node-appwrite';
import { APPWRITE_COLLECTIONS, getAppwriteClients } from './config.ts';

type AttrSpec =
  | { kind: 'string'; key: string; size: number; required?: boolean; default?: string }
  | { kind: 'integer'; key: string; required?: boolean; default?: number; min?: number; max?: number }
  | { kind: 'boolean'; key: string; required?: boolean; default?: boolean }
  | { kind: 'datetime'; key: string; required?: boolean };

interface IndexSpec {
  key: string;
  type: DatabasesIndexType;
  attributes: string[];
}

interface CollectionSpec {
  id: string;
  name: string;
  permissions: string[];
  attributes: AttrSpec[];
  indexes?: IndexSpec[];
}

const DEFAULT_SETTINGS: Record<string, string> = {
  membership_fee_kobo: '100000',
  referral_rate_percent: '20',
  referral_levels: '1',
  activation_day: '1',
  ebook_title: 'Christian for the WRONG Reasons — A 10 Step Realignment Course',
  amazon_page_url: 'https://www.amazon.com',
  whatsapp_number: '2348030002233',
  contact_email: 'secretariat@cadefo.org',
  contact_phone: '+234 803 000 2233',
  contact_address: 'CADEFO House, Ikeja, Lagos, Nigeria',
  facebook_url: 'https://facebook.com',
  x_url: 'https://x.com',
  linkedin_url: 'https://linkedin.com',
};

const COLLECTIONS: CollectionSpec[] = [
  {
    id: APPWRITE_COLLECTIONS.counters,
    name: 'Counters',
    permissions: [],
    attributes: [{ kind: 'integer', key: 'value', required: true, min: 0 }],
  },
  {
    id: APPWRITE_COLLECTIONS.members,
    name: 'Members',
    permissions: [],
    attributes: [
      { kind: 'string', key: 'membershipNumber', size: 40, required: false },
      { kind: 'string', key: 'fullName', size: 160, required: true },
      { kind: 'string', key: 'email', size: 180, required: true },
      { kind: 'string', key: 'phone', size: 40, required: true },
      { kind: 'string', key: 'gender', size: 20, required: false },
      { kind: 'string', key: 'address', size: 300, required: false },
      { kind: 'string', key: 'city', size: 80, required: false },
      { kind: 'string', key: 'state', size: 80, required: false },
      { kind: 'string', key: 'country', size: 80, required: false, default: 'Nigeria' },
      { kind: 'string', key: 'occupation', size: 120, required: false },
      { kind: 'string', key: 'church', size: 160, required: false },
      { kind: 'string', key: 'passwordHash', size: 256, required: true },
      { kind: 'string', key: 'appwriteUserId', size: 64, required: false },
      { kind: 'string', key: 'bankName', size: 120, required: false },
      { kind: 'string', key: 'accountNumber', size: 30, required: false },
      { kind: 'string', key: 'accountName', size: 160, required: false },
      { kind: 'string', key: 'status', size: 24, required: false, default: 'pending' },
      { kind: 'datetime', key: 'joinedAt', required: false },
      { kind: 'datetime', key: 'expiresAt', required: false },
      { kind: 'string', key: 'referrerMemberId', size: 64, required: false },
      { kind: 'string', key: 'referrerNameText', size: 160, required: false },
      { kind: 'boolean', key: 'referrerResolved', required: false, default: true },
      { kind: 'integer', key: 'failedLoginAttempts', required: false, default: 0, min: 0 },
      { kind: 'datetime', key: 'lockedUntil', required: false },
      { kind: 'string', key: 'resetTokenHash', size: 128, required: false },
      { kind: 'datetime', key: 'resetTokenExpiresAt', required: false },
    ],
    indexes: [
      { key: 'idx_members_email', type: DatabasesIndexType.Unique, attributes: ['email'] },
      {
        key: 'idx_members_number',
        type: DatabasesIndexType.Unique,
        attributes: ['membershipNumber'],
      },
      { key: 'idx_members_status', type: DatabasesIndexType.Key, attributes: ['status'] },
    ],
  },
  {
    id: APPWRITE_COLLECTIONS.payments,
    name: 'Payments',
    permissions: [],
    attributes: [
      { kind: 'string', key: 'memberId', size: 64, required: true },
      { kind: 'string', key: 'type', size: 32, required: true },
      { kind: 'string', key: 'description', size: 256, required: true },
      { kind: 'integer', key: 'amountKobo', required: true, min: 0 },
      { kind: 'string', key: 'currency', size: 8, required: false, default: 'NGN' },
      { kind: 'string', key: 'gateway', size: 32, required: false, default: 'paystack' },
      { kind: 'string', key: 'gatewayReference', size: 128, required: true },
      { kind: 'string', key: 'status', size: 24, required: false, default: 'pending' },
      { kind: 'datetime', key: 'paidAt', required: false },
    ],
    indexes: [
      {
        key: 'idx_payments_ref',
        type: DatabasesIndexType.Unique,
        attributes: ['gatewayReference'],
      },
      { key: 'idx_payments_member', type: DatabasesIndexType.Key, attributes: ['memberId'] },
      { key: 'idx_payments_status', type: DatabasesIndexType.Key, attributes: ['status'] },
    ],
  },
  {
    id: APPWRITE_COLLECTIONS.feeLedger,
    name: 'Fee Ledger',
    permissions: [],
    attributes: [
      { kind: 'string', key: 'memberId', size: 64, required: true },
      { kind: 'datetime', key: 'periodStart', required: true },
      { kind: 'datetime', key: 'periodEnd', required: true },
      { kind: 'integer', key: 'feeDueKobo', required: true, min: 0 },
      { kind: 'integer', key: 'feePaidKobo', required: false, default: 0, min: 0 },
      { kind: 'string', key: 'status', size: 24, required: false, default: 'unpaid' },
    ],
    indexes: [{ key: 'idx_ledger_member', type: DatabasesIndexType.Key, attributes: ['memberId'] }],
  },
  {
    id: APPWRITE_COLLECTIONS.referralRewards,
    name: 'Referral Rewards',
    permissions: [],
    attributes: [
      { kind: 'string', key: 'referrerMemberId', size: 64, required: true },
      { kind: 'string', key: 'referredMemberId', size: 64, required: true },
      { kind: 'string', key: 'sourcePaymentId', size: 64, required: true },
      { kind: 'integer', key: 'baseAmountKobo', required: true, min: 0 },
      { kind: 'integer', key: 'ratePercent', required: false, default: 20, min: 0, max: 100 },
      { kind: 'integer', key: 'rewardKobo', required: true, min: 0 },
      { kind: 'integer', key: 'level', required: false, default: 1, min: 1 },
      { kind: 'string', key: 'status', size: 24, required: false, default: 'pending' },
      { kind: 'string', key: 'activateOn', size: 16, required: true },
      { kind: 'datetime', key: 'activatedAt', required: false },
      { kind: 'datetime', key: 'paidAt', required: false },
      { kind: 'string', key: 'payoutReference', size: 128, required: false },
    ],
    indexes: [
      {
        key: 'idx_rewards_payment',
        type: DatabasesIndexType.Unique,
        attributes: ['sourcePaymentId'],
      },
      {
        key: 'idx_rewards_referrer',
        type: DatabasesIndexType.Key,
        attributes: ['referrerMemberId'],
      },
      { key: 'idx_rewards_status', type: DatabasesIndexType.Key, attributes: ['status'] },
    ],
  },
  {
    id: APPWRITE_COLLECTIONS.settings,
    name: 'Settings',
    permissions: [],
    attributes: [
      { kind: 'string', key: 'key', size: 80, required: true },
      { kind: 'string', key: 'value', size: 1024, required: true },
    ],
    indexes: [{ key: 'idx_settings_key', type: DatabasesIndexType.Unique, attributes: ['key'] }],
  },
  {
    id: APPWRITE_COLLECTIONS.chaplainApplications,
    name: 'Chaplain Applications',
    permissions: [],
    attributes: [
      { kind: 'string', key: 'fullName', size: 160, required: true },
      { kind: 'string', key: 'email', size: 180, required: true },
      { kind: 'string', key: 'phone', size: 40, required: true },
      { kind: 'string', key: 'gender', size: 20, required: false },
      { kind: 'string', key: 'address', size: 300, required: true },
      { kind: 'string', key: 'state', size: 80, required: true },
      { kind: 'string', key: 'country', size: 80, required: false, default: 'Nigeria' },
      { kind: 'string', key: 'church', size: 160, required: true },
      { kind: 'string', key: 'denomination', size: 120, required: true },
      { kind: 'string', key: 'ministerialPosition', size: 120, required: true },
      { kind: 'integer', key: 'yearsInMinistry', required: true, min: 0 },
      { kind: 'string', key: 'qualifications', size: 2000, required: true },
      { kind: 'string', key: 'reason', size: 2000, required: true },
      { kind: 'string', key: 'referenceName', size: 160, required: true },
      { kind: 'string', key: 'referencePhone', size: 40, required: true },
      { kind: 'string', key: 'cvFileId', size: 128, required: false },
      { kind: 'boolean', key: 'declarationAccepted', required: false, default: true },
      { kind: 'string', key: 'status', size: 32, required: false, default: 'New' },
      { kind: 'string', key: 'notes', size: 2000, required: false },
    ],
    indexes: [{ key: 'idx_chaplains_status', type: DatabasesIndexType.Key, attributes: ['status'] }],
  },
  {
    id: APPWRITE_COLLECTIONS.insuranceMembers,
    name: 'Insurance Members',
    permissions: [],
    attributes: [
      { kind: 'string', key: 'memberId', size: 64, required: true },
      { kind: 'string', key: 'nextOfKinName', size: 160, required: true },
      { kind: 'string', key: 'nextOfKinRelationship', size: 80, required: true },
      { kind: 'string', key: 'nextOfKinPhone', size: 40, required: true },
      { kind: 'string', key: 'nextOfKinAddress', size: 300, required: true },
      { kind: 'string', key: 'beneficiaryDetails', size: 1000, required: false },
      { kind: 'boolean', key: 'consentAccepted', required: false, default: true },
      { kind: 'string', key: 'status', size: 24, required: false, default: 'Pending' },
      { kind: 'datetime', key: 'approvedAt', required: false },
    ],
    indexes: [
      {
        key: 'idx_ins_member_unique',
        type: DatabasesIndexType.Unique,
        attributes: ['memberId'],
      },
    ],
  },
  {
    id: APPWRITE_COLLECTIONS.insuranceClaims,
    name: 'Insurance Claims',
    permissions: [],
    attributes: [
      { kind: 'string', key: 'claimReference', size: 64, required: true },
      { kind: 'string', key: 'memberId', size: 64, required: true },
      { kind: 'string', key: 'claimType', size: 32, required: true },
      { kind: 'string', key: 'affectedMemberName', size: 160, required: true },
      { kind: 'string', key: 'incidentDate', size: 32, required: true },
      { kind: 'string', key: 'incidentPlace', size: 200, required: true },
      { kind: 'string', key: 'description', size: 3000, required: true },
      { kind: 'string', key: 'claimantName', size: 160, required: true },
      { kind: 'string', key: 'claimantRelationship', size: 80, required: true },
      { kind: 'string', key: 'contactPhone', size: 40, required: true },
      { kind: 'string', key: 'documentsJson', size: 4000, required: false, default: '[]' },
      { kind: 'string', key: 'status', size: 48, required: false, default: 'Submitted' },
      { kind: 'string', key: 'notes', size: 2000, required: false },
    ],
    indexes: [
      {
        key: 'idx_claims_ref',
        type: DatabasesIndexType.Unique,
        attributes: ['claimReference'],
      },
      { key: 'idx_claims_member', type: DatabasesIndexType.Key, attributes: ['memberId'] },
      { key: 'idx_claims_status', type: DatabasesIndexType.Key, attributes: ['status'] },
    ],
  },
  {
    id: APPWRITE_COLLECTIONS.posts,
    name: 'News & Blog Posts',
    // Public read is allowed on posts collection; writes stay strictly server-side
    permissions: [Permission.read(Role.any())],
    attributes: [
      { kind: 'string', key: 'title', size: 240, required: true },
      { kind: 'string', key: 'slug', size: 240, required: true },
      { kind: 'string', key: 'category', size: 64, required: true },
      { kind: 'string', key: 'excerpt', size: 600, required: true },
      { kind: 'string', key: 'body', size: 16000, required: true },
      { kind: 'string', key: 'coverUrl', size: 512, required: false },
      { kind: 'string', key: 'author', size: 120, required: true },
      { kind: 'string', key: 'status', size: 24, required: false, default: 'published' },
      { kind: 'datetime', key: 'publishedAt', required: false },
      { kind: 'string', key: 'seoTitle', size: 200, required: false },
      { kind: 'string', key: 'seoDescription', size: 400, required: false },
    ],
    indexes: [
      { key: 'idx_posts_slug', type: DatabasesIndexType.Unique, attributes: ['slug'] },
      { key: 'idx_posts_status', type: DatabasesIndexType.Key, attributes: ['status'] },
      { key: 'idx_posts_category', type: DatabasesIndexType.Key, attributes: ['category'] },
    ],
  },
  {
    id: APPWRITE_COLLECTIONS.contactMessages,
    name: 'Contact Messages',
    permissions: [],
    attributes: [
      { kind: 'string', key: 'name', size: 160, required: true },
      { kind: 'string', key: 'email', size: 180, required: true },
      { kind: 'string', key: 'phone', size: 40, required: false },
      { kind: 'string', key: 'subject', size: 200, required: true },
      { kind: 'string', key: 'message', size: 4000, required: true },
      { kind: 'string', key: 'status', size: 24, required: false, default: 'unread' },
    ],
  },
  {
    id: APPWRITE_COLLECTIONS.bookshopWaitlist,
    name: 'Bookshop Waitlist',
    permissions: [],
    attributes: [{ kind: 'string', key: 'email', size: 180, required: true }],
    indexes: [
      { key: 'idx_waitlist_email', type: DatabasesIndexType.Unique, attributes: ['email'] },
    ],
  },
  {
    id: APPWRITE_COLLECTIONS.adminUsers,
    name: 'Admin Users',
    permissions: [],
    attributes: [
      { kind: 'string', key: 'email', size: 180, required: true },
      { kind: 'string', key: 'fullName', size: 160, required: true },
      { kind: 'string', key: 'appwriteUserId', size: 64, required: false },
      { kind: 'string', key: 'passwordHash', size: 256, required: false },
      { kind: 'string', key: 'role', size: 32, required: false, default: 'editor' },
    ],
    indexes: [{ key: 'idx_admins_email', type: DatabasesIndexType.Unique, attributes: ['email'] }],
  },
  {
    id: APPWRITE_COLLECTIONS.auditLog,
    name: 'Audit Log',
    permissions: [],
    attributes: [
      { kind: 'string', key: 'actor', size: 180, required: true },
      { kind: 'string', key: 'action', size: 120, required: true },
      { kind: 'string', key: 'entity', size: 80, required: true },
      { kind: 'string', key: 'entityId', size: 64, required: false },
      { kind: 'string', key: 'details', size: 2000, required: false },
    ],
  },
  {
    id: APPWRITE_COLLECTIONS.emailOutbox,
    name: 'Email Outbox',
    permissions: [],
    attributes: [
      { kind: 'string', key: 'toEmail', size: 180, required: true },
      { kind: 'string', key: 'subject', size: 240, required: true },
      { kind: 'string', key: 'bodyPreview', size: 2000, required: true },
      { kind: 'string', key: 'templateKey', size: 64, required: true },
      { kind: 'string', key: 'status', size: 24, required: false, default: 'sent' },
    ],
  },
];

function isAlreadyExistsError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: number }).code;
  return code === 409;
}

function isNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: number }).code;
  return code === 404;
}

async function ensureAttribute(
  databases: Databases,
  databaseId: string,
  collectionId: string,
  attr: AttrSpec,
) {
  try {
    if (attr.kind === 'string') {
      await databases.createStringAttribute({
        databaseId,
        collectionId,
        key: attr.key,
        size: attr.size,
        required: Boolean(attr.required),
        xdefault: attr.required ? undefined : attr.default ?? null,
      });
    } else if (attr.kind === 'integer') {
      await databases.createIntegerAttribute({
        databaseId,
        collectionId,
        key: attr.key,
        required: Boolean(attr.required),
        min: attr.min,
        max: attr.max,
        xdefault: attr.required ? undefined : attr.default ?? null,
      });
    } else if (attr.kind === 'boolean') {
      await databases.createBooleanAttribute({
        databaseId,
        collectionId,
        key: attr.key,
        required: Boolean(attr.required),
        xdefault: attr.required ? undefined : attr.default ?? null,
      });
    } else if (attr.kind === 'datetime') {
      await databases.createDatetimeAttribute({
        databaseId,
        collectionId,
        key: attr.key,
        required: Boolean(attr.required),
      });
    }
  } catch (err) {
    if (!isAlreadyExistsError(err)) throw err;
  }
}

async function runSetup() {
  const { databases, storage, databaseId, buckets } = getAppwriteClients();

  console.log(`Provisioning Appwrite database "${databaseId}"...`);
  try {
    await databases.get({ databaseId });
    console.log(`- Database "${databaseId}" already exists.`);
  } catch (err) {
    if (isNotFoundError(err)) {
      await databases.create({ databaseId, name: 'CADEFO Database', enabled: true });
      console.log(`- Created database "${databaseId}".`);
    } else {
      throw err;
    }
  }

  for (const col of COLLECTIONS) {
    try {
      await databases.getCollection({ databaseId, collectionId: col.id });
      console.log(`- Collection "${col.id}" already exists.`);
    } catch (err) {
      if (isNotFoundError(err)) {
        await databases.createCollection({
          databaseId,
          collectionId: col.id,
          name: col.name,
          permissions: col.permissions,
          documentSecurity: false,
          enabled: true,
        });
        console.log(`- Created collection "${col.id}".`);
      } else {
        throw err;
      }
    }

    for (const attr of col.attributes) {
      await ensureAttribute(databases, databaseId, col.id, attr);
    }

    // Small pause so Appwrite finishes registering newly created attributes before indexing
    if (col.indexes?.length) {
      await new Promise((r) => setTimeout(r, 1200));
      for (const idx of col.indexes) {
        try {
          await databases.createIndex({
            databaseId,
            collectionId: col.id,
            key: idx.key,
            type: idx.type,
            attributes: idx.attributes,
          });
        } catch (err) {
          if (!isAlreadyExistsError(err)) {
            console.warn(`  ! Index "${idx.key}" on "${col.id}" pending:`, (err as Error).message);
          }
        }
      }
    }
  }

  // Provision private Storage buckets (server-side API key access only)
  const bucketDefs = [
    {
      id: buckets.chaplainCvs,
      name: 'Chaplain Application CVs',
      maxBytes: 5 * 1024 * 1024,
      extensions: ['pdf'],
    },
    {
      id: buckets.claimDocs,
      name: 'Insurance Claim Documents',
      maxBytes: 5 * 1024 * 1024,
      extensions: ['pdf', 'jpg', 'jpeg', 'png'],
    },
    {
      id: buckets.ebooks,
      name: 'CADEFO Welcome E-Books',
      maxBytes: 20 * 1024 * 1024,
      extensions: ['pdf'],
    },
  ];

  for (const b of bucketDefs) {
    try {
      await storage.getBucket({ bucketId: b.id });
      console.log(`- Bucket "${b.id}" already exists.`);
    } catch (err) {
      if (isNotFoundError(err)) {
        await storage.createBucket({
          bucketId: b.id,
          name: b.name,
          permissions: [],
          fileSecurity: false,
          enabled: true,
          maximumFileSize: b.maxBytes,
          allowedFileExtensions: b.extensions,
          compression: Compression.Gzip,
          encryption: true,
          antivirus: true,
        });
        console.log(`- Created private bucket "${b.id}".`);
      } else {
        throw err;
      }
    }
  }

  // Wait briefly for newly created counter/settings attributes to become available
  await new Promise((r) => setTimeout(r, 1500));

  // Seed membership number counter document
  try {
    await databases.getDocument({
      databaseId,
      collectionId: APPWRITE_COLLECTIONS.counters,
      documentId: 'membership_number_seq',
    });
  } catch (err) {
    if (isNotFoundError(err)) {
      await databases.createDocument({
        databaseId,
        collectionId: APPWRITE_COLLECTIONS.counters,
        documentId: 'membership_number_seq',
        data: { value: 0 },
      });
      console.log('- Initialized membership_number_seq counter at 0.');
    }
  }

  // Seed default settings documents idempotently
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    const docId = key.slice(0, 36);
    try {
      await databases.getDocument({
        databaseId,
        collectionId: APPWRITE_COLLECTIONS.settings,
        documentId: docId,
      });
    } catch (err) {
      if (isNotFoundError(err)) {
        await databases.createDocument({
          databaseId,
          collectionId: APPWRITE_COLLECTIONS.settings,
          documentId: docId,
          data: { key, value },
        });
      }
    }
  }

  console.log('Appwrite database, 15 collections, 3 private buckets, and defaults are ready.');
}

runSetup().catch((err) => {
  console.error('Appwrite setup failed:', err);
  process.exit(1);
});
