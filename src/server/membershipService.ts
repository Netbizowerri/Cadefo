import crypto from 'node:crypto';
import { and, eq, lt, lte, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  auditLog,
  feeLedger,
  members,
  payments,
  referralRewards,
} from '../db/schema.ts';
import { sendTransactionalEmail } from './email.ts';
import { getSettingsMap } from './seed.ts';
import { formatNairaFromKobo, signEbookToken } from './security.ts';

export async function confirmPaymentAndActivate(
  gatewayReference: string,
  gateway: 'paystack' | 'manual' = 'paystack',
  actor = 'system',
) {
  const settingsMap = await getSettingsMap();
  const feeKobo = Number(settingsMap['membership_fee_kobo'] || '100000');
  const rewardRate = Number(settingsMap['referral_rate_percent'] || '20');
  const qualifyingRenewals = settingsMap['qualifying_renewals'] === 'true';

  const result = await db.transaction(async (tx) => {
    const [payment] = await tx
      .select()
      .from(payments)
      .where(eq(payments.gatewayReference, gatewayReference))
      .limit(1);

    if (!payment) {
      return { notFound: true as const };
    }

    const [member] = await tx
      .select()
      .from(members)
      .where(eq(members.id, payment.memberId))
      .limit(1);

    if (!member) {
      return { notFound: true as const };
    }

    // Idempotent guard: if payment already succeeded, return existing state
    if (payment.status === 'success' && member.membershipNumber) {
      return {
        alreadyProcessed: true as const,
        member,
        payment,
      };
    }

    const now = new Date();
    await tx
      .update(payments)
      .set({ status: 'success', gateway, paidAt: now })
      .where(eq(payments.id, payment.id));

    let assignedMembershipNumber = member.membershipNumber;
    let joinedAt = member.joinedAt ?? now;
    let expiresAt = member.expiresAt;

    if (!assignedMembershipNumber) {
      const seqRes = await tx.execute<{ nextval: string }>(
        sql`SELECT nextval('membership_number_seq')::text AS nextval`,
      );
      const nextNum = Number(seqRes.rows[0]?.nextval || '1');
      assignedMembershipNumber = `CADEFO-${String(nextNum).padStart(6, '0')}`;
      joinedAt = now;
      expiresAt = new Date(now);
      expiresAt.setFullYear(expiresAt.getFullYear() + 1);
    } else if (payment.type === 'renewal') {
      const base =
        member.expiresAt && member.expiresAt > now ? new Date(member.expiresAt) : new Date(now);
      base.setFullYear(base.getFullYear() + 1);
      expiresAt = base;
    }

    const [updatedMember] = await tx
      .update(members)
      .set({
        membershipNumber: assignedMembershipNumber,
        status: 'active',
        joinedAt,
        expiresAt,
      })
      .where(eq(members.id, member.id))
      .returning();

    // Update or insert fee ledger row for membership / renewal
    if (payment.type === 'membership' || payment.type === 'renewal') {
      const periodStart = now;
      const periodEnd = new Date(now);
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);

      const existingLedger = await tx
        .select()
        .from(feeLedger)
        .where(and(eq(feeLedger.memberId, member.id), eq(feeLedger.status, 'unpaid')))
        .limit(1);

      if (existingLedger.length > 0 && payment.type === 'membership') {
        await tx
          .update(feeLedger)
          .set({
            feePaidKobo: payment.amountKobo,
            status: payment.amountKobo >= existingLedger[0].feeDueKobo ? 'paid' : 'partial',
            periodStart,
            periodEnd,
          })
          .where(eq(feeLedger.id, existingLedger[0].id));
      } else {
        await tx.insert(feeLedger).values({
          memberId: member.id,
          periodStart,
          periodEnd,
          feeDueKobo: feeKobo,
          feePaidKobo: payment.amountKobo,
          status: payment.amountKobo >= feeKobo ? 'paid' : 'partial',
        });
      }
    }

    // Referral reward calculation (20% on qualifying initial membership fee, single-level default)
    let createdReward: typeof referralRewards.$inferSelect | null = null;
    const qualifies =
      payment.type === 'membership' || (payment.type === 'renewal' && qualifyingRenewals);

    if (qualifies && updatedMember.referrerMemberId && updatedMember.referrerMemberId !== updatedMember.id) {
      const [referrer] = await tx
        .select()
        .from(members)
        .where(eq(members.id, updatedMember.referrerMemberId))
        .limit(1);

      if (referrer && referrer.status === 'active') {
        const rewardKobo = Math.round((payment.amountKobo * rewardRate) / 100);
        const activateOn = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const inserted = await tx
          .insert(referralRewards)
          .values({
            referrerMemberId: referrer.id,
            referredMemberId: updatedMember.id,
            sourcePaymentId: payment.id,
            baseAmountKobo: payment.amountKobo,
            ratePercent: rewardRate,
            rewardKobo,
            level: 1,
            status: 'pending',
            activateOn,
          })
          .onConflictDoNothing({ target: referralRewards.sourcePaymentId })
          .returning();

        createdReward = inserted[0] ?? null;
      }
    }

    await tx.insert(auditLog).values({
      actor,
      action: 'payment_confirmed',
      entity: 'payment',
      entityId: String(payment.id),
      details: `Confirmed ${gatewayReference} (${formatNairaFromKobo(payment.amountKobo)}) for ${assignedMembershipNumber}`,
    });

    return {
      alreadyProcessed: false as const,
      member: updatedMember,
      payment: { ...payment, status: 'success', paidAt: now },
      createdReward,
    };
  });

  if ('notFound' in result) {
    return result;
  }

  if (!result.alreadyProcessed) {
    const appUrl = process.env['APP_URL'] || 'http://localhost:3000';
    const ebookToken = signEbookToken(result.member.id);
    const ebookLink = `${appUrl}/api/ebook/download?token=${encodeURIComponent(ebookToken)}`;

    const isRenewal = result.payment.type === 'renewal';
    await sendTransactionalEmail({
      to: result.member.email,
      subject: isRenewal
        ? `CADEFO Renewal Receipt — ${result.member.membershipNumber}`
        : `Welcome to the World Christian Business Club — ${result.member.membershipNumber}`,
      templateKey: isRenewal ? 'renewal_receipt' : 'welcome_ebook',
      text: isRenewal
        ? `Dear ${result.member.fullName},\n\nYour annual renewal of ${formatNairaFromKobo(
            result.payment.amountKobo,
          )} has been confirmed (Ref: ${result.payment.gatewayReference}).\nMembership Number: ${
            result.member.membershipNumber
          }\nNew Expiry Date: ${result.member.expiresAt?.toDateString()}\n\nDownload your E-Book anytime: ${ebookLink}`
        : `Dear ${result.member.fullName},\n\nWelcome to the World Christian Business Club (CADEFO)!\nYour Membership Number: ${
            result.member.membershipNumber
          }\nPayment Receipt: ${formatNairaFromKobo(result.payment.amountKobo)} (Ref: ${
            result.payment.gatewayReference
          })\n\nDownload your complimentary E-Book (valid 48 hours, also available in your Member Dashboard):\n${ebookLink}\n\nLog in at ${appUrl}/business-club/login`,
      html: `<p>Dear <strong>${result.member.fullName}</strong>,</p>
        <p>${
          isRenewal
            ? 'Your annual World Christian Business Club renewal has been confirmed.'
            : 'Welcome to the <strong>World Christian Business Club</strong> (CADEFO)!'
        }</p>
        <p><strong>Membership Number:</strong> ${result.member.membershipNumber}<br/>
        <strong>Amount Paid:</strong> ${formatNairaFromKobo(result.payment.amountKobo)}<br/>
        <strong>Reference:</strong> ${result.payment.gatewayReference}</p>
        <p><a href="${ebookLink}">Download Your Complimentary E-Book (PDF)</a></p>`,
    });
  }

  return result;
}

