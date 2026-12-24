import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import multer from 'multer';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  adminUsers,
  auditLog,
  bookshopWaitlist,
  chaplainApplications,
  contactMessages,
  emailOutbox,
  feeLedger,
  insuranceClaims,
  insuranceMembers,
  members,
  payments,
  posts,
  referralRewards,
  settings,
} from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getActiveBackend, isAppwriteConfigured } from './appwrite/config.ts';
import { generateMemberEbookPdf } from './ebook.ts';
import { sendTransactionalEmail } from './email.ts';
import {
  confirmPaymentAndActivate,
  runMonthlyActivation,
  verifyPaystackSignature,
} from './membershipService.ts';
import {
  ensureSeeded,
  formatAdminKey,
  getSettingsMap,
  isFirstRunAdminBootstrapNeeded,
  normalizeMembershipNumber,
} from './seed.ts';
import {
  UPLOAD_ROOT,
  formatNairaFromKobo,
  hashPassword,
  rateLimit,
  resolveSafeUploadPath,
  sanitizeUrl,
  signEbookToken,
  signSessionToken,
  verifyEbookToken,
  verifyPassword,
  verifySessionToken,
  type SessionClaims,
} from './security.ts';

// Ensure upload directories exist securely outside webroot
const CHAPLAIN_CV_DIR = path.join(UPLOAD_ROOT, 'chaplain-cvs');
const CLAIM_DOCS_DIR = path.join(UPLOAD_ROOT, 'insurance-claims');
fs.mkdirSync(CHAPLAIN_CV_DIR, { recursive: true });
fs.mkdirSync(CLAIM_DOCS_DIR, { recursive: true });

const cvUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, CHAPLAIN_CV_DIR),
    filename: (_req, file, cb) => {
      const ext = '.pdf';
      cb(null, `cv-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.mimetype === 'application/pdf' || ext === '.pdf') {
      cb(null, true);
    } else {
      cb(new Error('CV must be a PDF document (max 5MB).'));
    }
  },
});

const claimDocsUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, CLAIM_DOCS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeExt = ['.pdf', '.jpg', '.jpeg', '.png'].includes(ext) ? ext : '.bin';
      cb(null, `claim-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (
      allowedMimes.includes(file.mimetype) ||
      ['.pdf', '.jpg', '.jpeg', '.png'].includes(ext)
    ) {
      cb(null, true);
    } else {
      cb(new Error('Claim documents must be PDF, JPG, or PNG files (max 5MB each).'));
    }
  },
});

interface AuthedRequest extends Request {
  session?: SessionClaims;
  rawBody?: Buffer;
}

async function resolveBearerSession(req: AuthedRequest): Promise<SessionClaims | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  const localClaims = verifySessionToken(token);
  if (localClaims) return localClaims;

  // Fallback: verify Firebase ID token if signed in via Google
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    if (!email) return null;
    const [adminRow] = await db
      .select()
      .from(adminUsers)
      .where(or(eq(adminUsers.firebaseUid, decoded.uid), eq(adminUsers.email, email)))
      .limit(1);
    if (adminRow) {
      return {
        sub: String(adminRow.id),
        kind: 'admin',
        role: adminRow.role === 'super_admin' ? 'super_admin' : 'editor',
        email: adminRow.email,
        exp: Math.floor(Date.now() / 1000) + 3600,
      };
    }
  } catch {
    return null;
  }
  return null;
}

async function requireMemberAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const session = await resolveBearerSession(req);
  if (!session || session.kind !== 'member') {
    res.status(401).json({ error: 'Please log in with your Membership Number to continue.' });
    return;
  }
  req.session = session;
  next();
}

async function requireAdminAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const session = await resolveBearerSession(req);
  if (!session || session.kind !== 'admin') {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  req.session = session;
  next();
}

function requireSuperAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.session || req.session.role !== 'super_admin') {
    res.status(403).json({ error: 'Super Admin access is required for this module.' });
    return;
  }
  next();
}

