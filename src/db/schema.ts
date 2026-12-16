import {
  boolean,
  integer,
  jsonb,
  pgSequence,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const membershipNumberSeq = pgSequence('membership_number_seq', {
  startWith: 1,
  increment: 1,
});

export const members = pgTable('members', {
  id: serial('id').primaryKey(),
  membershipNumber: text('membership_number').unique(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull(),
  gender: text('gender'),
  address: text('address'),
  city: text('city'),
  state: text('state'),
  country: text('country').default('Nigeria'),
  occupation: text('occupation'),
  church: text('church'),
  passwordHash: text('password_hash').notNull(),
  firebaseUid: text('firebase_uid').unique(),
  bankName: text('bank_name'),
  accountNumber: text('account_number'),
  accountName: text('account_name'),
  status: text('status').notNull().default('pending'), // pending | active | expired | suspended
  joinedAt: timestamp('joined_at'),
  expiresAt: timestamp('expires_at'),
  referrerMemberId: integer('referrer_member_id'),
  referrerNameText: text('referrer_name_text'),
  referrerResolved: boolean('referrer_resolved').notNull().default(true),
  failedLoginAttempts: integer('failed_login_attempts').notNull().default(0),
  lockedUntil: timestamp('locked_until'),
  resetTokenHash: text('reset_token_hash'),
  resetTokenExpiresAt: timestamp('reset_token_expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  memberId: integer('member_id')
    .references(() => members.id)
    .notNull(),
  type: text('type').notNull(), // membership | renewal | other
  description: text('description').notNull(),
  amountKobo: integer('amount_kobo').notNull(),
  currency: text('currency').notNull().default('NGN'),
  gateway: text('gateway').notNull().default('paystack'), // paystack | manual
  gatewayReference: text('gateway_reference').notNull().unique(),
  status: text('status').notNull().default('pending'), // pending | success | failed
  paidAt: timestamp('paid_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const feeLedger = pgTable('fee_ledger', {
  id: serial('id').primaryKey(),
  memberId: integer('member_id')
    .references(() => members.id)
    .notNull(),
  periodStart: timestamp('period_start').notNull(),
  periodEnd: timestamp('period_end').notNull(),
  feeDueKobo: integer('fee_due_kobo').notNull(),
  feePaidKobo: integer('fee_paid_kobo').notNull().default(0),
  status: text('status').notNull().default('unpaid'), // unpaid | partial | paid
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const referralRewards = pgTable('referral_rewards', {
  id: serial('id').primaryKey(),
  referrerMemberId: integer('referrer_member_id')
    .references(() => members.id)
    .notNull(),
  referredMemberId: integer('referred_member_id')
    .references(() => members.id)
    .notNull(),
  sourcePaymentId: integer('source_payment_id')
    .references(() => payments.id)
    .notNull()
    .unique(),
  baseAmountKobo: integer('base_amount_kobo').notNull(),
  ratePercent: integer('rate_percent').notNull().default(20),
  rewardKobo: integer('reward_kobo').notNull(),
  level: integer('level').notNull().default(1),
  status: text('status').notNull().default('pending'), // pending | activated | paid
  activateOn: text('activate_on').notNull(), // YYYY-MM
  activatedAt: timestamp('activated_at'),
  paidAt: timestamp('paid_at'),
  payoutReference: text('payout_reference'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const chaplainApplications = pgTable('chaplain_applications', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  gender: text('gender'),
  address: text('address').notNull(),
  state: text('state').notNull(),
  country: text('country').notNull().default('Nigeria'),
  church: text('church').notNull(),
  denomination: text('denomination').notNull(),
  ministerialPosition: text('ministerial_position').notNull(),
  yearsInMinistry: integer('years_in_ministry').notNull(),
  qualifications: text('qualifications').notNull(),
  reason: text('reason').notNull(),
  referenceName: text('reference_name').notNull(),
  referencePhone: text('reference_phone').notNull(),
  cvUrl: text('cv_url'),
  declarationAccepted: boolean('declaration_accepted').notNull().default(true),
  status: text('status').notNull().default('New'), // New | Reviewing | Approved | Declined
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const insuranceMembers = pgTable('insurance_members', {
  id: serial('id').primaryKey(),
  memberId: integer('member_id')
    .references(() => members.id)
    .notNull()
    .unique(),
  nextOfKinName: text('next_of_kin_name').notNull(),
  nextOfKinRelationship: text('next_of_kin_relationship').notNull(),
  nextOfKinPhone: text('next_of_kin_phone').notNull(),
  nextOfKinAddress: text('next_of_kin_address').notNull(),
  beneficiaryDetails: text('beneficiary_details'),
  consentAccepted: boolean('consent_accepted').notNull().default(true),
  status: text('status').notNull().default('Pending'), // Pending | Approved | Rejected
  approvedAt: timestamp('approved_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const insuranceClaims = pgTable('insurance_claims', {
  id: serial('id').primaryKey(),
  claimReference: text('claim_reference').notNull().unique(),
  memberId: integer('member_id')
    .references(() => members.id)
    .notNull(),
  claimType: text('claim_type').notNull(), // Injury | Death
  affectedMemberName: text('affected_member_name').notNull(),
  incidentDate: text('incident_date').notNull(),
  incidentPlace: text('incident_place').notNull(),
  description: text('description').notNull(),
  claimantName: text('claimant_name').notNull(),
  claimantRelationship: text('claimant_relationship').notNull(),
  contactPhone: text('contact_phone').notNull(),
  documents: jsonb('documents')
    .$type<Array<{ name: string; url: string; size: number; mimeType: string }>>()
    .notNull()
    .default([]),
  status: text('status').notNull().default('Submitted'), // Submitted | Under Review | More Information Needed | Approved | Rejected | Paid
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const posts = pgTable('posts', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull(), // News Bulletin | Blog | Announcements | Insurance
  excerpt: text('excerpt').notNull(),
  body: text('body').notNull(),
  coverUrl: text('cover_url'),
  author: text('author').notNull(),
  status: text('status').notNull().default('published'), // draft | published | scheduled
  publishedAt: timestamp('published_at'),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('unread'), // unread | read | replied
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const bookshopWaitlist = pgTable('bookshop_waitlist', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  fullName: text('full_name').notNull(),
  firebaseUid: text('firebase_uid').unique(),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('editor'), // super_admin | editor
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLog = pgTable('audit_log', {
  id: serial('id').primaryKey(),
  actor: text('actor').notNull(),
  action: text('action').notNull(),
  entity: text('entity').notNull(),
  entityId: text('entity_id'),
  details: text('details'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const emailOutbox = pgTable('email_outbox', {
  id: serial('id').primaryKey(),
  toEmail: text('to_email').notNull(),
  subject: text('subject').notNull(),
  bodyPreview: text('body_preview').notNull(),
  templateKey: text('template_key').notNull(),
  status: text('status').notNull().default('sent'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