export async function runMonthlyActivation(actor: string, includeCurrentMonth = false) {
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const condition = includeCurrentMonth
    ? and(eq(referralRewards.status, 'pending'), lte(referralRewards.activateOn, currentMonthKey))
    : and(eq(referralRewards.status, 'pending'), lt(referralRewards.activateOn, currentMonthKey));

  const updated = await db
    .update(referralRewards)
    .set({ status: 'activated', activatedAt: now })
    .where(condition)
    .returning();

  await db.insert(auditLog).values({
    actor,
    action: 'monthly_reward_activation',
    entity: 'referral_rewards',
    entityId: currentMonthKey,
    details: `Activated ${updated.length} pending referral reward(s)${
      includeCurrentMonth ? ' (including current month)' : ''
    }.`,
  });

  // Notify referrers
  for (const reward of updated) {
    const [referrer] = await db
      .select()
      .from(members)
      .where(eq(members.id, reward.referrerMemberId))
      .limit(1);
    const [referred] = await db
      .select()
      .from(members)
      .where(eq(members.id, reward.referredMemberId))
      .limit(1);
    if (referrer) {
      await sendTransactionalEmail({
        to: referrer.email,
        subject: `CADEFO Referral Reward Activated (${formatNairaFromKobo(reward.rewardKobo)})`,
        templateKey: 'referral_activated',
        text: `Dear ${referrer.fullName},\n\nYour referral reward of ${formatNairaFromKobo(
          reward.rewardKobo,
        )} for introducing ${
          referred?.fullName || 'a new member'
        } has been activated for payout.\n\nCADEFO Secretariat`,
        html: `<p>Dear <strong>${referrer.fullName}</strong>,</p><p>Your referral reward of <strong>${formatNairaFromKobo(
          reward.rewardKobo,
        )}</strong> for introducing ${
          referred?.fullName || 'a new member'
        } has been activated for payout.</p>`,
      });
    }
  }

  return {
    activatedCount: updated.length,
    totalActivatedKobo: updated.reduce((acc, r) => acc + r.rewardKobo, 0),
    monthKey: currentMonthKey,
  };
}

export function verifyPaystackSignature(rawBody: Buffer, signatureHeader: string | undefined): boolean {
  const secret = process.env['PAYSTACK_SECRET_KEY'];
  if (!secret || !signatureHeader) return false;
  const hash = crypto.createHmac('sha512', secret.trim()).update(rawBody).digest('hex');
  const a = Buffer.from(hash, 'utf8');
  const b = Buffer.from(signatureHeader.trim(), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