function toCsvCell(val: unknown): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function createApiRouter() {
  const router = express.Router();

  // Lazy seed middleware on API calls
  router.use(async (_req, _res, next) => {
    try {
      await ensureSeeded();
      next();
    } catch (error) {
      next(error);
    }
  });

  // ── Health & Public Config ──────────────────────────────────────────────────
  router.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  router.get('/backend/status', (_req, res) => {
    res.json({
      activeBackend: getActiveBackend(),
      appwriteConfigured: isAppwriteConfigured(),
      cloudSqlConfigured: Boolean(process.env['SQL_HOST']?.trim()),
    });
  });

  router.get('/public/config', async (_req, res) => {
    const s = await getSettingsMap();
    res.json({
      membershipFeeKobo: Number(s['membership_fee_kobo'] || '100000'),
      referralRatePercent: Number(s['referral_rate_percent'] || '20'),
      referralLevels: Number(s['referral_levels'] || '1'),
      activationDay: Number(s['activation_day'] || '1'),
      amazonPageUrl: sanitizeUrl(s['amazon_page_url']) || 'https://www.amazon.com',
      whatsappNumber: s['whatsapp_number'] || '2348030002233',
      contactEmail: s['contact_email'] || 'secretariat@cadefo.org',
      contactPhone: s['contact_phone'] || '+234 803 000 2233',
      contactAddress: s['contact_address'] || 'CADEFO House, Ikeja, Lagos, Nigeria',
      facebookUrl: sanitizeUrl(s['facebook_url']),
      xUrl: sanitizeUrl(s['x_url']),
      linkedinUrl: sanitizeUrl(s['linkedin_url']),
      ebookTitle: s['ebook_title'],
      paystackConfigured: Boolean(process.env['PAYSTACK_SECRET_KEY']?.trim()),
    });
  });

  // ── Live Referrer Validation ────────────────────────────────────────────────
  router.get('/referrers/validate', async (req, res) => {
    const code = normalizeMembershipNumber(String(req.query['code'] || ''));
    if (!code || !/^CADEFO-\d{4,}$/.test(code)) {
      res.json({ valid: false });
      return;
    }
    const [found] = await db
      .select({
        id: members.id,
        fullName: members.fullName,
        membershipNumber: members.membershipNumber,
        status: members.status,
      })
      .from(members)
      .where(and(eq(members.membershipNumber, code), eq(members.status, 'active')))
      .limit(1);

    if (!found) {
      res.json({ valid: false });
      return;
    }
    const firstName = found.fullName.split(/\s+/)[0] || found.fullName;
    res.json({ valid: true, firstName, membershipNumber: found.membershipNumber });
  });

  // ── Public Posts (News Bulletin, Blog, Announcements, Insurance) ────────────
  router.get('/posts', async (req, res) => {
    const search = String(req.query['search'] || '').trim();
    const category = String(req.query['category'] || '').trim();
    const page = Math.max(1, Number(req.query['page'] || '1'));
    const limit = Math.min(20, Math.max(1, Number(req.query['limit'] || '9')));
    const offset = (page - 1) * limit;

    const filters = [eq(posts.status, 'published')];
    if (category && category !== 'All') {
      filters.push(eq(posts.category, category));
    }
    if (search) {
      filters.push(
        or(ilike(posts.title, `%${search}%`), ilike(posts.excerpt, `%${search}%`))!,
      );
    }

    const rows = await db
      .select()
      .from(posts)
      .where(and(...filters))
      .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
      .limit(limit)
      .offset(offset);

    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(posts)
      .where(and(...filters));

    const total = countResult[0]?.count ?? 0;

    res.json({
      posts: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  });

  router.get('/posts/:slug', async (req, res) => {
    const slug = String(req.params['slug'] || '').trim();
    const [post] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.slug, slug), eq(posts.status, 'published')))
      .limit(1);

    if (!post) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }

    const related = await db
      .select()
      .from(posts)
      .where(and(eq(posts.status, 'published'), sql`${posts.id} <> ${post.id}`))
      .orderBy(desc(posts.publishedAt))
      .limit(3);

    res.json({ post, related });
  });

  // ── Public Forms (Contact, Bookshop Waitlist, Chaplain Application) ─────────
  router.post('/contact', rateLimit(10, 15 * 60 * 1000), async (req, res) => {
    const schema = z.object({
      name: z.string().min(2).max(120),
      email: z.string().email().max(160),
      phone: z.string().max(40).optional(),
      subject: z.string().min(2).max(160),
      message: z.string().min(10).max(4000),
      website_hp: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required contact fields accurately.' });
      return;
    }
    if (parsed.data.website_hp && parsed.data.website_hp.trim().length > 0) {
      res.json({ ok: true });
      return;
    }

    const [created] = await db
      .insert(contactMessages)
      .values({
        name: parsed.data.name.trim(),
        email: parsed.data.email.trim().toLowerCase(),
        phone: parsed.data.phone?.trim() || null,
        subject: parsed.data.subject.trim(),
        message: parsed.data.message.trim(),
      })
      .returning();

    const s = await getSettingsMap();
    await sendTransactionalEmail({
      to: s['contact_email'] || 'secretariat@cadefo.org',
      subject: `[CADEFO Contact] ${parsed.data.subject}`,
      templateKey: 'contact_admin',
      text: `New message from ${parsed.data.name} (${parsed.data.email}, ${
        parsed.data.phone || 'N/A'
      }):\n\n${parsed.data.message}`,
      html: `<p><strong>From:</strong> ${parsed.data.name} (${parsed.data.email})</p><p>${parsed.data.message}</p>`,
    });

    res.status(201).json({ id: created.id, message: 'Message received. Our secretariat will respond shortly.' });
  });

  router.post('/bookshop/waitlist', rateLimit(10, 15 * 60 * 1000), async (req, res) => {
    const schema = z.object({
      email: z.string().email().max(160),
      website_hp: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (parsed.data.website_hp && parsed.data.website_hp.trim().length > 0) {
      res.json({ ok: true });
      return;
    }

    await db
      .insert(bookshopWaitlist)
      .values({ email: parsed.data.email.trim().toLowerCase() })
      .onConflictDoNothing({ target: bookshopWaitlist.email });

    res.status(201).json({ ok: true, message: 'You are on the CADEFO Bookshop notification list.' });
  });

  router.post(
    '/chaplains/apply',
    rateLimit(8, 15 * 60 * 1000),
    cvUpload.single('cv'),
    async (req, res) => {
      const schema = z.object({
        fullName: z.string().min(2).max(120),
        email: z.string().email().max(160),
        phone: z.string().min(7).max(40),
        gender: z.string().max(30).optional(),
        address: z.string().min(3).max(250),
        state: z.string().min(2).max(80),
        country: z.string().min(2).max(80).default('Nigeria'),
        church: z.string().min(2).max(160),
        denomination: z.string().min(2).max(120),
        ministerialPosition: z.string().min(2).max(120),
        yearsInMinistry: z.coerce.number().int().min(0).max(80),
        qualifications: z.string().min(2).max(1000),
        reason: z.string().min(10).max(3000),
        referenceName: z.string().min(2).max(120),
        referencePhone: z.string().min(7).max(40),
        declarationAccepted: z.coerce.boolean().refine((v) => v === true),
        website_hp: z.string().optional(),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        if (req.file) fs.unlink(req.file.path, () => undefined);
        res.status(400).json({ error: 'Please complete all required chaplain application fields.' });
        return;
      }

      if (parsed.data.website_hp && parsed.data.website_hp.trim().length > 0) {
        if (req.file) fs.unlink(req.file.path, () => undefined);
        res.json({ ok: true });
        return;
      }

      const cvUrl = req.file ? `/api/uploads/chaplain-cvs/${req.file.filename}` : null;

      const [created] = await db
        .insert(chaplainApplications)
        .values({
          fullName: parsed.data.fullName.trim(),
          email: parsed.data.email.trim().toLowerCase(),
          phone: parsed.data.phone.trim(),
          gender: parsed.data.gender?.trim() || null,
          address: parsed.data.address.trim(),
          state: parsed.data.state.trim(),
          country: parsed.data.country.trim(),
          church: parsed.data.church.trim(),
          denomination: parsed.data.denomination.trim(),
          ministerialPosition: parsed.data.ministerialPosition.trim(),
          yearsInMinistry: parsed.data.yearsInMinistry,
          qualifications: parsed.data.qualifications.trim(),
          reason: parsed.data.reason.trim(),
          referenceName: parsed.data.referenceName.trim(),
          referencePhone: parsed.data.referencePhone.trim(),
          cvUrl,
          declarationAccepted: true,
        })
        .returning();

      const s = await getSettingsMap();
      await sendTransactionalEmail({
        to: created.email,
        subject: 'CADEFO Chaplaincy Application Received',
        templateKey: 'chaplain_applicant',
        text: `Dear ${created.fullName},\n\nThank you for applying to serve with the CADEFO Chaplaincy Corps. Your application (Ref #CH-${created.id}) has been received and will be reviewed by our Chaplaincy Board.`,
        html: `<p>Dear <strong>${created.fullName}</strong>,</p><p>Thank you for applying to serve with the CADEFO Chaplaincy Corps. Reference: <strong>#CH-${created.id}</strong>.</p>`,
      });

      await sendTransactionalEmail({
        to: s['contact_email'] || 'secretariat@cadefo.org',
        subject: `New Chaplaincy Application: ${created.fullName}`,
        templateKey: 'chaplain_admin',
        text: `New Chaplaincy application #CH-${created.id} from ${created.fullName} (${created.church}, ${created.state}).`,
        html: `<p>New Chaplaincy application <strong>#CH-${created.id}</strong> from <strong>${created.fullName}</strong> (${created.church}, ${created.state}).</p>`,
      });

      res.status(201).json({
        id: created.id,
        reference: `CH-${created.id}`,
        message: 'Application submitted successfully. Confirmation has been sent to your email.',
      });
    },
  );

  // ── Business Club Registration & Payment ──────────────────────────────────
  router.post('/members/register', rateLimit(15, 15 * 60 * 1000), async (req, res) => {
    const schema = z.object({
      fullName: z.string().min(2).max(120),
      email: z.string().email().max(160),
      phone: z.string().min(7).max(40),
      gender: z.string().max(30).optional(),
      address: z.string().max(250).optional(),
      city: z.string().max(80).optional(),
      state: z.string().max(80).optional(),
      country: z.string().max(80).default('Nigeria'),
      occupation: z.string().max(120).optional(),
      church: z.string().max(160).optional(),
      referrerCodeOrName: z.string().max(120).optional(),
      bankName: z.string().max(100).optional(),
      accountNumber: z.string().max(30).optional(),
      accountName: z.string().max(120).optional(),
      password: z.string().min(8).max(100),
      acceptTerms: z.boolean().refine((v) => v === true),
      website_hp: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please review the registration form and fix any missing fields.' });
      return;
    }
    if (parsed.data.website_hp && parsed.data.website_hp.trim().length > 0) {
      res.status(400).json({ error: 'Submission rejected.' });
      return;
    }

    const cleanEmail = parsed.data.email.trim().toLowerCase();
    const existing = await db
      .select()
      .from(members)
      .where(eq(members.email, cleanEmail))
      .limit(1);

    if (existing.length > 0 && existing[0].status === 'active') {
      res.status(409).json({
        error: 'An active Business Club account already exists for this email. Please log in instead.',
      });
      return;
    }

    // Resolve referrer if supplied
    let referrerMemberId: number | null = null;
    let referrerNameText: string | null = null;
    let referrerResolved = true;
    const rawRef = parsed.data.referrerCodeOrName?.trim() || '';

    if (rawRef.length > 0) {
      const normalizedCode = normalizeMembershipNumber(rawRef);
      if (/^CADEFO-\d{4,}$/.test(normalizedCode)) {
        const [refMember] = await db
          .select()
          .from(members)
          .where(and(eq(members.membershipNumber, normalizedCode), eq(members.status, 'active')))
          .limit(1);
        if (refMember) {
          referrerMemberId = refMember.id;
          referrerResolved = true;
        } else {
          referrerNameText = rawRef;
          referrerResolved = false;
        }
      } else {
        referrerNameText = rawRef;
        referrerResolved = false;
      }
    }

    const s = await getSettingsMap();
    const feeKobo = Number(s['membership_fee_kobo'] || '100000');
    const passwordHash = hashPassword(parsed.data.password);

    let memberRecord: typeof members.$inferSelect;
    if (existing.length > 0 && existing[0].status === 'pending') {
      const [updated] = await db
        .update(members)
        .set({
          fullName: parsed.data.fullName.trim(),
          phone: parsed.data.phone.trim(),
          gender: parsed.data.gender?.trim() || null,
          address: parsed.data.address?.trim() || null,
          city: parsed.data.city?.trim() || null,
          state: parsed.data.state?.trim() || null,
          country: parsed.data.country.trim(),
          occupation: parsed.data.occupation?.trim() || null,
          church: parsed.data.church?.trim() || null,
          bankName: parsed.data.bankName?.trim() || null,
          accountNumber: parsed.data.accountNumber?.trim() || null,
          accountName: parsed.data.accountName?.trim() || null,
          passwordHash,
          referrerMemberId,
          referrerNameText,
          referrerResolved,
        })
        .where(eq(members.id, existing[0].id))
        .returning();
      memberRecord = updated;
    } else {
      const [inserted] = await db
        .insert(members)
        .values({
          fullName: parsed.data.fullName.trim(),
          email: cleanEmail,
          phone: parsed.data.phone.trim(),
          gender: parsed.data.gender?.trim() || null,
          address: parsed.data.address?.trim() || null,
          city: parsed.data.city?.trim() || null,
          state: parsed.data.state?.trim() || null,
          country: parsed.data.country.trim(),
          occupation: parsed.data.occupation?.trim() || null,
          church: parsed.data.church?.trim() || null,
          bankName: parsed.data.bankName?.trim() || null,
          accountNumber: parsed.data.accountNumber?.trim() || null,
          accountName: parsed.data.accountName?.trim() || null,
          passwordHash,
          status: 'pending',
          referrerMemberId,
          referrerNameText,
          referrerResolved,
        })
        .returning();
      memberRecord = inserted;

      const now = new Date();
      const nextYear = new Date(now);
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      await db.insert(feeLedger).values({
        memberId: memberRecord.id,
        periodStart: now,
        periodEnd: nextYear,
        feeDueKobo: feeKobo,
        feePaidKobo: 0,
        status: 'unpaid',
      });
    }

    const reference = `CADEFO-PSK-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    await db.insert(payments).values({
      memberId: memberRecord.id,
      type: 'membership',
      description: 'World Christian Business Club Annual Membership',
      amountKobo: feeKobo,
      currency: 'NGN',
      gateway: 'paystack',
      gatewayReference: reference,
      status: 'pending',
    });

    const paystackSecret = process.env['PAYSTACK_SECRET_KEY']?.trim();
    const appUrl = process.env['APP_URL'] || 'http://localhost:3000';

    if (paystackSecret) {
      try {
        const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${paystackSecret}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: memberRecord.email,
            amount: feeKobo,
            reference,
            callback_url: `${appUrl}/business-club/join?reference=${encodeURIComponent(reference)}`,
            metadata: {
              memberId: memberRecord.id,
              fullName: memberRecord.fullName,
              type: 'membership',
            },
          }),
        });
        const initData = (await initRes.json()) as {
          status?: boolean;
          data?: { authorization_url?: string };
          message?: string;
        };
        if (initData.status && initData.data?.authorization_url) {
          res.status(201).json({
            mode: 'paystack',
            reference,
            amountKobo: feeKobo,
            authorizationUrl: initData.data.authorization_url,
          });
          return;
        }
      } catch (err) {
        console.error('Paystack initialization failed:', err);
      }
    }

    res.status(201).json({
      mode: 'paystack_test_checkout',
      reference,
      amountKobo: feeKobo,
      email: memberRecord.email,
      fullName: memberRecord.fullName,
    });
  });

  router.post('/payments/verify', rateLimit(20, 15 * 60 * 1000), async (req, res) => {
    const schema = z.object({
      reference: z.string().min(6).max(120),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid payment reference.' });
      return;
    }

    const ref = parsed.data.reference.trim();
    const paystackSecret = process.env['PAYSTACK_SECRET_KEY']?.trim();

    if (paystackSecret && !ref.startsWith('PSK-SEED-')) {
      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(ref)}`,
        {
          headers: { Authorization: `Bearer ${paystackSecret}` },
        },
      );
      const verifyJson = (await verifyRes.json()) as {
        status?: boolean;
        data?: { status?: string; amount?: number };
      };
      if (!verifyJson.status || verifyJson.data?.status !== 'success') {
        res.status(402).json({ error: 'Paystack has not confirmed this payment yet.' });
        return;
      }
    }

    const activation = await confirmPaymentAndActivate(ref, 'paystack', 'paystack_verify');
    if ('notFound' in activation) {
      res.status(404).json({ error: 'Payment reference not found.' });
      return;
    }

    const memberToken = signSessionToken({
      sub: String(activation.member.id),
      kind: 'member',
      email: activation.member.email,
      membershipNumber: activation.member.membershipNumber || undefined,
    });

    const ebookToken = signEbookToken(activation.member.id);

    res.json({
      verified: true,
      membershipNumber: activation.member.membershipNumber,
      fullName: activation.member.fullName,
      email: activation.member.email,
      expiresAt: activation.member.expiresAt,
      amountKobo: activation.payment.amountKobo,
      reference: activation.payment.gatewayReference,
      ebookDownloadUrl: `/api/ebook/download?token=${encodeURIComponent(ebookToken)}`,
      token: memberToken,
    });
  });

  // Paystack Webhook (HMAC-SHA512 verified against rawBody)
  router.post('/webhooks/paystack', async (req: AuthedRequest, res) => {
    const signature = req.headers['x-paystack-signature'];
    const rawBody = req.rawBody;
    if (!rawBody || !verifyPaystackSignature(rawBody, typeof signature === 'string' ? signature : undefined)) {
      res.status(401).json({ error: 'Invalid Paystack webhook signature.' });
      return;
    }

    const event = req.body as { event?: string; data?: { reference?: string } };
    if (event.event === 'charge.success' && event.data?.reference) {
      await confirmPaymentAndActivate(event.data.reference, 'paystack', 'paystack_webhook');
    }
    res.json({ received: true });
  });

  // Secure Time-Limited E-Book PDF Download
  router.get('/ebook/download', async (req, res) => {
    const token = String(req.query['token'] || '');
    const decoded = verifyEbookToken(token);
    if (!decoded) {
      res.status(403).json({
        error: 'This E-Book download link has expired or is invalid. Please log in to your Member Dashboard to download it again.',
      });
      return;
    }

    const [member] = await db
      .select()
      .from(members)
      .where(eq(members.id, decoded.memberId))
      .limit(1);

    if (!member || !member.membershipNumber) {
      res.status(404).json({ error: 'Active member record not found.' });
      return;
    }

    const pdf = generateMemberEbookPdf(member.fullName, member.membershipNumber);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="CADEFO-Business-Club-EBook-${member.membershipNumber}.pdf"`,
    );
    res.send(pdf);
  });

  // ── Member Auth ─────────────────────────────────────────────────────────────
  router.post('/auth/member/login', rateLimit(20, 15 * 60 * 1000), async (req, res) => {
    const schema = z.object({
      membershipNumber: z.string().min(4).max(40),
      password: z.string().min(1).max(120),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter your Membership Number and password.' });
      return;
    }

    const memNo = normalizeMembershipNumber(parsed.data.membershipNumber);
    const [member] = await db
      .select()
      .from(members)
      .where(eq(members.membershipNumber, memNo))
      .limit(1);

    if (!member) {
      res.status(401).json({ error: 'Invalid Membership Number or password.' });
      return;
    }

    if (member.lockedUntil && member.lockedUntil > new Date()) {
      const mins = Math.ceil((member.lockedUntil.getTime() - Date.now()) / 60000);
      res.status(423).json({
        error: `Account temporarily locked after repeated failed attempts. Try again in ${mins} minute(s).`,
      });
      return;
    }

    if (member.status === 'suspended') {
      res.status(403).json({ error: 'Your membership is currently suspended. Contact CADEFO support.' });
      return;
    }

    const ok = verifyPassword(parsed.data.password, member.passwordHash);
    if (!ok) {
      const nextAttempts = member.failedLoginAttempts + 1;
      const lockedUntil =
        nextAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
      await db
        .update(members)
        .set({
          failedLoginAttempts: nextAttempts >= 5 ? 0 : nextAttempts,
          lockedUntil,
        })
        .where(eq(members.id, member.id));

      res.status(401).json({
        error:
          nextAttempts >= 5
            ? 'Too many failed attempts. Account locked for 15 minutes.'
            : 'Invalid Membership Number or password.',
      });
      return;
    }

    await db
      .update(members)
      .set({ failedLoginAttempts: 0, lockedUntil: null })
      .where(eq(members.id, member.id));

    const token = signSessionToken({
      sub: String(member.id),
      kind: 'member',
      email: member.email,
      membershipNumber: member.membershipNumber || undefined,
    });

    res.json({
      token,
      member: {
        id: member.id,
        membershipNumber: member.membershipNumber,
        fullName: member.fullName,
        email: member.email,
        status: member.status,
      },
    });
  });

  router.post('/auth/member/forgot-password', rateLimit(5, 15 * 60 * 1000), async (req, res) => {
    const schema = z.object({
      membershipNumber: z.string().min(4).max(40),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter your Membership Number.' });
      return;
    }

    const memNo = normalizeMembershipNumber(parsed.data.membershipNumber);
    const [member] = await db
      .select()
      .from(members)
      .where(eq(members.membershipNumber, memNo))
      .limit(1);

    if (member) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      await db
        .update(members)
        .set({ resetTokenHash: tokenHash, resetTokenExpiresAt: expiresAt })
        .where(eq(members.id, member.id));

      const appUrl = process.env['APP_URL'] || 'http://localhost:3000';
      const resetLink = `${appUrl}/business-club/login?reset=${encodeURIComponent(rawToken)}`;

      await sendTransactionalEmail({
        to: member.email,
        subject: 'CADEFO Member Password Reset',
        templateKey: 'password_reset',
        text: `Dear ${member.fullName},\n\nUse this link within 1 hour to reset your World Christian Business Club password:\n${resetLink}`,
        html: `<p>Dear <strong>${member.fullName}</strong>,</p><p><a href="${resetLink}">Reset your password</a> (valid for 1 hour).</p>`,
      });
    }

    res.json({
      ok: true,
      message: 'If that Membership Number is registered, a reset link has been sent to the email on file.',
    });
  });

  router.post('/auth/member/reset-password', rateLimit(10, 15 * 60 * 1000), async (req, res) => {
    const schema = z.object({
      token: z.string().min(10),
      password: z.string().min(8).max(100),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid reset token and password (min 8 chars) required.' });
      return;
    }

    const tokenHash = crypto.createHash('sha256').update(parsed.data.token).digest('hex');
    const [member] = await db
      .select()
      .from(members)
      .where(eq(members.resetTokenHash, tokenHash))
      .limit(1);

    if (!member || !member.resetTokenExpiresAt || member.resetTokenExpiresAt < new Date()) {
      res.status(400).json({ error: 'Password reset link is invalid or expired.' });
      return;
    }

    await db
      .update(members)
      .set({
        passwordHash: hashPassword(parsed.data.password),
        resetTokenHash: null,
        resetTokenExpiresAt: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
      })
      .where(eq(members.id, member.id));

    res.json({ ok: true, message: 'Password updated. You may now log in.' });
  });

  // ── Member Protected Routes ─────────────────────────────────────────────────
  router.get('/member/dashboard', requireMemberAuth, async (req: AuthedRequest, res) => {
    const memberId = Number(req.session!.sub);
    const [member] = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
    if (!member) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }

    // Check expiry automatically on read
    let effectiveStatus = member.status;
    if (member.status === 'active' && member.expiresAt && member.expiresAt < new Date()) {
      effectiveStatus = 'expired';
      await db.update(members).set({ status: 'expired' }).where(eq(members.id, member.id));
    }

    const paymentRows = await db
      .select()
      .from(payments)
      .where(eq(payments.memberId, member.id))
      .orderBy(desc(payments.createdAt));

    const ledgerRows = await db
      .select()
      .from(feeLedger)
      .where(eq(feeLedger.memberId, member.id))
      .orderBy(desc(feeLedger.createdAt));

    const s = await getSettingsMap();
    const annualFeeKobo = Number(s['membership_fee_kobo'] || '100000');

    const totalDueFromLedger = ledgerRows.reduce(
      (sum, row) => sum + Math.max(0, row.feeDueKobo - row.feePaidKobo),
      0,
    );
    const feeDueKobo =
      effectiveStatus === 'expired' ? Math.max(annualFeeKobo, totalDueFromLedger) : totalDueFromLedger;

    const feePaidKobo = paymentRows
      .filter((p) => p.status === 'success' && (p.type === 'membership' || p.type === 'renewal'))
      .reduce((sum, p) => sum + p.amountKobo, 0);

    const otherPaidKobo = paymentRows
      .filter((p) => p.status === 'success' && p.type === 'other')
      .reduce((sum, p) => sum + p.amountKobo, 0);

    const referredRows = await db
      .select({
        id: members.id,
        fullName: members.fullName,
        membershipNumber: members.membershipNumber,
        status: members.status,
        joinedAt: members.joinedAt,
        createdAt: members.createdAt,
      })
      .from(members)
      .where(eq(members.referrerMemberId, member.id))
      .orderBy(desc(members.createdAt));

    const rewardRows = await db
      .select()
      .from(referralRewards)
      .where(eq(referralRewards.referrerMemberId, member.id))
      .orderBy(desc(referralRewards.createdAt));

    const [insuranceMembership] = await db
      .select()
      .from(insuranceMembers)
      .where(eq(insuranceMembers.memberId, member.id))
      .limit(1);

    const claims = await db
      .select()
      .from(insuranceClaims)
      .where(eq(insuranceClaims.memberId, member.id))
      .orderBy(desc(insuranceClaims.createdAt));

    const ebookToken = signEbookToken(member.id);

    res.json({
      member: {
        id: member.id,
        membershipNumber: member.membershipNumber,
        fullName: member.fullName,
        email: member.email,
        phone: member.phone,
        gender: member.gender,
        address: member.address,
        city: member.city,
        state: member.state,
        country: member.country,
        occupation: member.occupation,
        church: member.church,
        bankName: member.bankName,
        accountNumber: member.accountNumber,
        accountName: member.accountName,
        status: effectiveStatus,
        joinedAt: member.joinedAt,
        expiresAt: member.expiresAt,
      },
      summary: {
        feeDueKobo,
        feePaidKobo,
        otherPaidKobo,
        annualFeeKobo,
      },
      payments: paymentRows,
      referrals: {
        people: referredRows,
        rewards: rewardRows,
        totals: {
          pendingKobo: rewardRows
            .filter((r) => r.status === 'pending')
            .reduce((a, r) => a + r.rewardKobo, 0),
          activatedKobo: rewardRows
            .filter((r) => r.status === 'activated')
            .reduce((a, r) => a + r.rewardKobo, 0),
          paidKobo: rewardRows
            .filter((r) => r.status === 'paid')
            .reduce((a, r) => a + r.rewardKobo, 0),
        },
      },
      insurance: {
        membership: insuranceMembership ?? null,
        claims,
      },
      ebookDownloadUrl: `/api/ebook/download?token=${encodeURIComponent(ebookToken)}`,
    });
  });

  router.patch('/member/profile', requireMemberAuth, async (req: AuthedRequest, res) => {
    const memberId = Number(req.session!.sub);
    const schema = z.object({
      phone: z.string().min(7).max(40),
      address: z.string().max(250).optional().nullable(),
      city: z.string().max(80).optional().nullable(),
      state: z.string().max(80).optional().nullable(),
      country: z.string().max(80).optional().nullable(),
      occupation: z.string().max(120).optional().nullable(),
      church: z.string().max(160).optional().nullable(),
      bankName: z.string().max(100).optional().nullable(),
      accountNumber: z.string().max(30).optional().nullable(),
      accountName: z.string().max(120).optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile details.' });
      return;
    }

    const [updated] = await db
      .update(members)
      .set({
        phone: parsed.data.phone.trim(),
        address: parsed.data.address?.trim() || null,
        city: parsed.data.city?.trim() || null,
        state: parsed.data.state?.trim() || null,
        country: parsed.data.country?.trim() || 'Nigeria',
        occupation: parsed.data.occupation?.trim() || null,
        church: parsed.data.church?.trim() || null,
        bankName: parsed.data.bankName?.trim() || null,
        accountNumber: parsed.data.accountNumber?.trim() || null,
        accountName: parsed.data.accountName?.trim() || null,
      })
      .where(eq(members.id, memberId))
      .returning();

    res.json({ ok: true, member: updated });
  });

  router.post('/member/change-password', requireMemberAuth, async (req: AuthedRequest, res) => {
    const memberId = Number(req.session!.sub);
    const schema = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(100),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }

    const [member] = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
    if (!member || !verifyPassword(parsed.data.currentPassword, member.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }

    await db
      .update(members)
      .set({ passwordHash: hashPassword(parsed.data.newPassword) })
      .where(eq(members.id, memberId));

    res.json({ ok: true, message: 'Password changed successfully.' });
  });

  router.post('/member/renew', requireMemberAuth, async (req: AuthedRequest, res) => {
    const memberId = Number(req.session!.sub);
    const [member] = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
    if (!member) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }

    const s = await getSettingsMap();
    const feeKobo = Number(s['membership_fee_kobo'] || '100000');
    const reference = `CADEFO-REN-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    await db.insert(payments).values({
      memberId: member.id,
      type: 'renewal',
      description: 'World Christian Business Club Annual Renewal',
      amountKobo: feeKobo,
      currency: 'NGN',
      gateway: 'paystack',
      gatewayReference: reference,
      status: 'pending',
    });

    const paystackSecret = process.env['PAYSTACK_SECRET_KEY']?.trim();
    const appUrl = process.env['APP_URL'] || 'http://localhost:3000';
    if (paystackSecret) {
      try {
        const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${paystackSecret}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: member.email,
            amount: feeKobo,
            reference,
            callback_url: `${appUrl}/business-club/account?reference=${encodeURIComponent(reference)}`,
          }),
        });
        const initData = (await initRes.json()) as {
          status?: boolean;
          data?: { authorization_url?: string };
        };
        if (initData.status && initData.data?.authorization_url) {
          res.json({
            mode: 'paystack',
            reference,
            amountKobo: feeKobo,
            authorizationUrl: initData.data.authorization_url,
          });
          return;
        }
      } catch (err) {
        console.error('Paystack renewal init failed:', err);
      }
    }

    res.json({
      mode: 'paystack_test_checkout',
      reference,
      amountKobo: feeKobo,
      email: member.email,
      fullName: member.fullName,
    });
  });

  router.get('/payments/:id/receipt', async (req: AuthedRequest, res) => {
    const session = await resolveBearerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const paymentId = Number(req.params['id']);
    const [payment] = await db.select().from(payments).where(eq(payments.id, paymentId)).limit(1);
    if (!payment) {
      res.status(404).json({ error: 'Payment record not found.' });
      return;
    }

    if (session.kind === 'member' && Number(session.sub) !== payment.memberId) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const [member] = await db
      .select()
      .from(members)
      .where(eq(members.id, payment.memberId))
      .limit(1);

    res.json({
      receiptNumber: `RCT-${String(payment.id).padStart(6, '0')}`,
      memberName: member?.fullName || 'Member',
      membershipNumber: member?.membershipNumber || 'Pending',
      description: payment.description,
      type: payment.type,
      amountKobo: payment.amountKobo,
      amountFormatted: formatNairaFromKobo(payment.amountKobo),
      gateway: payment.gateway,
      reference: payment.gatewayReference,
      status: payment.status,
      paidAt: payment.paidAt || payment.createdAt,
    });
  });

  // ── Insurance Members-Only Forms ────────────────────────────────────────────
  router.post('/insurance/join', requireMemberAuth, async (req: AuthedRequest, res) => {
    const memberId = Number(req.session!.sub);
    const [member] = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
    if (!member || member.status !== 'active') {
      res.status(403).json({ error: 'An active World Christian Business Club membership is required.' });
      return;
    }

    const schema = z.object({
      nextOfKinName: z.string().min(2).max(120),
      nextOfKinRelationship: z.string().min(2).max(60),
      nextOfKinPhone: z.string().min(7).max(40),
      nextOfKinAddress: z.string().min(4).max(250),
      beneficiaryDetails: z.string().max(1000).optional(),
      consentAccepted: z.boolean().refine((v) => v === true),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required Next of Kin and consent fields.' });
      return;
    }

    const existing = await db
      .select()
      .from(insuranceMembers)
      .where(eq(insuranceMembers.memberId, memberId))
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db
        .update(insuranceMembers)
        .set({
          nextOfKinName: parsed.data.nextOfKinName.trim(),
          nextOfKinRelationship: parsed.data.nextOfKinRelationship.trim(),
          nextOfKinPhone: parsed.data.nextOfKinPhone.trim(),
          nextOfKinAddress: parsed.data.nextOfKinAddress.trim(),
          beneficiaryDetails: parsed.data.beneficiaryDetails?.trim() || null,
          consentAccepted: true,
          status: existing[0].status === 'Approved' ? 'Approved' : 'Pending',
        })
        .where(eq(insuranceMembers.memberId, memberId))
        .returning();
      res.json({ membership: updated, message: 'Insurance group enrolment updated.' });
      return;
    }

    const [created] = await db
      .insert(insuranceMembers)
      .values({
        memberId,
        nextOfKinName: parsed.data.nextOfKinName.trim(),
        nextOfKinRelationship: parsed.data.nextOfKinRelationship.trim(),
        nextOfKinPhone: parsed.data.nextOfKinPhone.trim(),
        nextOfKinAddress: parsed.data.nextOfKinAddress.trim(),
        beneficiaryDetails: parsed.data.beneficiaryDetails?.trim() || null,
        consentAccepted: true,
        status: 'Pending',
      })
      .returning();

    await sendTransactionalEmail({
      to: member.email,
      subject: 'CADEFO Members Life Insurance Group — Enrolment Received',
      templateKey: 'insurance_join_received',
      text: `Dear ${member.fullName},\n\nWe have received your request to join the CADEFO Members' Life Insurance Group (${member.membershipNumber}). Our committee will review and confirm your enrolment.`,
      html: `<p>Dear <strong>${member.fullName}</strong>,</p><p>We have received your enrolment request for the CADEFO Members' Life Insurance Group.</p>`,
    });

    res.status(201).json({
      membership: created,
      message: 'Enrolment submitted for review by the CADEFO Insurance Committee.',
    });
  });

  router.post(
    '/insurance/claims',
    requireMemberAuth,
    claimDocsUpload.array('documents', 5),
    async (req: AuthedRequest, res) => {
      const memberId = Number(req.session!.sub);
      const [member] = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
      if (!member) {
        res.status(404).json({ error: 'Member not found.' });
        return;
      }

      const schema = z.object({
        claimType: z.enum(['Injury', 'Death']),
        affectedMemberName: z.string().min(2).max(120),
        incidentDate: z.string().min(4).max(30),
        incidentPlace: z.string().min(2).max(160),
        description: z.string().min(10).max(3000),
        claimantName: z.string().min(2).max(120),
        claimantRelationship: z.string().min(2).max(60),
        contactPhone: z.string().min(7).max(40),
      });

      const files = (req.files as Express.Multer.File[]) || [];
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        for (const f of files) fs.unlink(f.path, () => undefined);
        res.status(400).json({ error: 'Please complete all required claim fields.' });
        return;
      }

      const docs = files.map((f) => ({
        name: f.originalname,
        url: `/api/uploads/insurance-claims/${f.filename}`,
        size: f.size,
        mimeType: f.mimetype,
      }));

      const claimReference = `CLM-${new Date().getFullYear()}-${crypto
        .randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;

      const [created] = await db
        .insert(insuranceClaims)
        .values({
          claimReference,
          memberId,
          claimType: parsed.data.claimType,
          affectedMemberName: parsed.data.affectedMemberName.trim(),
          incidentDate: parsed.data.incidentDate.trim(),
          incidentPlace: parsed.data.incidentPlace.trim(),
          description: parsed.data.description.trim(),
          claimantName: parsed.data.claimantName.trim(),
          claimantRelationship: parsed.data.claimantRelationship.trim(),
          contactPhone: parsed.data.contactPhone.trim(),
          documents: docs,
          status: 'Submitted',
        })
        .returning();

      await sendTransactionalEmail({
        to: member.email,
        subject: `Insurance Claim Submitted — ${claimReference}`,
        templateKey: 'claim_received',
        text: `Dear ${member.fullName},\n\nYour ${parsed.data.claimType} insurance claim (${claimReference}) has been submitted and is awaiting review.\nTrack status anytime at /insurance.`,
        html: `<p>Dear <strong>${member.fullName}</strong>,</p><p>Your claim <strong>${claimReference}</strong> has been received and logged for review.</p>`,
      });

      res.status(201).json({
        claim: created,
        message: `Claim ${claimReference} submitted successfully.`,
      });
    },
  );

  // Protected Document Downloads (Path-traversal guarded)
  router.get('/uploads/chaplain-cvs/:filename', requireAdminAuth, (req, res) => {
    const filename = path.basename(String(req.params['filename'] || ''));
    const safePath = resolveSafeUploadPath(path.join('chaplain-cvs', filename));
    if (!safePath || !fs.existsSync(safePath)) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    res.sendFile(safePath);
  });

  router.get('/uploads/insurance-claims/:filename', async (req: AuthedRequest, res) => {
    const session = await resolveBearerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required to view claim documents.' });
      return;
    }
    const filename = path.basename(String(req.params['filename'] || ''));
    const expectedUrl = `/api/uploads/insurance-claims/${filename}`;

    if (session.kind === 'member') {
      const memberClaims = await db
        .select()
        .from(insuranceClaims)
        .where(eq(insuranceClaims.memberId, Number(session.sub)));
      const owns = memberClaims.some((c) => c.documents.some((d) => d.url === expectedUrl));
      if (!owns) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }
    }

    const safePath = resolveSafeUploadPath(path.join('insurance-claims', filename));
    if (!safePath || !fs.existsSync(safePath)) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    res.sendFile(safePath);
  });

  // ── Admin Authentication & First-Run Bootstrap ──────────────────────────────
  router.get('/auth/admin/status', async (_req, res) => {
    const needsBootstrap = await isFirstRunAdminBootstrapNeeded();
    const passcodeConfigured = Boolean(process.env['ADMIN_PASSCODE']?.trim());
    res.json({ needsBootstrap, passcodeConfigured });
  });

  router.post('/auth/admin/bootstrap', rateLimit(5, 15 * 60 * 1000), async (req, res) => {
    const needed = await isFirstRunAdminBootstrapNeeded();
    if (!needed) {
      res.status(403).json({
        error: 'Admin setup has already been claimed or is managed by environment secret.',
      });
      return;
    }

    const schema = z.object({
      fullName: z.string().min(2).max(120),
      email: z.string().email().max(160),
      password: z.string().min(8).max(120),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter full name, valid email, and password (min 8 characters).' });
      return;
    }

    const passwordHash = hashPassword(parsed.data.password);
    const cleanEmail = formatAdminKey(parsed.data.email);

    const [created] = await db
      .insert(adminUsers)
      .values({
        email: cleanEmail,
        fullName: parsed.data.fullName.trim(),
        passwordHash,
        role: 'super_admin',
      })
      .returning();

    await db.insert(auditLog).values({
      actor: cleanEmail,
      action: 'admin_bootstrap_claimed',
      entity: 'admin_users',
      entityId: String(created.id),
      details: 'Initial Super Admin account claimed.',
    });

    const token = signSessionToken({
      sub: String(created.id),
      kind: 'admin',
      role: 'super_admin',
      email: created.email,
    });

    res.status(201).json({
      token,
      admin: {
        id: created.id,
        email: created.email,
        fullName: created.fullName,
        role: created.role,
      },
    });
  });

  router.post('/auth/admin/login', rateLimit(15, 15 * 60 * 1000), async (req, res) => {
    const schema = z.object({
      email: z.string().email().max(160),
      password: z.string().min(1).max(120),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid admin email and password required.' });
      return;
    }

    const cleanEmail = formatAdminKey(parsed.data.email);
    const envPasscode = process.env['ADMIN_PASSCODE']?.trim();

    if (envPasscode && envPasscode.length > 0 && parsed.data.password === envPasscode) {
      const [existing] = await db
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.email, cleanEmail))
        .limit(1);
      const role = existing?.role === 'editor' ? 'editor' : 'super_admin';
      const token = signSessionToken({
        sub: existing ? String(existing.id) : 'env-admin',
        kind: 'admin',
        role,
        email: cleanEmail,
      });
      res.json({
        token,
        admin: {
          id: existing?.id ?? 0,
          email: cleanEmail,
          fullName: existing?.fullName ?? 'CADEFO Administrator',
          role,
        },
      });
      return;
    }

    const [adminRow] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, cleanEmail))
      .limit(1);

    if (!adminRow || !adminRow.passwordHash || !verifyPassword(parsed.data.password, adminRow.passwordHash)) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }

    const role = adminRow.role === 'super_admin' ? 'super_admin' : 'editor';
    const token = signSessionToken({
      sub: String(adminRow.id),
      kind: 'admin',
      role,
      email: adminRow.email,
    });

    res.json({
      token,
      admin: {
        id: adminRow.id,
        email: adminRow.email,
        fullName: adminRow.fullName,
        role,
      },
    });
  });

  router.post('/auth/admin/firebase', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing Firebase token.' });
      return;
    }
    const idToken = authHeader.slice('Bearer '.length).trim();
    try {
      const decoded = await adminAuth.verifyIdToken(idToken);
      const email = formatAdminKey(decoded.email || '');
      if (!email) {
        res.status(401).json({ error: 'Google account has no email.' });
        return;
      }

      const existingAdmins = await db.select().from(adminUsers);
      let adminRow = existingAdmins.find(
        (a) => a.firebaseUid === decoded.uid || a.email === email,
      );

      // If no admins exist yet and ADMIN_PASSCODE is unset, claim first Google sign-in as super_admin
      if (!adminRow && existingAdmins.length === 0 && !process.env['ADMIN_PASSCODE']?.trim()) {
        const [created] = await db
          .insert(adminUsers)
          .values({
            email,
            fullName: decoded.name || 'CADEFO Super Admin',
            firebaseUid: decoded.uid,
            role: 'super_admin',
          })
          .returning();
        adminRow = created;
      }

      if (!adminRow) {
        res.status(403).json({
          error: 'This Google account is not registered as a CADEFO administrator.',
        });
        return;
      }

      if (!adminRow.firebaseUid) {
        await db
          .update(adminUsers)
          .set({ firebaseUid: decoded.uid })
          .where(eq(adminUsers.id, adminRow.id));
      }

      const role = adminRow.role === 'super_admin' ? 'super_admin' : 'editor';
      const token = signSessionToken({
        sub: String(adminRow.id),
        kind: 'admin',
        role,
        email: adminRow.email,
      });

      res.json({
        token,
        admin: {
          id: adminRow.id,
          email: adminRow.email,
          fullName: adminRow.fullName,
          role,
        },
      });
    } catch (error) {
      console.error('Firebase admin auth error:', error);
      res.status(401).json({ error: 'Invalid Firebase credential.' });
    }
  });

  // ── Admin Dashboard Modules ─────────────────────────────────────────────────
  router.get('/admin/overview', requireAdminAuth, async (req: AuthedRequest, res) => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const allMembers = await db.select().from(members);
    const allPayments = await db.select().from(payments);
    const allRewards = await db.select().from(referralRewards);
    const allChaplains = await db.select().from(chaplainApplications);
    const allClaims = await db.select().from(insuranceClaims);
    const allPosts = await db.select().from(posts);
    const recentLogs = await db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(8);

    const revenueThisMonthKobo = allPayments
      .filter((p) => p.status === 'success' && p.paidAt && p.paidAt >= monthStart)
      .reduce((acc, p) => acc + p.amountKobo, 0);

    const pendingRewardsKobo = allRewards
      .filter((r) => r.status === 'pending' || r.status === 'activated')
      .reduce((acc, r) => acc + r.rewardKobo, 0);

    res.json({
      role: req.session!.role,
      stats: {
        totalMembers: allMembers.length,
        activeMembers: allMembers.filter((m) => m.status === 'active').length,
        unresolvedReferrers: allMembers.filter((m) => !m.referrerResolved).length,
        revenueThisMonthKobo,
        pendingRewardsKobo,
        newChaplainApplications: allChaplains.filter((c) => c.status === 'New').length,
        openInsuranceClaims: allClaims.filter(
          (c) => !['Paid', 'Rejected'].includes(c.status),
        ).length,
        publishedPosts: allPosts.filter((p) => p.status === 'published').length,
      },
      recentLogs,
    });
  });

  // Admin: Members
  router.get('/admin/members', requireAdminAuth, requireSuperAdmin, async (req, res) => {
    const search = String(req.query['search'] || '').trim();
    const status = String(req.query['status'] || '').trim();

    const conditions = [];
    if (status && status !== 'all') {
      conditions.push(eq(members.status, status));
    }
    if (search) {
      conditions.push(
        or(
          ilike(members.fullName, `%${search}%`),
          ilike(members.email, `%${search}%`),
          ilike(members.membershipNumber, `%${search}%`),
        )!,
      );
    }

    const rows = await db
      .select({
        id: members.id,
        membershipNumber: members.membershipNumber,
        fullName: members.fullName,
        email: members.email,
        phone: members.phone,
        city: members.city,
        state: members.state,
        country: members.country,
        occupation: members.occupation,
        church: members.church,
        bankName: members.bankName,
        accountNumber: members.accountNumber,
        accountName: members.accountName,
        status: members.status,
        joinedAt: members.joinedAt,
        expiresAt: members.expiresAt,
        referrerMemberId: members.referrerMemberId,
        referrerNameText: members.referrerNameText,
        referrerResolved: members.referrerResolved,
        createdAt: members.createdAt,
      })
      .from(members)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(members.createdAt));

    res.json({ members: rows });
  });

  router.patch('/admin/members/:id', requireAdminAuth, requireSuperAdmin, async (req: AuthedRequest, res) => {
    const id = Number(req.params['id']);
    const schema = z.object({
      fullName: z.string().min(2).max(120).optional(),
      phone: z.string().min(7).max(40).optional(),
      status: z.enum(['pending', 'active', 'expired', 'suspended']).optional(),
      occupation: z.string().max(120).optional().nullable(),
      church: z.string().max(160).optional().nullable(),
      referrerMembershipNumber: z.string().max(40).optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid member update fields.' });
      return;
    }

    const updateSet: Partial<typeof members.$inferInsert> = {};
    if (parsed.data.fullName !== undefined) updateSet.fullName = parsed.data.fullName.trim();
    if (parsed.data.phone !== undefined) updateSet.phone = parsed.data.phone.trim();
    if (parsed.data.status !== undefined) updateSet.status = parsed.data.status;
    if (parsed.data.occupation !== undefined) updateSet.occupation = parsed.data.occupation;
    if (parsed.data.church !== undefined) updateSet.church = parsed.data.church;

    if (parsed.data.referrerMembershipNumber) {
      const code = normalizeMembershipNumber(parsed.data.referrerMembershipNumber);
      const [ref] = await db
        .select()
        .from(members)
        .where(eq(members.membershipNumber, code))
        .limit(1);
      if (!ref || ref.id === id) {
        res.status(400).json({ error: 'Valid referrer Membership Number not found.' });
        return;
      }
      updateSet.referrerMemberId = ref.id;
      updateSet.referrerResolved = true;
    }

    const [updated] = await db
      .update(members)
      .set(updateSet)
      .where(eq(members.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }

    await db.insert(auditLog).values({
      actor: req.session!.email,
      action: 'member_updated',
      entity: 'members',
      entityId: String(id),
      details: `Updated member ${updated.membershipNumber || updated.email}`,
    });

    res.json({ member: updated });
  });

  router.get('/admin/members/export.csv', requireAdminAuth, requireSuperAdmin, async (_req, res) => {
    const rows = await db.select().from(members).orderBy(desc(members.createdAt));
    const header = [
      'Membership Number',
      'Full Name',
      'Email',
      'Phone',
      'State',
      'Country',
      'Status',
      'Joined At',
      'Expires At',
      'Bank Name',
      'Account Number',
    ].join(',');
    const lines = rows.map((m) =>
      [
        toCsvCell(m.membershipNumber || 'Pending'),
        toCsvCell(m.fullName),
        toCsvCell(m.email),
        toCsvCell(m.phone),
        toCsvCell(m.state || ''),
        toCsvCell(m.country || ''),
        toCsvCell(m.status),
        toCsvCell(m.joinedAt?.toISOString() || ''),
        toCsvCell(m.expiresAt?.toISOString() || ''),
        toCsvCell(m.bankName || ''),
        toCsvCell(m.accountNumber || ''),
      ].join(','),
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cadefo-members.csv"');
    res.send([header, ...lines].join('\n'));
  });

  // Admin: Payments (including manual bank transfers & "Other Payments")
  router.get('/admin/payments', requireAdminAuth, requireSuperAdmin, async (_req, res) => {
    const rows = await db
      .select({
        id: payments.id,
        memberId: payments.memberId,
        memberName: members.fullName,
        membershipNumber: members.membershipNumber,
        type: payments.type,
        description: payments.description,
        amountKobo: payments.amountKobo,
        currency: payments.currency,
        gateway: payments.gateway,
        gatewayReference: payments.gatewayReference,
        status: payments.status,
        paidAt: payments.paidAt,
        createdAt: payments.createdAt,
      })
      .from(payments)
      .innerJoin(members, eq(payments.memberId, members.id))
      .orderBy(desc(payments.createdAt));

    res.json({ payments: rows });
  });

  router.post('/admin/payments/manual', requireAdminAuth, requireSuperAdmin, async (req: AuthedRequest, res) => {
    const schema = z.object({
      membershipNumberOrEmail: z.string().min(3).max(160),
      type: z.enum(['membership', 'renewal', 'other']),
      description: z.string().min(2).max(200),
      amountNaira: z.coerce.number().positive(),
      reference: z.string().min(3).max(100),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide valid manual payment details.' });
      return;
    }

    const query = parsed.data.membershipNumberOrEmail.trim();
    const [member] = await db
      .select()
      .from(members)
      .where(
        or(
          eq(members.membershipNumber, query.toUpperCase()),
          eq(members.email, query.toLowerCase()),
        )!,
      )
      .limit(1);

    if (!member) {
      res.status(404).json({ error: 'Member not found by Membership Number or email.' });
      return;
    }

    const amountKobo = Math.round(parsed.data.amountNaira * 100);
    const ref = parsed.data.reference.trim();

    await db.insert(payments).values({
      memberId: member.id,
      type: parsed.data.type,
      description: parsed.data.description.trim(),
      amountKobo,
      currency: 'NGN',
      gateway: 'manual',
      gatewayReference: ref,
      status: 'pending',
    });

    const activation = await confirmPaymentAndActivate(ref, 'manual', req.session!.email);
    res.status(201).json({ ok: true, activation });
  });

  router.get('/admin/payments/export.csv', requireAdminAuth, requireSuperAdmin, async (_req, res) => {
    const rows = await db
      .select({
        id: payments.id,
        membershipNumber: members.membershipNumber,
        memberName: members.fullName,
        type: payments.type,
        description: payments.description,
        amountKobo: payments.amountKobo,
        gateway: payments.gateway,
        gatewayReference: payments.gatewayReference,
        status: payments.status,
        paidAt: payments.paidAt,
      })
      .from(payments)
      .innerJoin(members, eq(payments.memberId, members.id))
      .orderBy(desc(payments.createdAt));

    const header = [
      'ID',
      'Membership Number',
      'Member Name',
      'Type',
      'Description',
      'Amount (Naira)',
      'Gateway',
      'Reference',
      'Status',
      'Paid At',
    ].join(',');
    const lines = rows.map((p) =>
      [
        p.id,
        toCsvCell(p.membershipNumber || 'Pending'),
        toCsvCell(p.memberName),
        toCsvCell(p.type),
        toCsvCell(p.description),
        (p.amountKobo / 100).toFixed(2),
        toCsvCell(p.gateway),
        toCsvCell(p.gatewayReference),
        toCsvCell(p.status),
        toCsvCell(p.paidAt?.toISOString() || ''),
      ].join(','),
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cadefo-payments.csv"');
    res.send([header, ...lines].join('\n'));
  });

  // Admin: Referrals & Monthly Activation
  router.get('/admin/referrals', requireAdminAuth, requireSuperAdmin, async (_req, res) => {
    const allMembers = await db.select().from(members);
    const memberById = new Map(allMembers.map((m) => [m.id, m]));

    const rewardRows = await db
      .select()
      .from(referralRewards)
      .orderBy(desc(referralRewards.createdAt));

    const enriched = rewardRows.map((r) => {
      const referrer = memberById.get(r.referrerMemberId);
      const referred = memberById.get(r.referredMemberId);
      return {
        ...r,
        referrerName: referrer?.fullName || 'Unknown',
        referrerNumber: referrer?.membershipNumber || '-',
        referrerBank: referrer?.bankName
          ? `${referrer.bankName} · ${referrer.accountNumber}`
          : 'No bank details on file',
        referredName: referred?.fullName || 'Unknown',
        referredNumber: referred?.membershipNumber || '-',
      };
    });

    res.json({ rewards: enriched });
  });

  router.post('/admin/referrals/activate', requireAdminAuth, requireSuperAdmin, async (req: AuthedRequest, res) => {
    const includeCurrentMonth = Boolean(req.body?.includeCurrentMonth);
    const result = await runMonthlyActivation(req.session!.email, includeCurrentMonth);
    res.json(result);
  });

  router.post('/admin/referrals/:id/pay', requireAdminAuth, requireSuperAdmin, async (req: AuthedRequest, res) => {
    const id = Number(req.params['id']);
    const schema = z.object({ payoutReference: z.string().min(3).max(120) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid bank payout reference.' });
      return;
    }

    const [updated] = await db
      .update(referralRewards)
      .set({
        status: 'paid',
        paidAt: new Date(),
        payoutReference: parsed.data.payoutReference.trim(),
      })
      .where(eq(referralRewards.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Reward record not found.' });
      return;
    }

    await db.insert(auditLog).values({
      actor: req.session!.email,
      action: 'referral_reward_paid',
      entity: 'referral_rewards',
      entityId: String(id),
      details: `Marked reward #${id} (${formatNairaFromKobo(updated.rewardKobo)}) paid. Ref: ${updated.payoutReference}`,
    });

    res.json({ reward: updated });
  });

  router.get('/admin/referrals/export.csv', requireAdminAuth, requireSuperAdmin, async (_req, res) => {
    const allMembers = await db.select().from(members);
    const memberById = new Map(allMembers.map((m) => [m.id, m]));
    const rows = await db.select().from(referralRewards).orderBy(desc(referralRewards.createdAt));

    const header = [
      'Reward ID',
      'Referrer Number',
      'Referrer Name',
      'Bank Name',
      'Account Number',
      'Referred Name',
      'Reward (Naira)',
      'Status',
      'Activate Month',
      'Payout Reference',
    ].join(',');

    const lines = rows.map((r) => {
      const ref = memberById.get(r.referrerMemberId);
      const red = memberById.get(r.referredMemberId);
      return [
        r.id,
        toCsvCell(ref?.membershipNumber || ''),
        toCsvCell(ref?.fullName || ''),
        toCsvCell(ref?.bankName || ''),
        toCsvCell(ref?.accountNumber || ''),
        toCsvCell(red?.fullName || ''),
        (r.rewardKobo / 100).toFixed(2),
        toCsvCell(r.status),
        toCsvCell(r.activateOn),
        toCsvCell(r.payoutReference || ''),
      ].join(',');
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cadefo-referral-payouts.csv"');
    res.send([header, ...lines].join('\n'));
  });

  // Admin: Chaplain Applications
  router.get('/admin/chaplains', requireAdminAuth, requireSuperAdmin, async (_req, res) => {
    const rows = await db
      .select()
      .from(chaplainApplications)
      .orderBy(desc(chaplainApplications.createdAt));
    res.json({ applications: rows });
  });

  router.patch('/admin/chaplains/:id', requireAdminAuth, requireSuperAdmin, async (req: AuthedRequest, res) => {
    const id = Number(req.params['id']);
    const schema = z.object({
      status: z.enum(['New', 'Reviewing', 'Approved', 'Declined']),
      notes: z.string().max(2000).optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status update.' });
      return;
    }

    const [updated] = await db
      .update(chaplainApplications)
      .set({
        status: parsed.data.status,
        notes: parsed.data.notes ?? null,
      })
      .where(eq(chaplainApplications.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    await db.insert(auditLog).values({
      actor: req.session!.email,
      action: 'chaplain_status_updated',
      entity: 'chaplain_applications',
      entityId: String(id),
      details: `Set status to ${updated.status} for ${updated.fullName}`,
    });

    res.json({ application: updated });
  });

  // Admin: Insurance Enrolments & Claims
  router.get('/admin/insurance', requireAdminAuth, requireSuperAdmin, async (_req, res) => {
    const enrolments = await db
      .select({
        id: insuranceMembers.id,
        memberId: insuranceMembers.memberId,
        memberName: members.fullName,
        membershipNumber: members.membershipNumber,
        nextOfKinName: insuranceMembers.nextOfKinName,
        nextOfKinRelationship: insuranceMembers.nextOfKinRelationship,
        nextOfKinPhone: insuranceMembers.nextOfKinPhone,
        nextOfKinAddress: insuranceMembers.nextOfKinAddress,
        beneficiaryDetails: insuranceMembers.beneficiaryDetails,
        status: insuranceMembers.status,
        approvedAt: insuranceMembers.approvedAt,
        createdAt: insuranceMembers.createdAt,
      })
      .from(insuranceMembers)
      .innerJoin(members, eq(insuranceMembers.memberId, members.id))
      .orderBy(desc(insuranceMembers.createdAt));

    const claims = await db
      .select({
        id: insuranceClaims.id,
        claimReference: insuranceClaims.claimReference,
        memberId: insuranceClaims.memberId,
        memberName: members.fullName,
        membershipNumber: members.membershipNumber,
        memberEmail: members.email,
        claimType: insuranceClaims.claimType,
        affectedMemberName: insuranceClaims.affectedMemberName,
        incidentDate: insuranceClaims.incidentDate,
        incidentPlace: insuranceClaims.incidentPlace,
        description: insuranceClaims.description,
        claimantName: insuranceClaims.claimantName,
        claimantRelationship: insuranceClaims.claimantRelationship,
        contactPhone: insuranceClaims.contactPhone,
        documents: insuranceClaims.documents,
        status: insuranceClaims.status,
        notes: insuranceClaims.notes,
        createdAt: insuranceClaims.createdAt,
      })
      .from(insuranceClaims)
      .innerJoin(members, eq(insuranceClaims.memberId, members.id))
      .orderBy(desc(insuranceClaims.createdAt));

    res.json({ enrolments, claims });
  });

  router.patch('/admin/insurance/members/:id', requireAdminAuth, requireSuperAdmin, async (req: AuthedRequest, res) => {
    const id = Number(req.params['id']);
    const schema = z.object({ status: z.enum(['Pending', 'Approved', 'Rejected']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid enrolment status.' });
      return;
    }

    const [updated] = await db
      .update(insuranceMembers)
      .set({
        status: parsed.data.status,
        approvedAt: parsed.data.status === 'Approved' ? new Date() : null,
      })
      .where(eq(insuranceMembers.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Enrolment record not found.' });
      return;
    }

    const [member] = await db
      .select()
      .from(members)
      .where(eq(members.id, updated.memberId))
      .limit(1);

    if (member) {
      await sendTransactionalEmail({
        to: member.email,
        subject: `CADEFO Insurance Group Enrolment: ${updated.status}`,
        templateKey: 'insurance_enrolment_status',
        text: `Dear ${member.fullName},\n\nYour CADEFO Members' Life Insurance Group enrolment status has been updated to: ${updated.status}.`,
        html: `<p>Dear <strong>${member.fullName}</strong>,</p><p>Your CADEFO Members' Life Insurance Group enrolment status is now: <strong>${updated.status}</strong>.</p>`,
      });
    }

    res.json({ enrolment: updated });
  });

  router.patch('/admin/insurance/claims/:id', requireAdminAuth, requireSuperAdmin, async (req: AuthedRequest, res) => {
    const id = Number(req.params['id']);
    const schema = z.object({
      status: z.enum([
        'Submitted',
        'Under Review',
        'More Information Needed',
        'Approved',
        'Rejected',
        'Paid',
      ]),
      notes: z.string().max(2000).optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid claim update.' });
      return;
    }

    const [updated] = await db
      .update(insuranceClaims)
      .set({
        status: parsed.data.status,
        notes: parsed.data.notes ?? null,
      })
      .where(eq(insuranceClaims.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Claim not found.' });
      return;
    }

    const [member] = await db
      .select()
      .from(members)
      .where(eq(members.id, updated.memberId))
      .limit(1);

    if (member) {
      await sendTransactionalEmail({
        to: member.email,
        subject: `Claim ${updated.claimReference} Update: ${updated.status}`,
        templateKey: 'claim_status_update',
        text: `Dear ${member.fullName},\n\nYour insurance claim ${updated.claimReference} is now marked as: ${updated.status}.\n${
          updated.notes ? `Committee Note: ${updated.notes}` : ''
        }`,
        html: `<p>Dear <strong>${member.fullName}</strong>,</p><p>Claim <strong>${updated.claimReference}</strong> status: <strong>${updated.status}</strong>.</p>`,
      });
    }

    await db.insert(auditLog).values({
      actor: req.session!.email,
      action: 'insurance_claim_updated',
      entity: 'insurance_claims',
      entityId: String(id),
      details: `Claim ${updated.claimReference} updated to ${updated.status}`,
    });

    res.json({ claim: updated });
  });

  // Admin: Blog & News (Super Admin AND Editor)
  router.get('/admin/posts', requireAdminAuth, async (_req, res) => {
    const rows = await db.select().from(posts).orderBy(desc(posts.createdAt));
    res.json({ posts: rows });
  });

  router.post('/admin/posts', requireAdminAuth, async (req: AuthedRequest, res) => {
    const schema = z.object({
      title: z.string().min(3).max(200),
      slug: z.string().min(3).max(200),
      category: z.enum(['News Bulletin', 'Blog', 'Announcements', 'Insurance']),
      excerpt: z.string().min(10).max(500),
      body: z.string().min(20).max(30000),
      coverUrl: z.string().max(400).optional().nullable(),
      author: z.string().min(2).max(100),
      status: z.enum(['draft', 'published', 'scheduled']),
      seoTitle: z.string().max(200).optional().nullable(),
      seoDescription: z.string().max(320).optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required article fields.' });
      return;
    }

    const cleanSlug = parsed.data.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');

    const [created] = await db
      .insert(posts)
      .values({
        title: parsed.data.title.trim(),
        slug: cleanSlug,
        category: parsed.data.category,
        excerpt: parsed.data.excerpt.trim(),
        body: parsed.data.body.trim(),
        coverUrl: sanitizeUrl(parsed.data.coverUrl) || null,
        author: parsed.data.author.trim(),
        status: parsed.data.status,
        publishedAt: parsed.data.status === 'published' ? new Date() : null,
        seoTitle: parsed.data.seoTitle?.trim() || null,
        seoDescription: parsed.data.seoDescription?.trim() || null,
      })
      .returning();

    res.status(201).json({ post: created });
  });

  router.patch('/admin/posts/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params['id']);
    const schema = z.object({
      title: z.string().min(3).max(200).optional(),
      category: z.enum(['News Bulletin', 'Blog', 'Announcements', 'Insurance']).optional(),
      excerpt: z.string().min(10).max(500).optional(),
      body: z.string().min(20).max(30000).optional(),
      coverUrl: z.string().max(400).optional().nullable(),
      status: z.enum(['draft', 'published', 'scheduled']).optional(),
      seoTitle: z.string().max(200).optional().nullable(),
      seoDescription: z.string().max(320).optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid post update.' });
      return;
    }

    const updateSet: Partial<typeof posts.$inferInsert> = {};
    if (parsed.data.title !== undefined) updateSet.title = parsed.data.title.trim();
    if (parsed.data.category !== undefined) updateSet.category = parsed.data.category;
    if (parsed.data.excerpt !== undefined) updateSet.excerpt = parsed.data.excerpt.trim();
    if (parsed.data.body !== undefined) updateSet.body = parsed.data.body.trim();
    if (parsed.data.coverUrl !== undefined) updateSet.coverUrl = sanitizeUrl(parsed.data.coverUrl);
    if (parsed.data.status !== undefined) {
      updateSet.status = parsed.data.status;
      if (parsed.data.status === 'published') updateSet.publishedAt = new Date();
    }
    if (parsed.data.seoTitle !== undefined) updateSet.seoTitle = parsed.data.seoTitle;
    if (parsed.data.seoDescription !== undefined) updateSet.seoDescription = parsed.data.seoDescription;

    const [updated] = await db.update(posts).set(updateSet).where(eq(posts.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    res.json({ post: updated });
  });

  router.delete('/admin/posts/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params['id']);
    await db.delete(posts).where(eq(posts.id, id));
    res.json({ ok: true });
  });

  // Admin: Messages
  router.get('/admin/messages', requireAdminAuth, requireSuperAdmin, async (_req, res) => {
    const rows = await db
      .select()
      .from(contactMessages)
      .orderBy(desc(contactMessages.createdAt));
    res.json({ messages: rows });
  });

  router.patch('/admin/messages/:id', requireAdminAuth, requireSuperAdmin, async (req, res) => {
    const id = Number(req.params['id']);
    const schema = z.object({ status: z.enum(['unread', 'read', 'replied']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const [updated] = await db
      .update(contactMessages)
      .set({ status: parsed.data.status })
      .where(eq(contactMessages.id, id))
      .returning();
    res.json({ message: updated });
  });

  // Admin: Settings
  router.get('/admin/settings', requireAdminAuth, requireSuperAdmin, async (_req, res) => {
    const map = await getSettingsMap();
    res.json({ settings: map });
  });

  router.put('/admin/settings', requireAdminAuth, requireSuperAdmin, async (req: AuthedRequest, res) => {
    const schema = z.record(z.string(), z.string());
    const parsed = schema.safeParse(req.body?.settings);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid settings payload.' });
      return;
    }

    for (const [key, value] of Object.entries(parsed.data)) {
      await db
        .insert(settings)
        .values({ key, value, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: settings.key,
          set: { value, updatedAt: new Date() },
        });
    }

    await db.insert(auditLog).values({
      actor: req.session!.email,
      action: 'settings_updated',
      entity: 'settings',
      entityId: 'global',
      details: 'Updated foundation configuration and templates.',
    });

    res.json({ ok: true, settings: await getSettingsMap() });
  });

  // Admin: Admin Users & Outbox
  router.get('/admin/users', requireAdminAuth, requireSuperAdmin, async (_req, res) => {
    const rows = await db
      .select({
        id: adminUsers.id,
        email: adminUsers.email,
        fullName: adminUsers.fullName,
        role: adminUsers.role,
        createdAt: adminUsers.createdAt,
      })
      .from(adminUsers)
      .orderBy(desc(adminUsers.createdAt));
    res.json({ users: rows });
  });

  router.post('/admin/users', requireAdminAuth, requireSuperAdmin, async (req: AuthedRequest, res) => {
    const schema = z.object({
      email: z.string().email().max(160),
      fullName: z.string().min(2).max(120),
      role: z.enum(['super_admin', 'editor']),
      password: z.string().min(8).max(120),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid name, email, role, and password (min 8 chars) required.' });
      return;
    }

    const cleanEmail = formatAdminKey(parsed.data.email);
    const [created] = await db
      .insert(adminUsers)
      .values({
        email: cleanEmail,
        fullName: parsed.data.fullName.trim(),
        role: parsed.data.role,
        passwordHash: hashPassword(parsed.data.password),
      })
      .returning({
        id: adminUsers.id,
        email: adminUsers.email,
        fullName: adminUsers.fullName,
        role: adminUsers.role,
        createdAt: adminUsers.createdAt,
      });

    await db.insert(auditLog).values({
      actor: req.session!.email,
      action: 'admin_user_created',
      entity: 'admin_users',
      entityId: String(created.id),
      details: `Added ${created.role}: ${created.email}`,
    });

    res.status(201).json({ user: created });
  });

  router.delete('/admin/users/:id', requireAdminAuth, requireSuperAdmin, async (req: AuthedRequest, res) => {
    const id = Number(req.params['id']);
    if (String(id) === req.session!.sub) {
      res.status(400).json({ error: 'You cannot remove your own active administrator account.' });
      return;
    }
    // Prevent deleting the last remaining super_admin
    const adminToDelete = await db
      .select({ id: adminUsers.id, role: adminUsers.role })
      .from(adminUsers)
      .where(eq(adminUsers.id, id))
      .limit(1);
    if (adminToDelete.length > 0 && adminToDelete[0].role === 'super_admin') {
      const superAdminCount = await db
        .select({ id: adminUsers.id })
        .from(adminUsers)
        .where(eq(adminUsers.role, 'super_admin'));
      if (superAdminCount.length <= 1) {
        res.status(400).json({ error: 'Cannot delete the last remaining Super Admin account.' });
        return;
      }
    }
    await db.delete(adminUsers).where(eq(adminUsers.id, id));
    res.json({ ok: true });
  });

  router.get('/admin/outbox', requireAdminAuth, requireSuperAdmin, async (_req, res) => {
    const rows = await db.select().from(emailOutbox).orderBy(desc(emailOutbox.createdAt)).limit(50);
    res.json({ emails: rows });
  });

  // Multer & API error handler
  router.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('API Error:', err);
    const message = err instanceof Error ? err.message : 'An unexpected error occurred.';
    // Multer errors and validation errors are 400; unexpected server errors are 500
    const statusCode = err instanceof Error && (err.message.includes('Multer') || err.message.includes('must be'))
      ? 400
      : 500;
    res.status(statusCode).json({ error: message });
  });

  return router;
}
