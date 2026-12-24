import { eq, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  adminUsers,
  feeLedger,
  members,
  payments,
  posts,
  referralRewards,
  settings,
} from '../db/schema.ts';
import { hashPassword } from './security.ts';
import { getSettingsMapUnified } from './db/unified.ts';

let seedPromise: Promise<void> | null = null;

export const DEFAULT_SETTINGS: Record<string, string> = {
  membership_fee_kobo: '100000',
  referral_rate_percent: '20',
  referral_levels: '1',
  activation_day: '1',
  qualifying_renewals: 'false',
  amazon_page_url: 'https://www.amazon.com/s?k=CADEFO+Challenge+College',
  whatsapp_number: '2348030002233',
  contact_email: 'secretariat@cadefo.org',
  contact_phone: '+234 803 000 2233',
  contact_address: 'CADEFO House, Plot 14 Covenant Avenue, Ikeja, Lagos, Nigeria',
  facebook_url: 'https://facebook.com/cadefoafrica',
  x_url: 'https://x.com/cadefoafrica',
  linkedin_url: 'https://linkedin.com/company/cadefoafrica',
  ebook_title: 'Stewardship, Integrity & Enterprise: World Christian Business Club Handbook',
  email_templates: JSON.stringify({
    welcome:
      'Welcome to the World Christian Business Club! Your Membership Number is {{membershipNumber}}. Download your complimentary E-Book using the secure link below.',
    chaplain_received:
      'Thank you for applying to the CADEFO Chaplaincy Corps. Our board has received your application and ministerial references.',
    insurance_approved:
      'Your enrolment into the CADEFO Members Life Insurance Group has been approved.',
    claim_status:
      'Your insurance claim ({{claimReference}}) has been updated to status: {{status}}.',
    referral_activated:
      'Your referral reward of {{amount}} for introducing {{referredName}} has been activated for monthly payout.',
  }),
};

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  // 1. Seed default settings idempotently
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await db
      .insert(settings)
      .values({ key, value })
      .onConflictDoNothing({ target: settings.key });
  }

  // 2. Seed initial posts if none exist
  const existingPosts = await db.select({ id: posts.id }).from(posts).limit(1);
  if (existingPosts.length === 0) {
    const now = new Date();
    const daysAgo = (d: number) => new Date(now.getTime() - d * 86400 * 1000);

    await db.insert(posts).values([
      {
        title: '2026 African Christian Business Leaders Forum Opens Registration in Lagos & Abuja',
        slug: '2026-african-christian-business-leaders-forum',
        category: 'News Bulletin',
        excerpt:
          'Over 400 Christian entrepreneurs, SME founders, and civic leaders convene to strengthen ethical trade networks and cooperative capital across West Africa.',
        body: `The Christian Africa Development Foundation (CADEFO) has formally opened registration for the 2026 African Christian Business Leaders Forum, bringing together members of the World Christian Business Club across Nigeria and partner nations.\n\nThis year's assembly focuses on practical marketplace integrity, cross-border agricultural and technology trade, and mutual stewardship among faith-led enterprises.\n\nActive members of the World Christian Business Club receive priority seating, access to mentorship roundtables with Challenge College faculty, and direct briefings on the Members' Life Insurance Group.`,
        coverUrl: '/src/assets/images/news_business_forum_1797423516524.jpg',
        author: 'CADEFO Secretariat',
        status: 'published',
        publishedAt: daysAgo(3),
        seoTitle: '2026 African Christian Business Leaders Forum | CADEFO',
        seoDescription:
          'CADEFO convenes Christian entrepreneurs and business leaders in Lagos and Abuja.',
      },
      {
        title: 'Why Marketplace Integrity Remains Africa’s Most Reliable Growth Advantage',
        slug: 'marketplace-integrity-africas-growth-advantage',
        category: 'Blog',
        excerpt:
          'Trust lowers transaction costs, attracts patient capital, and builds generational enterprises. Insights from CADEFO Challenge College.',
        body: `Across bustling markets from Aba and Kano to Nairobi and Accra, the cost of low trust is paid every day in delayed settlements, costly disputes, and missed export contracts.\n\nAt CADEFO Challenge College, we teach that biblical stewardship is not an abstract ideal—it is an operational advantage. Enterprises built on transparent accounting, honoured delivery dates, and fair treatment of staff earn repeat business and institutional credibility.\n\nEvery new member of the World Christian Business Club receives our foundational E-Book detailing these practical disciplines for daily operations.`,
        coverUrl: '/src/assets/images/college_leadership_book_1797423513909.jpg',
        author: 'Dr. Samuel Adeyemi',
        status: 'published',
        publishedAt: daysAgo(9),
        seoTitle: 'Marketplace Integrity in Africa | CADEFO Blog',
        seoDescription: 'Insights on faith-based business ethics from CADEFO Challenge College.',
      },
      {
        title: 'Members’ Life Insurance Group: Updated Claims Documentation Guidelines for 2026',
        slug: 'members-life-insurance-group-2026-guidelines',
        category: 'Insurance',
        excerpt:
          'A straightforward guide for enrolled Business Club members on submitting injury or bereavement claims and tracking verification online.',
        body: `The CADEFO Members' Life Insurance Group exists to stand beside Business Club families during moments of sudden injury or bereavement.\n\nTo help our welfare desk process claims swiftly, enrolled members and designated next of kin may submit claims directly inside the Insurance portal using their active Membership Number.\n\nPlease ensure clear scans or photographs (PDF, JPG, or PNG, up to 5MB per file) of incident reports, medical summaries, or official certificates are attached at submission so our review committee can respond promptly.`,
        coverUrl: '/src/assets/images/insurance_family_security_1797423516649.jpg',
        author: 'Welfare & Insurance Committee',
        status: 'published',
        publishedAt: daysAgo(14),
        seoTitle: 'Members Life Insurance Group Claims Guide | CADEFO',
        seoDescription: 'Updated 2026 documentation guidelines for CADEFO Insurance Group members.',
      },
      {
        title: 'CADEFO Chaplaincy Commission Calls for Applications Across 36 States',
        slug: 'cadefo-chaplaincy-commission-applications-open',
        category: 'Announcements',
        excerpt:
          'Ordained ministers and seasoned marketplace pastors are invited to apply for pastoral care, hospital visitation, and community outreach deployment.',
        body: `CADEFO Chaplains bring compassionate spiritual care and practical counsel into workplaces, hospitals, correctional centres, and local civic communities.\n\nQualified applicants with established local church accountability and ministerial experience may submit their application and CV directly on our Chaplaincy page.\n\nShortlisted candidates are contacted by the Chaplaincy Board within 14 working days.`,
        coverUrl: '/src/assets/images/chaplaincy_ministry_1797423515414.jpg',
        author: 'CADEFO Chaplaincy Board',
        status: 'published',
        publishedAt: daysAgo(21),
        seoTitle: 'CADEFO Chaplaincy Applications Open | CADEFO',
        seoDescription: 'Apply to serve as a commissioned CADEFO Chaplain.',
      },
    ]);
  }

  // 3. Seed sample Business Club members if none exist (for referral validation & reporting)
  const existingMembers = await db.select({ id: members.id }).from(members).limit(1);
  if (existingMembers.length === 0) {
    const joinedDate = new Date();
    joinedDate.setMonth(joinedDate.getMonth() - 2);
    const expiresDate = new Date(joinedDate);
    expiresDate.setFullYear(expiresDate.getFullYear() + 1);

    const demoHash = hashPassword('CadefoMember2026!');

    const [m1] = await db
      .insert(members)
      .values({
        membershipNumber: 'CADEFO-000001',
        fullName: 'Chukwuemeka Okafor',
        email: 'chukwuemeka.okafor@example.org',
        phone: '+2348031112201',
        gender: 'Male',
        address: '24 Awolowo Way',
        city: 'Ikeja',
        state: 'Lagos',
        country: 'Nigeria',
        occupation: 'Agro-Processing Director',
        church: 'Covenant Harvest Assembly',
        passwordHash: demoHash,
        bankName: 'Zenith Bank',
        accountNumber: '2014589012',
        accountName: 'Chukwuemeka Okafor',
        status: 'active',
        joinedAt: joinedDate,
        expiresAt: expiresDate,
        referrerResolved: true,
      })
      .returning();

    const [m2] = await db
      .insert(members)
      .values({
        membershipNumber: 'CADEFO-000002',
        fullName: 'Adebisi Ogunleye',
        email: 'adebisi.ogunleye@example.org',
        phone: '+2348052223302',
        gender: 'Female',
        address: '11 Aminu Kano Crescent',
        city: 'Wuse II',
        state: 'FCT Abuja',
        country: 'Nigeria',
        occupation: 'Healthcare Logistics Consultant',
        church: 'Living Spring Chapel',
        passwordHash: demoHash,
        bankName: 'GTBank',
        accountNumber: '0147829103',
        accountName: 'Adebisi Ogunleye',
        status: 'active',
        joinedAt: joinedDate,
        expiresAt: expiresDate,
        referrerMemberId: m1.id,
        referrerResolved: true,
      })
      .returning();

    const [m3] = await db
      .insert(members)
      .values({
        membershipNumber: 'CADEFO-000003',
        fullName: 'Daniel Danjuma',
        email: 'daniel.danjuma@example.org',
        phone: '+2348093334403',
        gender: 'Male',
        address: '8 Ahmadu Bello Way',
        city: 'Kaduna',
        state: 'Kaduna',
        country: 'Nigeria',
        occupation: 'Civil Engineering Contractor',
        church: 'Grace Cathedral Kaduna',
        passwordHash: demoHash,
        status: 'active',
        joinedAt: new Date(),
        expiresAt: new Date(Date.now() + 365 * 86400 * 1000),
        referrerMemberId: m1.id,
        referrerResolved: true,
      })
      .returning();

    // Advance membership_number_seq past 3 so next new member gets CADEFO-000004
    await db.execute(sql`SELECT setval('membership_number_seq', 3, true);`);

    const [p1] = await db
      .insert(payments)
      .values({
        memberId: m1.id,
        type: 'membership',
        description: 'World Christian Business Club Annual Membership',
        amountKobo: 100000,
        currency: 'NGN',
        gateway: 'paystack',
        gatewayReference: 'PSK-SEED-000001',
        status: 'success',
        paidAt: joinedDate,
      })
      .returning();

    const [p2] = await db
      .insert(payments)
      .values({
        memberId: m2.id,
        type: 'membership',
        description: 'World Christian Business Club Annual Membership',
        amountKobo: 100000,
        currency: 'NGN',
        gateway: 'paystack',
        gatewayReference: 'PSK-SEED-000002',
        status: 'success',
        paidAt: joinedDate,
      })
      .returning();

    const [p3] = await db
      .insert(payments)
      .values({
        memberId: m3.id,
        type: 'membership',
        description: 'World Christian Business Club Annual Membership',
        amountKobo: 100000,
        currency: 'NGN',
        gateway: 'paystack',
        gatewayReference: 'PSK-SEED-000003',
        status: 'success',
        paidAt: new Date(),
      })
      .returning();

    await db.insert(feeLedger).values([
      {
        memberId: m1.id,
        periodStart: joinedDate,
        periodEnd: expiresDate,
        feeDueKobo: 100000,
        feePaidKobo: 100000,
        status: 'paid',
      },
      {
        memberId: m2.id,
        periodStart: joinedDate,
        periodEnd: expiresDate,
        feeDueKobo: 100000,
        feePaidKobo: 100000,
        status: 'paid',
      },
      {
        memberId: m3.id,
        periodStart: new Date(),
        periodEnd: new Date(Date.now() + 365 * 86400 * 1000),
        feeDueKobo: 100000,
        feePaidKobo: 100000,
        status: 'paid',
      },
    ]);

    const prevMonth = new Date();
    prevMonth.setMonth(prevMonth.getMonth() - 1);
    const prevMonthKey = `${prevMonth.getFullYear()}-${String(prevMonth.getMonth() + 1).padStart(2, '0')}`;
    const currMonth = new Date();
    const currMonthKey = `${currMonth.getFullYear()}-${String(currMonth.getMonth() + 1).padStart(2, '0')}`;

    await db.insert(referralRewards).values([
      {
        referrerMemberId: m1.id,
        referredMemberId: m2.id,
        sourcePaymentId: p2.id,
        baseAmountKobo: 100000,
        ratePercent: 20,
        rewardKobo: 20000,
        level: 1,
        status: 'activated',
        activateOn: prevMonthKey,
        activatedAt: new Date(),
      },
      {
        referrerMemberId: m1.id,
        referredMemberId: m3.id,
        sourcePaymentId: p3.id,
        baseAmountKobo: 100000,
        ratePercent: 20,
        rewardKobo: 20000,
        level: 1,
        status: 'pending',
        activateOn: currMonthKey,
      },
    ]);

    void p1;
  }

  // Ensure settings map doesn't leave admin_users broken if ADMIN_PASSCODE isn't set
  const existingAdmins = await db.select({ id: adminUsers.id }).from(adminUsers).limit(1);
  void existingAdmins;
}

export async function getSettingsMap(): Promise<Record<string, string>> {
  await ensureSeeded();
  const dbMap = await getSettingsMapUnified();
  const map: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const [key, value] of Object.entries(dbMap)) {
    map[key] = value;
  }
  return map;
}

export async function isFirstRunAdminBootstrapNeeded(): Promise<boolean> {
  if (process.env['ADMIN_PASSCODE'] && process.env['ADMIN_PASSCODE'].trim().length > 0) {
    return false;
  }
  const admins = await db.select({ id: adminUsers.id }).from(adminUsers).limit(1);
  return admins.length === 0;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function normalizeMembershipNumber(input: string): string {
  return input.trim().toUpperCase();
}

export function formatAdminKey(email: string): string {
  return email.trim().toLowerCase();
}

export async function verifyAdminByEmail(email: string) {
  const rows = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, formatAdminKey(email)))
    .limit(1);
  return rows[0] ?? null;
}
